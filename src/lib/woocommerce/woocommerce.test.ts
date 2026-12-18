import { describe, expect, it, vi } from "vitest";
import {
  mapWooOrder,
  mapWooProduct,
  mapWooStatusToEcStatus,
  validateWooStoreUrl,
  WooCommerceClient,
} from "./client";
import {
  signWooWebhookPayload,
  verifyWooWebhookSignature,
} from "./webhook-signature";

describe("WooCommerce webhook signature verification", () => {
  const secret = "whsec_elcolonia_test_secret_123";
  const body = JSON.stringify({ id: 5048, status: "processing", total: "2298.00" });

  it("accepts a valid base64 HMAC-SHA256 signature", () => {
    const sig = signWooWebhookPayload(body, secret);
    expect(verifyWooWebhookSignature(body, sig, secret)).toBe(true);
  });

  it("rejects tampered bodies or wrong secrets", () => {
    const sig = signWooWebhookPayload(body, secret);
    expect(verifyWooWebhookSignature(`${body} `, sig, secret)).toBe(false);
    expect(verifyWooWebhookSignature(body, sig, "wrong_secret")).toBe(false);
    expect(verifyWooWebhookSignature(body, "", secret)).toBe(false);
    expect(verifyWooWebhookSignature(body, null, secret)).toBe(false);
  });
});

describe("WooCommerce URL SSRF validation", () => {
  it("allows public HTTPS store URLs", () => {
    expect(validateWooStoreUrl("https://elcolonia.in").origin).toBe(
      "https://elcolonia.in",
    );
  });

  it("rejects HTTP and private/loopback hosts", () => {
    expect(() => validateWooStoreUrl("http://elcolonia.in")).toThrow(/HTTPS/);
    expect(() => validateWooStoreUrl("https://localhost:8443")).toThrow(/Private/);
    expect(() => validateWooStoreUrl("https://127.0.0.1")).toThrow(/Private/);
    expect(() => validateWooStoreUrl("https://169.254.169.254")).toThrow(/Private/);
    expect(() => validateWooStoreUrl("https://192.168.1.10")).toThrow(/Private/);
    expect(() => validateWooStoreUrl("https://user:pass@elcolonia.in")).toThrow(
      /credentials/,
    );
  });
});

describe("WooCommerce client retry & key format checks", () => {
  it("rejects malformed consumer keys", () => {
    expect(
      () =>
        new WooCommerceClient({
          storeUrl: "https://elcolonia.in",
          consumerKey: "bad_key",
          consumerSecret: "cs_valid",
        }),
    ).toThrow(/ck_/);
  });

  it("retries once on HTTP 503 and returns parsed JSON", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: 1001, name: "Attar" }]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    const client = new WooCommerceClient({
      storeUrl: "https://elcolonia.in",
      consumerKey: "ck_test_123",
      consumerSecret: "cs_test_456",
      maxRetries: 2,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const result = await client.testConnection();
    expect(result).toEqual({ ok: true, productCountSample: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("WooCommerce mappers", () => {
  it("maps statuses accurately", () => {
    expect(mapWooStatusToEcStatus("pending")).toBe("pending_payment");
    expect(mapWooStatusToEcStatus("on-hold")).toBe("pending_payment");
    expect(mapWooStatusToEcStatus("processing")).toBe("processing");
    expect(mapWooStatusToEcStatus("completed")).toBe("delivered");
    expect(mapWooStatusToEcStatus("cancelled")).toBe("cancelled");
    expect(mapWooStatusToEcStatus("refunded")).toBe("refunded");
  });

  it("maps orders and handles COD pending detection", () => {
    const mapped = mapWooOrder({
      id: 901,
      number: "901",
      status: "on-hold",
      total: "2999.00",
      discount_total: "0.00",
      shipping_total: "0.00",
      payment_method_title: "Cash on delivery (COD)",
      billing: {
        first_name: "Demo",
        last_name: "Buyer",
        email: "buyer@example.com",
        phone: "+919800000111",
        city: "New Delhi",
        state: "DL",
      },
      line_items: [{ product_id: 12, sku: "ELC-SET-303", name: "Bridal Set", quantity: 1, price: 2999 }],
    });
    expect(mapped.status).toBe("pending_payment");
    expect(mapped.paymentStatus).toBe("cod_pending");
    expect(mapped.totalInr).toBe(2999);
    expect(mapped.orderNumber).toBe("WC-901");
  });

  it("maps products and low-stock status", () => {
    const prod = mapWooProduct({
      id: 44,
      name: "Golden Aura Attar",
      sku: "ELC-ATT-002",
      price: "1199",
      regular_price: "1899",
      stock_quantity: 4,
      stock_status: "instock",
      short_description: "<p>Non-alcoholic attar</p>",
      categories: [{ id: 1, name: "Attar", slug: "attar" }],
    });
    expect(prod.stock_status).toBe("low_stock");
    expect(prod.description).toBe("Non-alcoholic attar");
    expect(prod.category).toBe("Attar");
  });
});
