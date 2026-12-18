import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { validateWorkflowGraph } from "@/lib/workflows/validate";
import type { WorkflowGraph, WorkflowRetryPolicy, WorkflowStatus } from "@/lib/workflows/types";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireRole("viewer");
    const { id } = await context.params;
    const { data, error } = await ctx.supabase
      .from("ec_workflows")
      .select(
        "id, name, description, category, status, trigger_type, trigger_config, graph_json, retry_policy, requires_opt_in, schedule_cron, next_run_at, execution_count, success_count, failed_count, last_run_at, created_at, updated_at",
      )
      .eq("account_id", ctx.accountId)
      .eq("id", id)
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
    return NextResponse.json({ workflow: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireRole("agent");
    const { id } = await context.params;
    const body = (await req.json().catch(() => null)) as {
      name?: string;
      description?: string;
      category?: string;
      status?: WorkflowStatus;
      triggerType?: string;
      triggerConfig?: Record<string, unknown>;
      graph?: WorkflowGraph;
      retryPolicy?: WorkflowRetryPolicy;
      requiresOptIn?: boolean;
      scheduleCron?: string | null;
    } | null;

    if (!body) {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    if (body.status === "active" && body.graph) {
      const validation = validateWorkflowGraph(body.graph, body.requiresOptIn ?? true);
      if (!validation.valid) {
        return NextResponse.json(
          { error: "Workflow failed validation.", issues: validation.issues },
          { status: 400 },
        );
      }
    }

    const patch: Record<string, unknown> = {};
    if (body.name !== undefined) patch.name = body.name.trim();
    if (body.description !== undefined) patch.description = body.description.trim();
    if (body.category !== undefined) patch.category = body.category;
    if (body.status !== undefined) patch.status = body.status;
    if (body.triggerType !== undefined) patch.trigger_type = body.triggerType;
    if (body.triggerConfig !== undefined) patch.trigger_config = body.triggerConfig;
    if (body.graph !== undefined) patch.graph_json = body.graph;
    if (body.retryPolicy !== undefined) patch.retry_policy = body.retryPolicy;
    if (body.requiresOptIn !== undefined) patch.requires_opt_in = body.requiresOptIn;
    if (body.scheduleCron !== undefined) patch.schedule_cron = body.scheduleCron;

    const { data, error } = await ctx.supabase
      .from("ec_workflows")
      .update(patch)
      .eq("account_id", ctx.accountId)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
    return NextResponse.json({ workflow: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireRole("agent");
    const { id } = await context.params;
    const { error } = await ctx.supabase
      .from("ec_workflows")
      .delete()
      .eq("account_id", ctx.accountId)
      .eq("id", id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
