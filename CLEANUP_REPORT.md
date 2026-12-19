# Cleanup Report — El Colonia CRM

**Date:** 2026-12-19  
**Method:** Dependency-aware audit using `git grep` and import/reference scans before deleting anything.

## 1. Removed Files (Verified Zero References)
- `public/file.svg` (unused Next.js starter template SVG)
- `public/globe.svg` (unused Next.js starter template SVG)
- `public/next.svg` (unused Next.js starter template SVG)
- `public/vercel.svg` (unused Next.js starter template SVG)
- `public/window.svg` (unused Next.js starter template SVG)

*(Already removed in earlier phase and confirmed absent on disk: `src/app/api/ednex/seed/route.ts`, `src/app/api/integrations/google-lead/route.ts`, `src/lib/ednex/*`, `src/components/layout/ednex-logo.tsx`.)*

## 2. Cleaned Strings
- Replaced 2 remaining `"Aarav"` sample names in `src/lib/workflows/workflows.test.ts` with `"Rohan"`.

## 3. Dependencies Removed
- **None removed in this pass** (no unverified removals made). Added `supabase` (`3.7.0`) as a `devDependency` for CLI migration management.

## 4. Documented Cleanup Backlog (Uncertain — Kept Intact Pending Review)
- `src/app/(dashboard)/pipelines/page.tsx`, `contacts/page.tsx`, `broadcasts/page.tsx`, `flows/**`: kept intact because live-mode routes (`/customers`, `/campaigns`) reuse them and `middleware.test.ts` asserts route coverage.
- `src/app/(dashboard)/agents/page.tsx`: moved out of main sidebar into Settings sub-navigation (kept functional for optional AI setup).
- `src/lib/elcolonia/brand.ts`: historical reference palette metadata retained only for documentation.
- `supabase/migrations/001`–`061`: zero tables dropped; review unused legacy tables (`pipelines`, `deals`, `ai_knowledge_*`) only after confirming production workflows do not need them.
- `src/middleware.ts`: Next.js 16 deprecation warning in favor of `proxy.ts` (scheduled as separate refactor).
- `src/app/icon.tsx`: Edge Runtime deprecation warning (scheduled as separate refactor).
