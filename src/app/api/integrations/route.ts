import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { encrypt } from "@/lib/whatsapp/encryption";
import { getIntegrationCatalogItem } from "@/lib/integrations/catalog";

/**
 * GET /api/integrations
 * Returns masked connection status for configured providers — never returns secrets.
 */
export async function GET() {
  try {
    const ctx = await requireRole("viewer");
    const { data, error } = await ctx.supabase
      .from("ec_integration_configs")
      .select(
        "provider, store_url, public_metadata, is_enabled, last_tested_at, last_test_status, last_synced_at, last_error, updated_at",
      )
      .eq("account_id", ctx.accountId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ integrations: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/integrations
 * Encrypts and stores credentials server-side via AES-256-GCM.
 */
export async function POST(req: Request) {
  try {
    const ctx = await requireRole("admin");
    const body = (await req.json().catch(() => null)) as {
      provider?: string;
      values?: Record<string, string>;
    } | null;

    if (!body?.provider || !body.values) {
      return NextResponse.json(
        { error: "provider and values are required." },
        { status: 400 },
      );
    }

    const spec = getIntegrationCatalogItem(body.provider);
    if (!spec) {
      return NextResponse.json({ error: "Unknown integration provider." }, { status: 400 });
    }

    const publicMetadata: Record<string, string> = {};
    for (const f of spec.fields) {
      if (f.type !== "password" && body.values[f.key]) {
        publicMetadata[f.key] = String(body.values[f.key]).trim();
      }
    }

    const { error } = await ctx.supabase.from("ec_integration_configs").upsert(
      {
        account_id: ctx.accountId,
        provider: spec.id,
        store_url: publicMetadata.storeUrl ?? publicMetadata.baseUrl ?? null,
        credentials_enc: encrypt(JSON.stringify(body.values)),
        public_metadata: publicMetadata,
        is_enabled: true,
        last_test_status: "untested",
        last_error: null,
      },
      { onConflict: "account_id,provider" },
    );

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({
      ok: true,
      provider: spec.id,
      message: `${spec.name} credentials encrypted and saved. Run Test Connection to verify.`,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await requireRole("admin");
    const url = new URL(req.url);
    const provider = url.searchParams.get("provider");
    if (!provider) {
      return NextResponse.json({ error: "provider query param required." }, { status: 400 });
    }
    const { error } = await ctx.supabase
      .from("ec_integration_configs")
      .delete()
      .eq("account_id", ctx.accountId)
      .eq("provider", provider);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
