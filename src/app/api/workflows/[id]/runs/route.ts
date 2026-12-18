import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireRole("viewer");
    const { id } = await context.params;
    const { data, error } = await ctx.supabase
      .from("ec_workflow_runs")
      .select(
        "id, workflow_id, idempotency_key, trigger_type, mode, status, attempt_count, trigger_payload, step_logs, error_message, duration_ms, triggered_by, started_at, finished_at",
      )
      .eq("account_id", ctx.accountId)
      .eq("workflow_id", id)
      .order("started_at", { ascending: false })
      .limit(50);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ runs: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
