# Changelog — El Colonia Commerce CRM

## [1.0.0-elcolonia] — 2026-12-19

### Removed
- Backed up prior state to Git tag `backup/pre-elcolonia-ednex-2026-12-19`, branch `backup/ednex-academy-2026-12-19`, and zip archive `wacrm-ednex-backup-2026-12-19.zip`.
- Removed all Ednex Academy and NextGen branding, logos, favicons, routes (`/api/ednex/seed`, `/api/integrations/google-lead`), libraries (`src/lib/ednex/*`), educational pipeline stages, and institute documentation (`docs/google-forms-sheets-integration.md`).
- Cleared Ednex placeholder from `.env.local` `META_APP_SECRET` and verified zero stray references remain.

### Added
- **El Colonia Brand System:** Derived palette (`#a67c2e` / `#8c6325` / `#dfbd76` / `#fbf4e9` / `#18130e`) and typography (`Cormorant Garamond` + `Jost`) directly from `https://elcolonia.in/`. Added `ElColoniaLogo`, bespoke SVG diamond crest favicon, and default Light mode with full Dark mode toggle.
- **Isolated Demo Mode (`src/lib/demo/*`, `/api/demo/*`):** Fictional El Colonia sample dataset persisted locally in `localStorage`, strictly gated on `NEXT_PUBLIC_DEMO_MODE=true`, with zero API auth bypass and disabled outbound messaging.
- **14-Section Navigation & E-commerce Screens:** Overview, WhatsApp Inbox (demo interactive + live Supabase), Customers (`/customers` + `/contacts`), Orders (`/orders`), Products (`/products`), Abandoned Carts (`/abandoned-carts`), Campaigns (`/campaigns` + `/broadcasts`), Automations (19 e-commerce workflows), Message Templates (`/templates`), AI Assistant (`/agents` grounded simulator + live BYOK), Analytics (`/analytics`), Integrations (`/integrations`), Team Management (`/team`), and Settings (`/settings`).
- **WooCommerce Integration Layer:** REST API v3 client with SSRF validation & retry backoff, constant-time HMAC-SHA256 webhook verification, idempotent webhook event receiver (`/api/woocommerce/webhook`), encrypted config API (`/api/woocommerce/config`), test & manual sync routes, and Vitest unit tests (`src/lib/woocommerce/woocommerce.test.ts`).
- **Database Migration (`supabase/migrations/060_elcolonia_ecommerce.sql`):** Idempotent RLS-protected tables for `ec_products`, `ec_orders`, `ec_abandoned_carts`, `ec_integration_configs`, `ec_webhook_events`, `ec_sync_logs`, `ec_audit_logs`, plus `contacts` LTV/consent extensions.
- **Documentation Suite:** Rewrote `README.md` and `CHANGELOG.md`; added `PRD.md`, `TECHNICAL_BLUEPRINT.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `AUTOMATION_WORKFLOWS.md`, `WOOCOMMERCE_INTEGRATION.md`, `WHATSAPP_SETUP.md`, `DEPLOYMENT_GUIDE.md`, and `CLIENT_DEMO_GUIDE.md`.

### Changed
- Updated `src/middleware.ts` to protect all 19 dashboard routes and allow explicit env-gated Demo Preview cookies for UI-only offline presentations.
- Updated `src/app/(auth)/login/page.tsx` and `src/app/(auth)/signup/page.tsx` with El Colonia editorial branding and one-click Demo Mode launch button.
- Restored `src/app/(dashboard)/pipelines/page.tsx` and `messages/en.json` to clean commerce terminology.
