# WooCommerce Integration Guide — El Colonia

> **Current Website Note:** As of 2026-12-19, `https://elcolonia.in/` serves static HTML/CSS over Cloudflare (not WordPress/WooCommerce). This integration layer is **ready for the proposed WordPress + WooCommerce redesign**. Do not connect or alter the live website without owner authorization.

## 1. Prerequisites (Once Staging/Redesign Site Is Ready)

1. WordPress + WooCommerce with **HTTPS** enabled on a public domain (e.g., `https://staging.elcolonia.in` or `https://elcolonia.in`).
2. Permalinks set to anything other than "Plain" so `/wp-json/wc/v3/` is active.
3. Dedicated API key created in **WooCommerce → Settings → Advanced → REST API → Add key** with **Read/Write** permissions (`ck_...` and `cs_...`).

## 2. Configure in El Colonia Commerce CRM

1. Open **Integrations** in the CRM sidebar (Live Mode, Admin/Owner role).
2. Enter:
   - **Store URL** (`https://...` — private/localhost URLs are blocked for SSRF protection).
   - **Consumer Key** (`ck_...`).
   - **Consumer Secret** (`cs_...`).
   - **Webhook Secret** (generate a strong random string).
3. Click **Save Encrypted Keys** — secrets are encrypted server-side via **AES-256-GCM** using `ENCRYPTION_KEY`.
4. Click **Test Connection** to verify live REST API v3 access.

## 3. Configure Webhooks in WooCommerce

Under **WooCommerce → Settings → Advanced → Webhooks**, create active webhooks pointing to:

```text
https://<your-crm-domain>/api/woocommerce/webhook?accountId=<YOUR_ACCOUNT_UUID>
```

| Webhook Name | Topic | Secret |
|---|---|---|
| CRM Order Created | `order.created` | Same secret saved above |
| CRM Order Updated | `order.updated` | Same secret saved above |
| CRM Product Created | `product.created` | Same secret saved above |
| CRM Product Updated | `product.updated` | Same secret saved above |
| CRM Customer Created | `customer.created` | Optional (also supported via manual sync) |

## 4. Security & Reliability Guarantees

- **Signature Verification:** Every POST must pass constant-time base64 HMAC-SHA256 validation against `X-WC-Webhook-Signature`.
- **Body Size Cap:** Payloads exceeding 2 MB return `413 Payload Too Large`.
- **Duplicate Event Protection:** `X-WC-Webhook-Delivery-Id` is stored in `ec_webhook_events` with `UNIQUE(account_id, source, event_id)`; duplicate retries return `{ ok: true, duplicate: true }` with no double processing.
- **Retry with Exponential Backoff:** Outbound REST v3 calls retry automatically on HTTP `429` and `5xx`.
- **Abandoned Cart Capture:** WooCommerce does not ship a native abandoned-cart webhook; install a lightweight WooCommerce cart-capture plugin or hook `woocommerce_cart_updated` to POST abandoned checkout tokens into `ec_abandoned_carts` after owner approval.
