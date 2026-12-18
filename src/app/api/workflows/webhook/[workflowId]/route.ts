import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { decrypt } from "@/lib/whatsapp/encryption";
import { executeWorkflowGraph } from "@/lib/workflows/engine";
import type { EcWorkflow, WorkflowGraph, WorkflowRetryPolicy, WorkflowTriggerType } from "@/lib/workflows/types";

function verifySignature(rawBody: string, secret: string, signature: string): boolean {
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.replace(/^sha256=/i, ""), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * POST /api/workflows/webhook/[workflowId]
 * Authenticated incoming webhook trigger with HMAC-SHA256 verification and duplicate delivery guard.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ workflowId: string }> },
) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: "Webhook execution is not configured on this demo deployment." },
      { status: 503 },
    );
  }

  const { workflowId } = await context.params;
  const rawBody = await req.text();
  if (rawBody.length > 256 * 1024) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  const signature = req.headers.get("x-webhook-signature") ?? "";
  const deliveryId = req.headers.get("x-delivery-id") ?? `wh-${workflowId}-${Date.now()}`;

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: wf } = await admin
    .from("ec_workflows")
    .select("*")
    .eq("id", workflowId)
    .maybeSingle();

  if (!wf || wf.status !== "active") {
    return NextResponse.json({ error: "Active workflow not found." }, { status: 404 });
  }

  if (!wf.webhook_secret_enc) {
    return NextResponse.json(
      { error: "Workflow webhook signing secret is not configured." },
      { status: 401 },
    );
  }

  const secret = decrypt(wf.webhook_secret_enc);
  if (!signature || !verifySignature(rawBody, secret, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  // Idempotency check
  const { data: existing } = await admin
    .from("ec_workflow_runs")
    .select("id")
    .eq("account_id", wf.account_id)
    .eq("idempotency_key", deliveryId)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true, message: "Duplicate delivery ignored." });
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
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
    payload,
    mode: "live",
    triggeredBy: "webhook",
    idempotencyKey: deliveryId,
  });

  await admin.from("ec_workflow_runs").insert({
    account_id: wf.account_id,
    workflow_id: wf.id,
    idempotency_key: deliveryId,
    trigger_type: mapped.triggerType,
    mode: "live",
    status: run.status,
    attempt_count: run.attemptCount,
    trigger_payload: run.triggerPayload,
    step_logs: run.stepLogs,
    error_message: run.errorMessage,
    duration_ms: run.durationMs,
    triggered_by: "webhook",
    started_at: run.startedAt,
    finished_at: run.finishedAt,
  });

  return NextResponse.json({ ok: true, runId: run.id, status: run.status });
}
