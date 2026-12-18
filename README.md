# CRM — El Colonia Commerce CRM

> WhatsApp Business CRM, e-commerce operations console, and WooCommerce-ready automation platform customized for **El Colonia** (`https://elcolonia.in/` — *Exquisite Indian Jewellery & Attars*).

Built on **Next.js 16 (App Router, React 19)**, **Tailwind CSS v4**, **Recharts**, and **Supabase (PostgreSQL + Auth + Storage + Realtime)** — reusing the battle-tested `wacrm` core architecture and extended with dedicated e-commerce modules and an isolated client **Demo Mode**.

---

## Status Overview

| Area | Status | Notes |
|---|---|---|
| Brand Identity & Design System (`elcolonia.in` palette + Cormorant Garamond / Jost) | **Completed** | Light (default) & Dark modes, Antique Gold `#a67c2e` / `#8c6325`, Espresso `#18130e`, Ivory `#faf7f2`. |
| Ednex / NextGen Removal & Backup | **Completed** | Full backup preserved via Git tag `backup/pre-elcolonia-ednex-2026-12-19`, branch `backup/ednex-academy-2026-12-19`, and zip archive. |
| Isolated Demo Mode (Client Presentation) | **Completed (Simulated)** | Browser-local fictional data; zero outbound WhatsApp messages or live WooCommerce requests. |
| 14-Section Sidebar & E-commerce Modules | **Completed** | Overview, WhatsApp Inbox, Customers, Orders, Products, Abandoned Carts, Campaigns, Automations, Message Templates, AI Assistant, Analytics, Integrations, Team Management, Settings. |
| WooCommerce REST API v3 & HMAC Webhook Layer | **Ready (Not Live-Connected)** | Client, SSRF guard, HMAC-SHA256 verifier, idempotency guard, API routes, and SQL migration `060_elcolonia_ecommerce.sql` shipped with unit tests. Live connection awaits proposed WordPress/WooCommerce site. |
| Meta WhatsApp Business Cloud API | **Inherited Core Ready (Pending Credentials)** | Existing official Graph API layer + webhook verification preserved. Requires El Colonia WABA credentials and Meta template approval before live sending. |
| Dedicated Production Supabase Project | **Pending Provisioning** | Do not reuse any previous project DB; provision a fresh Supabase project for El Colonia and apply migrations `001`–`060`. |

---

## Quick Start (Local Demo Mode)

```bash
npm install
cp .env.local.example .env.local
# Keep NEXT_PUBLIC_DEMO_MODE=true for offline client demonstrations
npm run dev
```

1. Open [http://localhost:3000/login](http://localhost:3000/login).
2. Click **Explore Demo Mode** to launch the isolated presentation workspace immediately (works even without Supabase, WooCommerce, or Meta credentials).
3. All edits stay inside browser `localStorage` under `elcolonia.demo.state.v1` and can be reset anytime from the top **DEMO MODE** banner.

---

## Project Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js 16 dev server on `http://localhost:3000` |
| `npm run typecheck` | Run TypeScript (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest unit test suite |
| `npm run build` | Build production bundle (`.next/standalone`) |

---

## Documentation Index

- [PRD.md](./PRD.md) — Product requirements, scope, brand research, and owner confirmations
- [TECHNICAL_BLUEPRINT.md](./TECHNICAL_BLUEPRINT.md) — Architecture, security boundaries, and Demo Mode isolation
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Core Supabase schema + migration `060_elcolonia_ecommerce.sql`
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) — Internal, WooCommerce, Demo, WhatsApp, and `/api/v1` endpoints
- [AUTOMATION_WORKFLOWS.md](./AUTOMATION_WORKFLOWS.md) — 19 e-commerce WhatsApp workflows & compliance rules
- [WOOCOMMERCE_INTEGRATION.md](./WOOCOMMERCE_INTEGRATION.md) — REST API v3 sync & authenticated webhook setup
- [WHATSAPP_SETUP.md](./WHATSAPP_SETUP.md) — Official Meta WhatsApp Cloud API onboarding guide
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) — Docker / VPS / managed Node.js deployment checklist
- [CLIENT_DEMO_GUIDE.md](./CLIENT_DEMO_GUIDE.md) — Step-by-step walkthrough for presenting to El Colonia
- [CHANGELOG.md](./CHANGELOG.md) — Transformation history
