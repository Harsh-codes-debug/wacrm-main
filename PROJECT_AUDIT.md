# Project Audit — El Colonia CRM

**Audit Date:** 2026-12-19  
**Baseline Backup:** branch & tag `backup/pre-prod-readiness-2026-12-19` (`69ef882`)  
**Stack:** Next.js 16.3.8 (App Router, Turbopack), React 19.2.4, TypeScript, Tailwind CSS v4, shadcn/Base UI, Supabase PostgreSQL + Auth + Storage + Realtime, `@xyflow/react` v12, `@dagrejs/dagre`, BullMQ + ioredis (MIT), Valkey 8 (BSD-3-Clause).

## 1. Existing Working Architecture
- **Frontend Modules (19 routes under `src/app/(dashboard)/`):** Overview, Inbox, Orders, Customers, Products, Abandoned Carts, Campaigns, Automations (+ `/new`, `/[id]/edit`, `/[id]/logs`), Templates, Flows, Pipelines, Contacts, Broadcasts, Analytics, AI Assistant (`/agents`), Integrations, Team, Notifications, Settings.
- **API Surface:** 72 API route handlers under `src/app/api/`, including `/api/v1/*` (API-key scoped), `/api/account/*`, `/api/automations/*`, `/api/flows/*`, `/api/workflows/*`, `/api/integrations/*`, `/api/woocommerce/*`, `/api/whatsapp/*`, `/api/ai/*`, `/api/demo/*`.
- **Database Migrations:** 59 SQL files (`001_initial_schema.sql` – `061_advanced_automations_integrations.sql`; numbering skips `050` and `056`). 48 tables created; **48/48 tables have Row Level Security enabled**. Zero `DROP TABLE` / `TRUNCATE` destructive statements found.
- **Auth & Roles:** 4 database roles enforced via RLS and `requireRole`: `owner`, `admin`, `agent`, `viewer`. (Adding a 5th `manager` role is deferred to backlog so `account_role` constraints are not altered without approval.)

## 2. Critical Bugs Found & Fixed in This Pass
1. **Demo data leaking into Live Mode routes:** `/orders`, `/products`, `/abandoned-carts`, and `/analytics` rendered Demo views unconditionally even when `!isDemo`. Fixed with real RLS-scoped Supabase live views ([live-commerce-views.tsx](src/components/elcolonia/live-commerce-views.tsx)) showing genuine `0` metrics and helpful empty states.
2. **Integrations screen reading demo store in Live Mode:** `integrations-view.tsx` previously displayed demo logs/states even in live mode. Fixed to query `GET /api/integrations` when `!isDemo` and hide demo logs outside Demo Mode.
3. **WooCommerce webhook secret mismatch & missing env crash:** `src/app/api/woocommerce/webhook/route.ts` called `createClient(undefined!, undefined!)` if DB env vars were absent and only read `webhook_secret_enc` (ignoring `credentials_enc` saved from the Integrations Marketplace). Fixed with a clean `503` env guard and `credentials_enc` fallback.
4. **Unused Next.js starter SVGs:** Removed 5 unreferenced starter assets from `public/`.
5. **Legacy sample name in tests:** Replaced two `"Aarav"` occurrences in `src/lib/workflows/workflows.test.ts`.
6. **Hard-to-discover optional AI Assistant vs. simplified nav:** Moved `/agents` out of the primary sidebar into Settings sub-navigation while keeping the route functional.

## 3. Incomplete / Credential-Dependent Items
- **Live Supabase project `"WACRM El"` (`gmxmlwrksdqfikmiyvwl`):** Needs user `npx supabase login`, `npx supabase link`, secret keys in `.env.local`, and OK before `db push`.
- **Docker daemon:** Docker Desktop binary is installed, but daemon was not running during audit (blocks local `supabase start` until opened).
- **External Integrations requiring credentials/adapters:** WhatsApp Cloud API, WooCommerce (live `elcolonia.in` is currently static HTML), Razorpay, Shiprocket, Google Sheets, Gmail, OpenAI, Anthropic Claude, and secondary Marketplace adapters (under **Coming soon**).
- **Playwright / Chrome DevTools screenshots:** Unavailable in this environment (`DevToolsActivePort` absent).
