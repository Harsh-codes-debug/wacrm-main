import type {
  MappedOrderPayload,
  WooCommerceOrderRaw,
  WooCommerceProductRaw,
} from "./types";

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /\.local$/i,
  /\.internal$/i,
];

/**
 * Validates a merchant-supplied WooCommerce store URL.
 * Requires HTTPS and rejects loopback, link-local, and RFC-1918 private hosts
 * to prevent SSRF attacks from the server-side sync client.
 */
export function validateWooStoreUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid WooCommerce store URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("WooCommerce store URL must use HTTPS.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Store URL must not embed credentials.");
  }

  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
    throw new Error("Private or loopback store URLs are not allowed.");
  }

  return parsed;
}

export interface WooClientOptions {
  storeUrl: string;
  consumerKey: string;
  consumerSecret: string;
  timeoutMs?: number;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
}

export class WooCommerceClient {
  private readonly baseUrl: URL;
  private readonly authHeader: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: WooClientOptions) {
    this.baseUrl = validateWooStoreUrl(options.storeUrl);
    if (!options.consumerKey.startsWith("ck_") || !options.consumerSecret.startsWith("cs_")) {
      throw new Error(
        "WooCommerce API keys must start with 'ck_' and 'cs_' respectively.",
      );
    }
    const token = Buffer.from(
      `${options.consumerKey}:${options.consumerSecret}`,
      "utf8",
    ).toString("base64");
    this.authHeader = `Basic ${token}`;
    this.timeoutMs = options.timeoutMs ?? 12_000;
    this.maxRetries = options.maxRetries ?? 2;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`/wp-json/wc/v3${cleanPath}`, this.baseUrl.origin);

    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await this.fetchImpl(url.toString(), {
          ...init,
          headers: {
            Authorization: this.authHeader,
            Accept: "application/json",
            "Content-Type": "application/json",
            ...(init.headers ?? {}),
          },
          signal: controller.signal,
          cache: "no-store",
        });

        if (res.ok) {
          return (await res.json()) as T;
        }

        const retryable = res.status === 429 || res.status >= 500;
        const bodyText = await res.text().catch(() => "");
        lastError = new Error(
          `WooCommerce API returned HTTP ${res.status}${bodyText ? `: ${bodyText.slice(0, 160)}` : ""}`,
        );
        if (!retryable || attempt === this.maxRetries) {
          throw lastError;
        }
      } catch (err) {
        lastError = err instanceof Error ? err : new Error("WooCommerce request failed");
        if (attempt === this.maxRetries) {
          throw lastError;
        }
      } finally {
        clearTimeout(timer);
      }

      // Exponential backoff (150ms, 300ms...)
      await new Promise((r) => setTimeout(r, 150 * Math.pow(2, attempt)));
    }

    throw lastError ?? new Error("WooCommerce request failed");
  }

  async testConnection(): Promise<{ ok: boolean; productCountSample: number }> {
    const products = await this.request<WooCommerceProductRaw[]>(
      "/products?per_page=1&status=publish",
    );
    return {
      ok: true,
      productCountSample: Array.isArray(products) ? products.length : 0,
    };
  }
}

export function mapWooStatusToEcStatus(
  wooStatus: string,
): MappedOrderPayload["status"] {
  switch (wooStatus.toLowerCase()) {
    case "pending":
    case "on-hold":
      return "pending_payment";
    case "processing":
      return "processing";
    case "shipped":
    case "in-transit":
      return "shipped";
    case "completed":
      return "delivered";
    case "cancelled":
    case "failed":
      return "cancelled";
    case "refunded":
      return "refunded";
    default:
      return "confirmed";
  }
}

export function mapWooOrder(raw: WooCommerceOrderRaw): MappedOrderPayload {
  const total = Number(raw.total ?? 0) || 0;
  const discount = Number(raw.discount_total ?? 0) || 0;
  const shipping = Number(raw.shipping_total ?? 0) || 0;
  const subtotal = Math.max(0, total + discount - shipping);
  const fullName = [raw.billing?.first_name, raw.billing?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  const address = [
    raw.billing?.address_1,
    raw.billing?.city,
    raw.billing?.state,
    raw.billing?.postcode,
  ]
    .filter(Boolean)
    .join(", ");
  const status = mapWooStatusToEcStatus(raw.status);
  const paymentMethod = raw.payment_method_title || "Online";

  const paymentStatus: MappedOrderPayload["paymentStatus"] =
    status === "refunded"
      ? "refunded"
      : raw.date_paid_gmt
        ? "paid"
        : /cod|cash on delivery/i.test(paymentMethod)
          ? "cod_pending"
          : status === "cancelled"
            ? "failed"
            : "pending";

  return {
    wooOrderId: String(raw.id),
    orderNumber: raw.number ? `WC-${raw.number}` : `WC-${raw.id}`,
    customerName: fullName || raw.billing?.email || "WooCommerce Customer",
    customerPhone: raw.billing?.phone ?? "",
    customerEmail: raw.billing?.email ?? "",
    status,
    paymentStatus,
    paymentMethod,
    subtotalInr: Math.round(subtotal * 100) / 100,
    discountInr: Math.round(discount * 100) / 100,
    couponCode: raw.coupon_lines?.[0]?.code?.toUpperCase() || null,
    shippingInr: Math.round(shipping * 100) / 100,
    totalInr: Math.round(total * 100) / 100,
    shippingAddress: address,
    items: (raw.line_items ?? []).map((item) => ({
      productId: String(item.product_id ?? ""),
      sku: item.sku || `WC-${item.product_id ?? "ITEM"}`,
      name: item.name || "Product",
      quantity: Math.max(1, Number(item.quantity ?? 1)),
      unitPriceInr: Number(item.price ?? 0) || 0,
    })),
    orderedAt: raw.date_created_gmt
      ? `${raw.date_created_gmt}Z`
      : new Date().toISOString(),
  };
}

export function mapWooProduct(raw: WooCommerceProductRaw) {
  const price = Number(raw.price ?? 0) || 0;
  const regularPrice = Number(raw.regular_price ?? price) || price;
  const stockQty = Math.max(0, Number(raw.stock_quantity ?? 0) || 0);
  const stockStatus: "in_stock" | "low_stock" | "out_of_stock" =
    raw.stock_status === "outofstock" || (raw.stock_quantity != null && stockQty === 0)
      ? "out_of_stock"
      : raw.stock_quantity != null && stockQty <= 6
        ? "low_stock"
        : "in_stock";

  return {
    woo_product_id: String(raw.id),
    sku: raw.sku || `WC-SKU-${raw.id}`,
    name: raw.name,
    category: raw.categories?.[0]?.name || "Uncategorised",
    price_inr: price,
    regular_price_inr: regularPrice,
    stock_qty: stockQty,
    stock_status: stockStatus,
    description: (raw.short_description || raw.description || "")
      .replace(/<[^>]+>/g, "")
      .trim(),
    image_url: raw.images?.[0]?.src || null,
  };
}
