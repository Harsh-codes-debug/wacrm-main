# Database Schema — El Colonia Commerce CRM

The database runs on **Supabase PostgreSQL** with multi-tenant `account_id` Row-Level Security (RLS) on every table.

> **Isolation Note:** Provision a **new, dedicated Supabase project** for El Colonia. Never reuse the old database containing previous demo data.

## 1. Migration Sequence

- **`001`–`059`** — Inherited `wacrm` core schema:
  - `accounts`, `profiles`, `account_invitations` (RBAC & multi-tenancy)
  - `contacts`, `tags`, `contact_tags`, `custom_fields`, `contact_custom_values`, `contact_notes`
  - `conversations`, `messages`, `quick_replies` (Realtime enabled)
  - `whatsapp_config`, `message_templates`, `broadcasts`, `broadcast_recipients`
  - `pipelines`, `pipeline_stages`, `deals`
  - `automations`, `automation_steps`, `automation_logs`, `flows`, `flow_runs`
  - `api_keys`, `webhook_endpoints`, `notifications`
  - `ai_config`, `ai_knowledge_documents`, `ai_knowledge_chunks` (full-text + optional `pgvector`)
- **`060_elcolonia_ecommerce.sql`** — **New El Colonia E-commerce Extension** (idempotent):

## 2. E-commerce Tables Added in Migration `060`

| Table / Extension | Purpose | RLS Access |
|---|---|---|
| `contacts` (extended columns) | Adds `total_spent`, `order_count`, `lifetime_value`, `last_purchase_at`, `marketing_consent` (`opted_in`/`pending`/`opted_out`), `consent_updated_at`, `customer_source`, `woo_customer_id`. | Inherited account-member RLS |
| `ec_products` | Product catalog synced with WooCommerce (`sku`, `woo_product_id`, `category`, `collection`, `price_inr`, `regular_price_inr`, `stock_qty`, `stock_status`, `attributes`, `image_url`). Unique on `(account_id, sku)` and partial unique on `(account_id, woo_product_id)`. | Read: `viewer+` · Write: `admin+` |
| `ec_orders` | Orders with all 7 statuses (`pending_payment`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`), payment status, coupon, tracking fields, JSONB `items` & `status_history`. | Read: `viewer+` · Write: `agent+` |
| `ec_abandoned_carts` | Cart recovery state (`cart_token`, `items`, `cart_total_inr`, `coupon_code`, `recovery_status`, `reminder_count`, `recovered_order_id`). | Read: `viewer+` · Write: `agent+` |
| `ec_integration_configs` | Server-side AES-256-GCM encrypted WooCommerce `consumer_key_enc`, `consumer_secret_enc`, `webhook_secret_enc`, `store_url`, `sync_options`. | `admin+` only |
| `ec_webhook_events` | Inbound webhook log with signature status, retry count, and `UNIQUE(account_id, source, event_id)` idempotency constraint. | Read: `admin+` |
| `ec_sync_logs` | Sync job audit records for customers, products, orders, inventory, and payments. | Read: `admin+` |
| `ec_audit_logs` | Workspace security and operational audit trail. | Read: `admin+` |

## 3. Backup & Recovery Procedure

1. Enable Supabase automated daily backups (or scheduled `pg_dump --format=custom` to encrypted off-site storage on free tier).
2. Store `ENCRYPTION_KEY` separately in a secure password manager — losing it prevents decrypting stored WhatsApp/WooCommerce/AI keys.
3. Verify schema integrity after applying migrations using `supabase/ci/verify-schema.sql` plus checking `ec_products`, `ec_orders`, `ec_abandoned_carts`, and `ec_integration_configs`.
