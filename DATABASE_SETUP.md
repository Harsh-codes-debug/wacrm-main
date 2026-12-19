# Database Setup Guide — El Colonia CRM (`WACRM El`)

**Fresh Supabase Project:** `gmxmlwrksdqfikmiyvwl`  
**URL:** `https://gmxmlwrksdqfikmiyvwl.supabase.co`  
**Publishable Key (non-secret):** `sb_publishable_UAjNl4tg7HNuUYpvRKfJuA_ZhIzjfW8`  
**Do NOT connect to or reuse the old paused Ednex project (`encqwsnylkuspxffhfkg`).**

## 1. Environment Variables (add secrets directly in `.env.local`)
Copy `.env.local.example` → `.env.local` and fill in secrets yourself (never paste secrets in chat or commit `.env.local`):
- Secret / `service_role` key: https://supabase.com/dashboard/project/gmxmlwrksdqfikmiyvwl/settings/api-keys
- Database password: https://supabase.com/dashboard/project/gmxmlwrksdqfikmiyvwl/database/settings
- Generate `ENCRYPTION_KEY`: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

## 2. Link & Push Migrations (Run in your terminal after reviewing)
```bash
npx supabase login
npx supabase link --project-ref gmxmlwrksdqfikmiyvwl

# Always preview first — wait for confirmation before applying!
npx supabase db push --dry-run --remote
npx supabase db push --yes --remote
```

## 3. Migration Audit Summary
- **Total files:** 59 (`001_initial_schema.sql` through `061_advanced_automations_integrations.sql`).
- **Numbering gaps:** `050` and `056` (no files; intentional upstream numbering — safe to ignore).
- **Tables created:** 48 (including 7 `ec_*` commerce tables in `060` + 4 `ec_workflow*` / `ec_rate_limit_buckets` tables in `061`).
- **RLS status:** Enabled on **48 / 48** tables.
- **Destructive DDL check:** Zero `DROP TABLE` or `TRUNCATE` statements.
- **Roles:** `owner`, `admin`, `agent`, `viewer` (enforced via `is_account_member(account_id, min_role)` and `redeem_invitation`).
- **Unused / optional tables:** Do NOT delete any table before confirming dependencies. Candidate review list (backlog only): `pipelines`, `deals`, `ai_knowledge_*` (if unused by El Colonia).

## 4. Connection Strings (Reference)
- **Session pooler (IPv4):** `postgresql://postgres.gmxmlwrksdqfikmiyvwl:[YOUR-DATABASE-PASSWORD]@aws-0-eu-west-3.pooler.supabase.com:5432/postgres`
- **Transaction pooler (serverless):** `postgresql://postgres.gmxmlwrksdqfikmiyvwl:[YOUR-DATABASE-PASSWORD]@aws-0-eu-west-3.pooler.supabase.com:6543/postgres`
- **Direct (IPv6 only unless IPv4 add-on enabled):** `postgresql://postgres:[YOUR-DATABASE-PASSWORD]@db.gmxmlwrksdqfikmiyvwl.supabase.co:5432/postgres`

## 5. Auth Redirect URLs (Configure in Supabase Dashboard)
Under **Authentication → URL Configuration**, add:
- `http://localhost:3000/auth/callback`
- `https://<your-production-domain>/auth/callback`

## 6. Local-First Development (When Docker Desktop is Running)
```bash
npx supabase start
npx supabase status
```
Stop anytime with `npx supabase stop`.
