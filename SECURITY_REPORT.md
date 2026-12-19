# Security Report — El Colonia CRM

**Date:** 2026-12-19

## 1. Controls Verified
- **Database Row Level Security:** 48 / 48 tables in `supabase/migrations/001`–`061` call `ENABLE ROW LEVEL SECURITY`. Multi-tenant isolation keys off `account_id` and `is_account_member(account_id, role)`.
- **API Authorization:**
  - Dashboard/admin routes enforce `requireRole("viewer" | "agent" | "admin" | "owner")`.
  - Public `/api/v1/*` routes enforce `requireApiKey` (SHA-256 hash lookup, scopes, rate limiting).
  - Zero-DB demo deployments return `401` on `/api/whatsapp/*`, `/api/woocommerce/*`, `/api/workflows` / `/api/workflows/*`, and `/api/integrations*` (verified live).
- **Webhook Signature Verification:**
  - WooCommerce webhook (`src/app/api/woocommerce/webhook/route.ts`) verifies `X-WC-Webhook-Signature` with constant-time HMAC-SHA256, caps payload at 2 MB, and deduplicates `X-WC-Webhook-Delivery-Id`. **Fixed in this pass:** clean `503` if Supabase env vars are missing and `credentials_enc` secret fallback.
  - Workflow incoming webhook (`src/app/api/workflows/webhook/[workflowId]/route.ts`) enforces HMAC-SHA256 + `timingSafeEqual` + `256 KB` cap + `X-Delivery-Id` idempotency.
  - Cron endpoints enforce `Authorization: Bearer $CRON_SECRET`.
- **Credential Encryption:** Integration credentials are encrypted server-side using AES-256-GCM (`ENCRYPTION_KEY`) and never returned in API responses or exposed to client bundles.
- **SSRF Protection:** `src/lib/queue/ssrf-safe-fetch.ts` enforces HTTPS-only, blocks localhost/private/CGNAT/metadata IP ranges via both hostname and `node:dns/promises` lookup, sets 8s timeout, and caps response body to 128 KB.
- **Demo / Live Isolation:** Fixed `/orders`, `/products`, `/abandoned-carts`, `/analytics`, and `/integrations` so Live Mode NEVER renders demo rows or demo logs.
- **Secret Hygiene:** `.env*` and `.vercel` are gitignored; `.env.local` was NOT read or committed.

## 2. Security Recommendations / Open Items
- Set a strong random 64-hex `ENCRYPTION_KEY` and `CRON_SECRET` on production Hostinger/Vercel env.
- Configure `ALLOWED_INVITE_HOSTS` on bare/non-proxied deployments so invite links cannot inherit spoofed `Host` headers.
- Rotate any Supabase/Meta secrets that were ever shared earlier in chat before moving to production (never reuse the paused Ednex project `encqwsnylkuspxffhfkg`).
- Enable Supabase Auth email confirmation + strict Redirect URLs (`https://<crm-domain>/auth/callback`).
- Enable 2FA on Vercel, Supabase, GitHub, and Hostinger accounts.
- Next.js 16 warns that `middleware.ts` is deprecated in favor of `proxy.ts` (non-blocking today; plan codemod migration separately).
