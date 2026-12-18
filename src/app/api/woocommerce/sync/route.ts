import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { decrypt } from "@/lib/whatsapp/encryption";
import {
  mapWooOrder,
  mapWooProduct,
  WooCommerceClient,
} from "@/lib/woocommerce/client";
import type {
  WooCommerceCustomerRaw,
  WooCommerceOrderRaw,
  WooCommerceProductRaw,
} from "@/lib/woocommerce/types";

type SyncEntity = "customers" | "products" | "orders" | "inventory";

/**
 * POST /api/woocommerce/sync
 * Admin-only on-demand sync from WooCommerce REST API v3 into Supabase.
 */
export async function POST(req: Request) {
  try {
    const ctx = await requireRole("admin");
    const body = (await req.json().catch(() => ({}))) as { entity?: SyncEntity };
    const entity: SyncEntity = body.entity ?? "orders";
    if (!["customers", "products", "orders", "inventory"].includes(entity)) {
      return NextResponse.json({ error: "Invalid sync entity." }, { status: 400 });
    }

    const { data: cfg } = await ctx.supabase
      .from("ec_integration_configs")
      .select("store_url, consumer_key_enc, consumer_secret_enc, is_enabled")
      .eq("account_id", ctx.accountId)
      .eq("provider", "woocommerce")
      .maybeSingle();

    if (!cfg || !cfg.is_enabled) {
      return NextResponse.json(
        { error: "WooCommerce integration is not configured or enabled." },
        { status: 400 },
      );
    }

    const client = new WooCommerceClient({
      storeUrl: cfg.store_url,
      consumerKey: decrypt(cfg.consumer_key_enc),
      consumerSecret: decrypt(cfg.consumer_secret_enc),
    });

    let count = 0;
    const now = new Date().toISOString();

    if (entity === "products" || entity === "inventory") {
      const products = await client.request<WooCommerceProductRaw[]>(
        "/products?per_page=50",
      );
      for (const raw of products) {
        const mapped = mapWooProduct(raw);
        await ctx.supabase.from("ec_products").upsert(
          { account_id: ctx.accountId, ...mapped, last_synced_at: now },
          { onConflict: "account_id,woo_product_id" },
        );
        count++;
      }
    } else if (entity === "orders") {
      const orders = await client.request<WooCommerceOrderRaw[]>(
        "/orders?per_page=50",
      );
      for (const raw of orders) {
        const mapped = mapWooOrder(raw);
        await ctx.supabase.from("ec_orders").upsert(
          {
            account_id: ctx.accountId,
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
        count++;
      }
    } else if (entity === "customers") {
      const customers = await client.request<WooCommerceCustomerRaw[]>(
        "/customers?per_page=50",
      );
      for (const c of customers) {
        const phone = c.billing?.phone?.replace(/\D/g, "");
        if (!phone) continue;
        const name = [c.first_name, c.last_name].filter(Boolean).join(" ").trim();
        await ctx.supabase.from("contacts").upsert(
          {
            account_id: ctx.accountId,
            user_id: ctx.userId,
            phone,
            name: name || c.email || "WooCommerce Customer",
            email: c.email || null,
            woo_customer_id: String(c.id),
            customer_source: "woocommerce",
          },
          { onConflict: "account_id,phone" },
        );
        count++;
      }
    }

    await ctx.supabase
      .from("ec_integration_configs")
      .update({ last_synced_at: now })
      .eq("account_id", ctx.accountId)
      .eq("provider", "woocommerce");

    await ctx.supabase.from("ec_sync_logs").insert({
      account_id: ctx.accountId,
      provider: "woocommerce",
      entity,
      direction: "inbound",
      status: "success",
      records_processed: count,
      message: `Synced ${count} ${entity} record(s) from WooCommerce.`,
    });

    return NextResponse.json({ ok: true, entity, count, syncedAt: now });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("WooCommerce API")) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 502 });
    }
    return toErrorResponse(err);
  }
}
