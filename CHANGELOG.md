# Changelog — El Colonia CRM

## 2026-12-19 — Production Readiness, Live Isolation & Open-Source Automation Upgrade
### Added
- Installed `supabase` CLI (`3.7.0`) dev dependency for schema linking and safe dry-run migration pushes.
- Created live RLS-scoped Supabase views (`OrdersLiveView`, `ProductsLiveView`, `AbandonedCartsLiveView`, `AnalyticsLiveView`) in `src/components/elcolonia/live-commerce-views.tsx`.
- Created `OwnerOnboardingChecklist` (`src/components/elcolonia/owner-onboarding-checklist.tsx`) with 7 skip-friendly steps visible only to Owner/Admin in Live Mode.
- Added `docker-compose.hostinger.yml` combining Next.js standalone app, Valkey 8 (BSD-3-Clause), and BullMQ worker (MIT) for Hostinger VPS deployment.
- Added optional Google / Apple OAuth hooks in `/login` strictly gated behind env flags (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` / `NEXT_PUBLIC_ENABLE_APPLE_OAUTH`) so unconfigured providers never appear.
- Created/updated deliverables: `PROJECT_AUDIT.md`, `TEST_REPORT.md`, `SECURITY_REPORT.md`, `DATABASE_SETUP.md`, `HOSTINGER_DEPLOYMENT.md`, `CLIENT_SETUP_GUIDE.md`, `CLEANUP_REPORT.md`, `CHANGELOG.md`, `PRODUCTION_READINESS.md`.
- Updated `.env.local.example` with non-secret `"WACRM El"` (`gmxmlwrksdqfikmiyvwl`) placeholders and empty secret slots.

### Fixed
- **Critical Live/Demo isolation:** `/orders`, `/products`, `/abandoned-carts`, and `/analytics` now render live Supabase views when `!isDemo` instead of fictional demo data.
- **Integrations live isolation & honest statuses:** `integrations-view.tsx` now fetches `GET /api/integrations` in live mode, hides demo logs outside demo mode, separates **Prioritized** vs **Coming soon** integrations, and shows exact statuses (`Not configured`, `Connected and verified`, `Connection failed`, `Demo only`, `Coming soon`).
- **WooCommerce webhook hardening:** Added clean `503` guard for missing Supabase env vars and `credentials_enc` HMAC secret fallback in `src/app/api/woocommerce/webhook/route.ts`.
- Replaced 2 remaining `"Aarav"` sample strings in `src/lib/workflows/workflows.test.ts`.
- Fixed PostgREST `PromiseLike.finally` type error in `live-commerce-views.tsx`.

### Changed
- Switched default theme accent to enterprise blue (`#2563EB`) and light-mode secondary text to `#52525B` (`elcolonia.crm.theme.v3`), keeping optional dark mode and neutral surfaces (`#F7F8FA`, `#FFFFFF`, `#18181B`, `#E4E4E7`).
- Simplified sidebar to **Workspace** (Overview, Inbox), **Commerce** (Orders, Customers, Products, Abandoned Carts), **Marketing** (Campaigns, Automations, Templates), and **Management** (Analytics, Integrations, Team, Settings); moved AI Assistant (`/agents`) into Settings sub-navigation.

### Removed
- Removed 5 unused Next.js starter SVGs from `public/` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).

## Earlier (2026-12-19)
- `69ef882` — Merge public repository history.
- `203cf9d` — Open-source BullMQ + Valkey queue adapter, SSRF-safe fetch, standalone worker, tenant config, runtime-status API, cost-tier badges, and license/cost docs.
- `2711bf1` — Matched exact `/api/workflows` path in zero-DB middleware auth guard.
- `1b2b0e1` — React Flow visual workflow builder, 15 triggers, 14 action/logic nodes, 13 templates, workflow APIs, migration `061`, and 33-app integrations marketplace.
- `7081ab6` — Neutral enterprise SaaS UI redesign and consistent v2 demo dataset.
