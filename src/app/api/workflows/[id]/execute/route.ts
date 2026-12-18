import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { executeWorkflowGraph } from "@/lib/workflows/engine";
import { validateWorkflowGraph } from "@/lib/workflows/validate";
import { enqueueWorkflowJob } from "@/lib/queue/workflow-queue";
import { resolveAutomationTenantConfig } from "@/lib/workflows/tenant-config";
import type { EcWorkflow, WorkflowGraph, WorkflowRetryPolicy, WorkflowTriggerType } from "@/lib/workflows/types";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireRole("agent");
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      payload?: Record<string, unknown>;
      idempotencyKey?: string;
      dryRun?: boolean;
      async?: boolean;
      delayMs?: number;
    };

    const { data: wf, error } = await ctx.supabase
      .from("ec_workflows")
      .select("*")
      .eq("account_id", ctx.accountId)
      .eq("id", id)
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!wf) return NextResponse.json({ error: "Workflow not found." }, { status: 404 });

    const graph = wf.graph_json as WorkflowGraph;
    const validation = validateWorkflowGraph(graph, wf.requires_opt_in);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Workflow cannot run because validation failed.", issues: validation.issues },
        { status: 400 },
      );
    }

    const idemKey = body.idempotencyKey?.trim() || `manual-${id}-${Date.now()}`;
    const { data: existingRun } = await ctx.supabase
      .from("ec_workflow_runs")
      .select("id, status, started_at")
      .eq("account_id", ctx.accountId)
      .eq("idempotency_key", idemKey)
      .maybeSingle();

    if (existingRun) {
      return NextResponse.json({
        duplicate: true,
        run: existingRun,
        message: "Duplicate event ignored via idempotency key.",
      });
    }

    // Load verified connected providers honestly (no fake connections)
    const { data: configs } = await ctx.supabase
      .from("ec_integration_configs")
      .select("provider, is_enabled, last_test_status")
      .eq("account_id", ctx.accountId)
      .eq("is_enabled", true);

    const connectedProviders = new Set<string>(
      (configs ?? [])
        .filter((c) => c.last_test_status === "connected")
        .map((c) => String(c.provider)),
    );

    const retryPolicy =
      (wf.retry_policy as WorkflowRetryPolicy) ?? { maxRetries: 2, backoffSeconds: 30 };

    if (body.async && !body.dryRun) {
      const tenant = resolveAutomationTenantConfig();
      const queued = await enqueueWorkflowJob(
        {
          tenantId: tenant.tenantId,
          accountId: ctx.accountId,
          workflowId: id,
          idempotencyKey: idemKey,
          triggerType: String(wf.trigger_type),
          payload: body.payload ?? {},
          triggeredBy: ctx.userId,
        },
        { delayMs: body.delayMs, retryPolicy },
      );

      if (!queued.queued) {
        const runAt = new Date(Date.now() + Math.max(0, body.delayMs ?? 0)).toISOString();
        await ctx.supabase.from("ec_workflow_jobs").insert({
          account_id: ctx.accountId,
          workflow_id: id,
          payload: body.payload ?? {},
          run_at: runAt,
          status: "pending",
          attempts: 0,
          max_attempts: retryPolicy.maxRetries + 1,
        });
      }

      return NextResponse.json({
        queued: true,
        backend: queued.backend,
        jobId: queued.jobId,
        reason: queued.reason ?? null,
      }, { status: 202 });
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
      retryPolicy,
      graph,
      executionCount: wf.execution_count,
      successCount: wf.success_count,
      failedCount: wf.failed_count,
      lastRunAt: wf.last_run_at,
      createdAt: wf.created_at,
      updatedAt: wf.updated_at,
    };

    const run = executeWorkflowGraph({
      workflow: mapped,
      payload: body.payload ?? {},
      mode: body.dryRun ? "demo" : "live",
      triggeredBy: ctx.userId,
      idempotencyKey: idemKey,
      connectedProviders,
    });

    await ctx.supabase.from("ec_workflow_runs").insert({
      account_id: ctx.accountId,
      workflow_id: id,
      idempotency_key: idemKey,
      trigger_type: mapped.triggerType,
      mode: run.mode,
      status: run.status,
      attempt_count: run.attemptCount,
      trigger_payload: run.triggerPayload,
      step_logs: run.stepLogs,
      error_message: run.errorMessage,
      duration_ms: run.durationMs,
      triggered_by: run.triggeredBy,
      started_at: run.startedAt,
      finished_at: run.finishedAt,
    });

    await ctx.supabase
      .from("ec_workflows")
      .update({
        execution_count: mapped.executionCount + 1,
        success_count: mapped.successCount + (run.status === "failed" ? 0 : 1),
        failed_count: mapped.failedCount + (run.status === "failed" ? 1 : 0),
        last_run_at: run.finishedAt,
      })
      .eq("account_id", ctx.accountId)
      .eq("id", id);

    return NextResponse.json({ run });
  } catch (err) {
    return toErrorResponse(err);
  }
}
