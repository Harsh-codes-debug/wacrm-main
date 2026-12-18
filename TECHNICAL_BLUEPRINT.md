# Technical Blueprint — El Colonia Commerce CRM

## 1. High-Level Architecture

```mermaid
flowchart LR
  subgraph Client["Browser Client (Next.js 16 + React 19)"]
    UI["El Colonia Commerce CRM UI\n(Tailwind v4 + Jost / Cormorant Garamond)"]
    Demo["Isolated DemoStore\n(localStorage only — outbound blocked)"]
  end

  subgraph Server["Next.js Server / API Layer"]
    MW["middleware.ts\nAuth + explicit Demo Preview gate"]
    WA["WhatsApp Cloud API Layer\nHMAC-SHA256 + Graph API"]
    WOO["WooCommerce v3 Client\nSSRF guard + Retry + HMAC Webhook"]
    AI["Modular AI Layer\nBYOK (OpenAI / Anthropic / Compatible)"]
    ENC["AES-256-GCM Encryption\nsrc/lib/whatsapp/encryption.ts"]
  end

  subgraph Data["Dedicated Supabase Project (Live Mode)"]
    PG["PostgreSQL + RLS\n(Migrations 001–060)"]
    RT["Supabase Realtime\n(messages & conversations)"]
    ST["Supabase Storage\n(avatars / chat-media / flow-media)"]
  end

  UI -->|"Live Mode"| MW
  UI -->|"Demo Mode (NEXT_PUBLIC_DEMO_MODE=true)"| Demo
  MW --> PG
  WA -->|"Official Meta Graph API"| Meta["Meta WhatsApp Business Platform"]
  WOO -->|"HTTPS REST v3 + Webhooks"| Store["Proposed WordPress + WooCommerce Site"]
  WOO --> ENC
  WA --> ENC
  AI --> ENC
  PG --> RT
```

## 2. Technology Stack

- **Framework:** Next.js `16.3.8` (App Router, Turbopack, `output: "standalone"`)
- **UI & Charts:** React `19.2.4`, Tailwind CSS v4, Base UI (`@base-ui/react`), Lucide icons, Recharts `3.10.1`
- **Flows & Pipelines:** `@xyflow/react`, `@dagrejs/dagre`, `@dnd-kit/core`
- **Data & Auth:** Supabase PostgreSQL, `@supabase/ssr`, `@supabase/supabase-js`
- **i18n:** `next-intl` (`messages/en.json` updated exclusively for El Colonia; `es/ko/pt` retained for template compatibility)
- **Testing:** Vitest `5.0.5`

## 3. Demo Mode Isolation Architecture

1. Controlled by explicit server/client flag `NEXT_PUBLIC_DEMO_MODE=true` and cookie `elcolonia_demo=1` (issued via `POST /api/demo/enter`, cleared via `POST /api/demo/exit`).
2. **Zero API Auth Bypass:** Every backend API endpoint (`/api/woocommerce/*`, `/api/whatsapp/*`, `/api/account/*`, `/api/ai/*`, `/api/automations/*`, `/api/v1/*`) continues to require real Supabase session auth or scoped API key.
3. **Zero Outbound Messaging:** In Demo Mode, inbox sends, cart reminders, campaign drafts, and automation tests mutate only browser-local `localStorage` (`elcolonia.demo.state.v1`) and label events explicitly as `Simulated`.
4. **Offline Readiness:** Works cleanly in client presentations even if Supabase, Meta, or WooCommerce are paused or unconfigured.

## 4. Security Boundaries

- **Encryption at Rest:** `ENCRYPTION_KEY` (32-byte hex, AES-256-GCM) encrypts WhatsApp access tokens, WooCommerce consumer keys/secrets/webhook secrets, and AI API keys.
- **Webhook Authentication:**
  - Meta: `X-Hub-Signature-256` HMAC-SHA256 verification.
  - WooCommerce: `X-WC-Webhook-Signature` base64 HMAC-SHA256 constant-time verification (`crypto.timingSafeEqual`).
- **SSRF Protection:** `validateWooStoreUrl()` requires HTTPS and blocks loopback, link-local (`169.254.*`), and RFC-1918 private hosts.
- **Idempotency:** `ec_webhook_events` enforces `UNIQUE(account_id, source, event_id)` to ignore retried duplicate deliveries safely.
- **Security Headers:** HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy-Report-Only` configured in `next.config.ts`.
- **RBAC:** 4 hierarchical roles (`viewer < agent < admin < owner`) enforced in both TypeScript (`src/lib/auth/roles.ts`) and Postgres RLS (`is_account_member`).
