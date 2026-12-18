# API Documentation — El Colonia Commerce CRM

All live API routes enforce authentication and return JSON errors cleanly without exposing secrets.

## 1. Demo Mode Endpoints

| Method | Path | Auth | Behavior |
|---|---|---|---|
| `POST` | `/api/demo/enter` | Public **only** when `NEXT_PUBLIC_DEMO_MODE=true` | Sets `elcolonia_demo=1` preview cookie. Returns `403` when Demo Mode is disabled. Grants zero API/DB access. |
| `POST` | `/api/demo/exit` | Public | Clears `elcolonia_demo` cookie. |

## 2. WooCommerce Integration Endpoints

| Method | Path | Auth | Behavior |
|---|---|---|---|
| `GET` | `/api/woocommerce/config` | Admin session | Returns masked metadata (`store_url`, `sync_options`, `is_enabled`, sync timestamps). **Never returns API secrets.** |
| `POST` | `/api/woocommerce/config` | Admin session | Validates HTTPS public URL (SSRF check) and `ck_`/`cs_` key format; encrypts secrets with AES-256-GCM. |
| `POST` | `/api/woocommerce/test` | Admin session | Probes `/wp-json/wc/v3/products?per_page=1` server-side; logs honest result in `ec_sync_logs`. |
| `POST` | `/api/woocommerce/sync` | Admin session | Body `{ "entity": "customers" \| "products" \| "orders" \| "inventory" }`. Upserts up to 50 records per batch with retries. |
| `POST` | `/api/woocommerce/webhook?accountId=<uuid>` | HMAC-SHA256 (`X-WC-Webhook-Signature`) | Capped body (2 MB), handles WooCommerce ping, constant-time HMAC check, deduplicates via `X-WC-Webhook-Delivery-Id`, upserts order/product. |

## 3. WhatsApp Cloud API Endpoints (Inherited Core)

- `GET/POST /api/whatsapp/webhook` — Meta verification challenge & HMAC-SHA256 signed inbound event receiver.
- `GET/POST /api/whatsapp/config` — Encrypted WABA settings (admin-only).
- `POST /api/whatsapp/send` — Send text, media, interactive, or approved template message (agent+).
- `POST /api/whatsapp/broadcast` — Launch template broadcast (agent+).
- `POST /api/whatsapp/templates/submit`, `POST /api/whatsapp/templates/sync`, `DELETE /api/whatsapp/templates/[id]` — Template lifecycle.
- `GET /api/whatsapp/health` — Connection health status.

## 4. Public Developer API (`/api/v1`)

Authenticated via `Authorization: Bearer wacrm_live_...` scoped API keys (hashed in DB via SHA-256). See [docs/public-api.md](./docs/public-api.md) for full details:
- `GET /api/v1/me`
- `GET/POST /api/v1/contacts`, `GET/PATCH /api/v1/contacts/[id]`
- `GET /api/v1/conversations`, `GET /api/v1/conversations/[id]/messages`
- `POST /api/v1/messages`
- `GET/POST /api/v1/broadcasts`, `GET /api/v1/broadcasts/[id]`
- `GET/POST /api/v1/webhooks`, `DELETE /api/v1/webhooks/[id]`

## 5. AI & Account Endpoints

- `GET/POST /api/ai/config`, `POST /api/ai/test`, `POST /api/ai/draft`, `POST /api/ai/playground`, `GET/POST /api/ai/knowledge`
- `GET/POST /api/account/members`, `GET/POST /api/account/invitations`, `GET/POST /api/account/api-keys`
