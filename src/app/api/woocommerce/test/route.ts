import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { decrypt } from "@/lib/whatsapp/encryption";
import { WooCommerceClient } from "@/lib/woocommerce/client";

/**
 * POST /api/woocommerce/test
 * Tests the saved WooCommerce REST API connection server-side.
 * Never fabricates success — reports exact error or verified response.
 */
export async function POST() {
  try {
    const ctx = await requireRole("admin");
    const { data, error } = await ctx.supabase
      .from("ec_integration_configs")
      .select("store_url, consumer_key_enc, consumer_secret_enc")
      .eq("account_id", ctx.accountId)
      .eq("provider", "woocommerce")
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: "WooCommerce integration is not configured yet." },
        { status: 400 },
      );
    }

    const client = new WooCommerceClient({
      storeUrl: data.store_url,
      consumerKey: decrypt(data.consumer_key_enc),
      consumerSecret: decrypt(data.consumer_secret_enc),
    });

    const probe = await client.testConnection();
    const now = new Date().toISOString();

    await ctx.supabase
      .from("ec_integration_configs")
      .update({
        last_tested_at: now,
        last_test_status: "connected",
      })
      .eq("account_id", ctx.accountId)
      .eq("provider", "woocommerce");

    await ctx.supabase.from("ec_sync_logs").insert({
      account_id: ctx.accountId,
      provider: "woocommerce",
      entity: "products",
      direction: "test",
      status: "success",
      records_processed: probe.productCountSample,
      message: "REST API v3 connection test succeeded.",
    });

    return NextResponse.json({
      ok: true,
      testedAt: now,
      message: "Successfully connected to WooCommerce REST API v3.",
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("WooCommerce API")) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 502 });
    }
    return toErrorResponse(err);
  }
}
