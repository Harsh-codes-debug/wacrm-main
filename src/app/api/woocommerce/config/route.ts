import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { encrypt } from "@/lib/whatsapp/encryption";
import { validateWooStoreUrl } from "@/lib/woocommerce/client";

/**
 * GET /api/woocommerce/config
 * Returns masked connection metadata only — secrets are NEVER sent to client code.
 */
export async function GET() {
  try {
    const ctx = await requireRole("admin");
    const { data, error } = await ctx.supabase
      .from("ec_integration_configs")
      .select(
        "store_url, sync_options, is_enabled, last_tested_at, last_test_status, last_synced_at, updated_at",
      )
      .eq("account_id", ctx.accountId)
      .eq("provider", "woocommerce")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      configured: Boolean(data),
      config: data ?? null,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/woocommerce/config
 * Validates HTTPS public store URL and stores credentials AES-256-GCM encrypted.
 */
export async function POST(req: Request) {
  try {
    const ctx = await requireRole("admin");
    const body = (await req.json().catch(() => null)) as {
      storeUrl?: string;
      consumerKey?: string;
      consumerSecret?: string;
      webhookSecret?: string;
      syncOptions?: Record<string, boolean>;
      isEnabled?: boolean;
    } | null;

    if (!body?.storeUrl || !body.consumerKey || !body.consumerSecret || !body.webhookSecret) {
      return NextResponse.json(
        {
          error:
            "storeUrl, consumerKey, consumerSecret, and webhookSecret are all required.",
        },
        { status: 400 },
      );
    }

    const validatedUrl = validateWooStoreUrl(body.storeUrl);
    if (!body.consumerKey.startsWith("ck_") || !body.consumerSecret.startsWith("cs_")) {
      return NextResponse.json(
        { error: "WooCommerce keys must start with 'ck_' and 'cs_'." },
        { status: 400 },
      );
    }

    const { error } = await ctx.supabase.from("ec_integration_configs").upsert(
      {
        account_id: ctx.accountId,
        provider: "woocommerce",
        store_url: validatedUrl.origin,
        consumer_key_enc: encrypt(body.consumerKey.trim()),
        consumer_secret_enc: encrypt(body.consumerSecret.trim()),
        webhook_secret_enc: encrypt(body.webhookSecret.trim()),
        sync_options: {
          customers: Boolean(body.syncOptions?.customers ?? true),
          products: Boolean(body.syncOptions?.products ?? true),
          orders: Boolean(body.syncOptions?.orders ?? true),
          inventory: Boolean(body.syncOptions?.inventory ?? true),
        },
        is_enabled: Boolean(body.isEnabled ?? false),
      },
      { onConflict: "account_id,provider" },
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      storeUrl: validatedUrl.origin,
      message: "WooCommerce credentials saved securely (AES-256-GCM encrypted).",
    });
  } catch (err) {
    if (err instanceof Error && /URL|HTTPS|Private|credentials/.test(err.message)) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return toErrorResponse(err);
  }
}
