import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireRole("agent");
    const { id } = await context.params;
    const { data: src, error: fetchErr } = await ctx.supabase
      .from("ec_workflows")
      .select("*")
      .eq("account_id", ctx.accountId)
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    if (!src) return NextResponse.json({ error: "Workflow not found." }, { status: 404 });

    const { data, error } = await ctx.supabase
      .from("ec_workflows")
      .insert({
        account_id: ctx.accountId,
        name: `${src.name} (Copy)`,
        description: src.description,
        category: src.category,
        status: "draft",
        trigger_type: src.trigger_type,
        trigger_config: src.trigger_config,
        graph_json: src.graph_json,
        retry_policy: src.retry_policy,
        requires_opt_in: src.requires_opt_in,
        schedule_cron: src.schedule_cron,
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
