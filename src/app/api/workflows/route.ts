import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { validateWorkflowGraph } from "@/lib/workflows/validate";
import type { WorkflowGraph, WorkflowRetryPolicy, WorkflowStatus } from "@/lib/workflows/types";

export async function GET() {
  try {
    const ctx = await requireRole("viewer");
    const { data, error } = await ctx.supabase
      .from("ec_workflows")
      .select(
        "id, name, description, category, status, trigger_type, trigger_config, graph_json, retry_policy, requires_opt_in, schedule_cron, next_run_at, execution_count, success_count, failed_count, last_run_at, created_at, updated_at",
      )
      .eq("account_id", ctx.accountId)
      .order("updated_at", { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ workflows: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireRole("agent");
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

    if (!body?.name?.trim() || !body.triggerType || !body.graph) {
      return NextResponse.json(
        { error: "name, triggerType, and graph are required." },
        { status: 400 },
      );
    }

    const status: WorkflowStatus = body.status ?? "draft";
    if (status === "active") {
      const validation = validateWorkflowGraph(body.graph, body.requiresOptIn ?? true);
      if (!validation.valid) {
        return NextResponse.json(
          { error: "Workflow failed validation.", issues: validation.issues },
          { status: 400 },
        );
      }
    }

    const { data, error } = await ctx.supabase
      .from("ec_workflows")
      .insert({
        account_id: ctx.accountId,
        name: body.name.trim(),
        description: body.description?.trim() ?? "",
        category: body.category ?? "operations",
        status,
        trigger_type: body.triggerType,
        trigger_config: body.triggerConfig ?? {},
        graph_json: body.graph,
        retry_policy: body.retryPolicy ?? { maxRetries: 2, backoffSeconds: 30 },
        requires_opt_in: body.requiresOptIn ?? true,
        schedule_cron: body.scheduleCron ?? null,
        created_by: ctx.userId,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ workflow: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
