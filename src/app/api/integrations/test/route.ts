import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { decrypt } from "@/lib/whatsapp/encryption";
import { getIntegrationCatalogItem } from "@/lib/integrations/catalog";
import { WooCommerceClient } from "@/lib/woocommerce/client";

/**
 * POST /api/integrations/test
 * Runs real verification only for implemented providers.
 * Never fabricates a successful connection for planned or unimplemented adapters.
 */
export async function POST(req: Request) {
  try {
    const ctx = await requireRole("admin");
    const body = (await req.json().catch(() => null)) as { provider?: string } | null;
    const provider = body?.provider ?? "";
    const spec = getIntegrationCatalogItem(provider);
    if (!spec) {
      return NextResponse.json({ ok: false, error: "Unknown provider." }, { status: 400 });
    }

    if (provider === "woocommerce") {
      const { data } = await ctx.supabase
        .from("ec_integration_configs")
        .select("store_url, consumer_key_enc, consumer_secret_enc, credentials_enc")
        .eq("account_id", ctx.accountId)
        .eq("provider", "woocommerce")
        .maybeSingle();

      if (!data) {
        return NextResponse.json(
          { ok: false, error: "WooCommerce credentials are not configured yet." },
          { status: 400 },
        );
      }

      const creds = data.credentials_enc
        ? (JSON.parse(decrypt(data.credentials_enc)) as Record<string, string>)
        : {
            storeUrl: data.store_url ?? "",
            consumerKey: decrypt(data.consumer_key_enc),
            consumerSecret: decrypt(data.consumer_secret_enc),
          };

      const client = new WooCommerceClient({
        storeUrl: creds.storeUrl,
        consumerKey: creds.consumerKey,
        consumerSecret: creds.consumerSecret,
      });
      await client.testConnection();
      const now = new Date().toISOString();
      await ctx.supabase
        .from("ec_integration_configs")
        .update({ last_tested_at: now, last_test_status: "connected", last_error: null })
        .eq("account_id", ctx.accountId)
        .eq("provider", "woocommerce");

      return NextResponse.json({
        ok: true,
        testedAt: now,
        message: "Verified WooCommerce REST API v3 connection.",
      });
    }

    if (spec.supportTier === "planned") {
      return NextResponse.json(
        {
          ok: false,
          error: `${spec.name} live adapter is planned and not connected yet. Credentials are stored encrypted for future rollout.`,
        },
        { status: 501 },
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error: `Live probe for ${spec.name} requires an authorized provider account and webhook adapter verification.`,
      },
      { status: 501 },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
