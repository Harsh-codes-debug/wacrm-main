import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { decrypt } from "@/lib/whatsapp/encryption";
import { readCappedBody } from "@/lib/whatsapp/webhook-body";
import { mapWooOrder, mapWooProduct } from "@/lib/woocommerce/client";
import { verifyWooWebhookSignature } from "@/lib/woocommerce/webhook-signature";
import type { WooCommerceOrderRaw, WooCommerceProductRaw } from "@/lib/woocommerce/types";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

/**
 * POST /api/woocommerce/webhook?accountId=<uuid>
 * Authenticated WooCommerce webhook receiver with:
 *   1. Capped request body (2 MB max)
 *   2. Constant-time HMAC-SHA256 verification (`X-WC-Webhook-Signature`)
 *   3. Idempotent duplicate protection via `X-WC-Webhook-Delivery-Id`
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const accountId = url.searchParams.get("accountId")?.trim();
  const signature = req.headers.get("x-wc-webhook-signature");
  const topic = req.headers.get("x-wc-webhook-topic") || "unknown";
  const deliveryId =
    req.headers.get("x-wc-webhook-delivery-id") ||
    req.headers.get("x-wc-webhook-id") ||
    "";

  if (!accountId || !/^[0-9a-f-]{36}$/i.test(accountId)) {
    return NextResponse.json(
      { error: "Missing or invalid accountId query parameter." },
      { status: 400 },
    );
  }

  const rawBody = await readCappedBody(req, 2 * 1024 * 1024);
  if (rawBody === null) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  // Handle WooCommerce's initial URL verification ping (`webhook_id=...`)
  if (topic === "action.woocommerce_ping" || (!signature && rawBody.startsWith("webhook_id="))) {
    return NextResponse.json({ ok: true, ping: true });
  }

  const supabase = getAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Database is not configured for webhook ingestion." },
      { status: 503 },
    );
  }
  const { data: cfg } = await supabase
    .from("ec_integration_configs")
    .select("webhook_secret_enc, credentials_enc, is_enabled")
    .eq("account_id", accountId)
    .eq("provider", "woocommerce")
    .maybeSingle();

  if (!cfg || !cfg.is_enabled) {
    return NextResponse.json(
      { error: "WooCommerce integration is not active for this account." },
      { status: 403 },
    );
  }

  let secret = "";
  if (cfg.webhook_secret_enc) {
    secret = decrypt(cfg.webhook_secret_enc);
  } else if (cfg.credentials_enc) {
    const parsedCreds = JSON.parse(decrypt(cfg.credentials_enc)) as Record<string, string>;
    secret = parsedCreds.webhookSecret ?? "";
  }
  if (!secret || !verifyWooWebhookSignature(rawBody, signature, secret)) {
    await supabase.from("ec_webhook_events").insert({
      account_id: accountId,
      source: "woocommerce",
      event_id: deliveryId || `invalid-${Date.now()}`,
      topic,
      signature_verified: false,
      status: "failed",
      error_message: "Invalid X-WC-Webhook-Signature",
    });
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  // Idempotent duplicate delivery check
  if (deliveryId) {
    const { data: existing } = await supabase
      .from("ec_webhook_events")
      .select("id")
      .eq("account_id", accountId)
      .eq("source", "woocommerce")
      .eq("event_id", deliveryId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ ok: true, duplicate: true });
    }
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const eventId = deliveryId || `${topic}-${String(payload.id ?? Date.now())}`;

  try {
    if (topic.startsWith("order.")) {
      const mapped = mapWooOrder(payload as unknown as WooCommerceOrderRaw);
      await supabase.from("ec_orders").upsert(
        {
          account_id: accountId,
          woo_order_id: mapped.wooOrderId,
          order_number: mapped.orderNumber,
          customer_name: mapped.customerName,
          customer_phone: mapped.customerPhone,
          customer_email: mapped.customerEmail,
          items: mapped.items,
          subtotal_inr: mapped.subtotalInr,
          discount_inr: mapped.discountInr,
          coupon_code: mapped.couponCode,
          shipping_inr: mapped.shippingInr,
          total_inr: mapped.totalInr,
          payment_status: mapped.paymentStatus,
          payment_method: mapped.paymentMethod,
          status: mapped.status,
          shipping_address: mapped.shippingAddress,
          ordered_at: mapped.orderedAt,
        },
        { onConflict: "account_id,woo_order_id" },
      );
    } else if (topic.startsWith("product.")) {
      const mapped = mapWooProduct(payload as unknown as WooCommerceProductRaw);
      await supabase.from("ec_products").upsert(
        {
          account_id: accountId,
          ...mapped,
          last_synced_at: new Date().toISOString(),
        },
        { onConflict: "account_id,woo_product_id" },
      );
    }

    await supabase.from("ec_webhook_events").insert({
      account_id: accountId,
      source: "woocommerce",
      event_id: eventId,
      topic,
      signature_verified: true,
      status: "processed",
      payload_summary: { id: payload.id ?? null, status: payload.status ?? null },
      processed_at: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, topic, eventId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Processing failed";
    await supabase.from("ec_webhook_events").insert({
      account_id: accountId,
      source: "woocommerce",
      event_id: eventId,
      topic,
      signature_verified: true,
      status: "failed",
      error_message: message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
