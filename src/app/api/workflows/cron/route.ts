import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { executeWorkflowGraph } from "@/lib/workflows/engine";
import type { EcWorkflow, WorkflowGraph, WorkflowRetryPolicy, WorkflowTriggerType } from "@/lib/workflows/types";

/**
 * GET /api/workflows/cron
 * Processes due delayed jobs in ec_workflow_jobs with CRON_SECRET auth.
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const admin = createClient(supabaseUrl, serviceKey);
  const now = new Date().toISOString();
  const { data: dueJobs, error } = await admin
    .from("ec_workflow_jobs")
    .select("*, ec_workflows(*)")
    .eq("status", "pending")
    .lte("run_at", now)
    .limit(25);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let processed = 0;
  for (const job of dueJobs ?? []) {
    const wf = job.ec_workflows;
    if (!wf || wf.status !== "active") {
      await admin.from("ec_workflow_jobs").update({ status: "cancelled" }).eq("id", job.id);
      continue;
    }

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
      retryPolicy: (wf.retry_policy as WorkflowRetryPolicy) ?? { maxRetries: 2, backoffSeconds: 30 },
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
      payload: (job.payload as Record<string, unknown>) ?? {},
      mode: "live",
      triggeredBy: "cron",
      idempotencyKey: `job-${job.id}-att-${job.attempts + 1}`,
    });

    const failed = run.status === "failed";
    const nextAttempts = job.attempts + 1;
    const exhausted = failed && nextAttempts >= job.max_attempts;

    await admin
      .from("ec_workflow_jobs")
      .update({
        status: !failed ? "completed" : exhausted ? "failed" : "pending",
        attempts: nextAttempts,
        last_error: run.errorMessage,
        run_at: failed && !exhausted
          ? new Date(Date.now() + nextAttempts * 60_000).toISOString()
          : job.run_at,
      })
      .eq("id", job.id);

    processed++;
  }

  return NextResponse.json({ ok: true, processed });
}
