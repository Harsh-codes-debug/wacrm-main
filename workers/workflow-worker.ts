/**
 * Standalone BullMQ + Valkey background worker for CRM workflows.
 *
 * Run locally or in Docker:
 *   VALKEY_URL=redis://localhost:6379 npm run worker
 *
 * Uses only MIT (BullMQ, ioredis, tsx) and BSD-3-Clause (Valkey) open-source
 * components — zero paid automation SaaS dependencies.
 */

import { Worker } from "bullmq";
import { createClient } from "@supabase/supabase-js";
import {
  buildBullMqConnectionOptions,
  parseValkeyConfig,
} from "../src/lib/queue/valkey-config";
import {
  WORKFLOW_QUEUE_NAME,
  type WorkflowJobPayload,
} from "../src/lib/queue/workflow-queue";
import { ssrfSafeFetch } from "../src/lib/queue/ssrf-safe-fetch";
import { executeWorkflowGraph, interpolateVariables } from "../src/lib/workflows/engine";
import type {
  EcWorkflow,
  WorkflowGraph,
  WorkflowRetryPolicy,
  WorkflowTriggerType,
} from "../src/lib/workflows/types";

const valkeyCfg = parseValkeyConfig();
if (!valkeyCfg) {
  console.error("[workflow-worker] Missing VALKEY_URL (or REDIS_URL). Exiting.");
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "[workflow-worker] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Exiting.",
  );
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey);

const worker = new Worker<WorkflowJobPayload>(
  WORKFLOW_QUEUE_NAME,
  async (job) => {
    const { accountId, workflowId, payload, idempotencyKey, triggeredBy } = job.data;

    const { data: wf, error } = await admin
      .from("ec_workflows")
      .select("*")
      .eq("account_id", accountId)
      .eq("id", workflowId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!wf || wf.status !== "active") {
      return { skipped: true, reason: "Workflow missing or not active." };
    }

    // Load verified connected providers honestly (no fake successes)
    const { data: configs } = await admin
      .from("ec_integration_configs")
      .select("provider, is_enabled, last_test_status")
      .eq("account_id", accountId)
      .eq("is_enabled", true);

    const connectedProviders = new Set<string>(
      (configs ?? [])
        .filter((c) => c.last_test_status === "connected")
        .map((c) => String(c.provider)),
    );

    const mapped: EcWorkflow = {
      id: wf.id,
      name: wf.name,
      description: wf.description,
      category: wf.category,
      status: wf.status,
      triggerType: wf.trigger_type as WorkflowTriggerType,
      triggerConfig: wf.trigger_config ?? {},
      requiresOptIn: Boolean(wf.requires_opt_in),
      scheduleCron: wf.schedule_cron,
      retryPolicy: (wf.retry_policy as WorkflowRetryPolicy) ?? {
        maxRetries: 2,
        backoffSeconds: 30,
      },
      graph: wf.graph_json as WorkflowGraph,
      executionCount: wf.execution_count,
      successCount: wf.success_count,
      failedCount: wf.failed_count,
      lastRunAt: wf.last_run_at,
      createdAt: wf.created_at,
      updatedAt: wf.updated_at,
    };

    const run = executeWorkflowGraph({
      workflow: mapped,
      payload,
      mode: "live",
      triggeredBy,
      idempotencyKey,
      connectedProviders,
    });

    // Execute real SSRF-safe HTTP calls for any `http_request` nodes
    for (const node of mapped.graph.nodes) {
      if (node.data.kind !== "http_request") continue;
      const url = interpolateVariables(String(node.data.config.url ?? ""), payload);
      const method = (String(node.data.config.method ?? "POST").toUpperCase() || "POST") as
        | "GET"
        | "POST"
        | "PUT";
      const body = interpolateVariables(String(node.data.config.body ?? ""), payload);
      const res = await ssrfSafeFetch(url, { method, body });
      if (!res.ok) {
        throw new Error(`Outbound HTTP node "${node.data.label}" returned HTTP ${res.status}.`);
      }
    }

    await admin.from("ec_workflow_runs").upsert(
      {
        account_id: accountId,
        workflow_id: workflowId,
        idempotency_key: idempotencyKey,
        trigger_type: mapped.triggerType,
        mode: "live",
        status: run.status,
        attempt_count: job.attemptsMade + 1,
        trigger_payload: run.triggerPayload,
        step_logs: run.stepLogs,
        error_message: run.errorMessage,
        duration_ms: run.durationMs,
        triggered_by: triggeredBy,
        started_at: run.startedAt,
        finished_at: run.finishedAt,
      },
      { onConflict: "account_id,idempotency_key" },
    );

    await admin
      .from("ec_workflows")
      .update({
        execution_count: mapped.executionCount + 1,
        success_count: mapped.successCount + (run.status === "failed" ? 0 : 1),
        failed_count: mapped.failedCount + (run.status === "failed" ? 1 : 0),
        last_run_at: run.finishedAt,
      })
      .eq("account_id", accountId)
      .eq("id", workflowId);

    if (run.status === "failed") {
      throw new Error(run.errorMessage ?? "Workflow execution failed.");
    }

    return { runId: run.id, status: run.status };
  },
  {
    prefix: valkeyCfg.prefix,
    connection: buildBullMqConnectionOptions(valkeyCfg),
    concurrency: Number.parseInt(process.env.WORKER_CONCURRENCY || "5", 10),
  },
);

worker.on("completed", (job) => {
  console.log(`[workflow-worker] completed job=${job.id}`);
});

worker.on("failed", (job, err) => {
  console.error(
    `[workflow-worker] failed job=${job?.id} attempts=${job?.attemptsMade}: ${err.message}`,
  );
});

const shutdown = async () => {
  console.log("[workflow-worker] shutting down gracefully...");
  await worker.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log(
  `[workflow-worker] listening on queue="${WORKFLOW_QUEUE_NAME}" prefix="${valkeyCfg.prefix}"`,
);
