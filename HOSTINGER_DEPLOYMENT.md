# Hostinger VPS Deployment Guide — El Colonia CRM

## 1. Hosting Requirements
Because the production CRM uses:
- **Next.js 16 standalone Node.js server** (persistent server recommended over serverless cold starts),
- **Valkey 8** (BSD-3-Clause) for BullMQ background workflow jobs, delays, and cron scheduling, and
- **BullMQ Worker** (`workers/workflow-worker.ts`) for asynchronous retries and SSRF-safe webhooks,

**Hostinger VPS (Ubuntu 22.04/24.04 + Docker + Compose)** is recommended over shared static/PHP hosting. *(If running without a VPS or Valkey, omit `VALKEY_URL` and workflows degrade cleanly to PostgreSQL `ec_workflow_jobs` via `/api/workflows/cron`.)*

## 2. Deployment Steps (Do NOT run against live client domain until approved)
1. Provision a Hostinger VPS (minimum 2 vCPU / 4 GB RAM recommended for app + Valkey + worker).
2. Install Docker & Compose plugin, configure UFW firewall (`22`, `80`, `443` only — keep `3000` and `6379` bound internally to `127.0.0.1`).
3. Clone this repository and create `.env.local` using `.env.local.example` (`NEXT_PUBLIC_DEMO_MODE=false`, strong `VALKEY_PASSWORD`, `ENCRYPTION_KEY`, `CRON_SECRET`, Supabase keys).
4. Start the stack using [docker-compose.hostinger.yml](docker-compose.hostinger.yml):
   ```bash
   docker compose -f docker-compose.hostinger.yml up -d --build
   ```
5. Check container health:
   ```bash
   docker compose -f docker-compose.hostinger.yml ps
   curl http://127.0.0.1:3000/api/automation/runtime-status
   ```
   Verify `queueBackend` reports `"bullmq+valkey"`.

## 3. HTTPS & Subdomain Configuration (Caddy Reverse Proxy Example)
Point DNS `A` record for `crm.elcolonia.in` (or your chosen subdomain) to the VPS IP, then:
```caddyfile
crm.elcolonia.in {
  reverse_proxy 127.0.0.1:3000
}
```
Update `NEXT_PUBLIC_SITE_URL=https://crm.elcolonia.in` and add `https://crm.elcolonia.in/auth/callback` in Supabase Auth Redirect URLs.

## 4. Logging, Backups & Rollback
- **Logs:** `docker compose -f docker-compose.hostinger.yml logs -f app workflow-worker valkey`
- **Database backups:** Enable daily automated backups in Supabase Dashboard + periodic `pg_dump` off-site archive.
- **Valkey persistence:** AOF enabled (`valkey-data` Docker volume).
- **Rollback:** Check out previous Git tag (e.g. `git checkout backup/pre-prod-readiness-2026-12-19`) and re-run `docker compose -f docker-compose.hostinger.yml up -d --build`.
