# Deployment Guide — El Colonia Commerce CRM

> **Important:** Do **not** deploy to production or point DNS/webhooks at live `elcolonia.in` without explicit authorization from the business owner.

## 1. Pre-Deployment Checklist

- [ ] Provision a **new, dedicated Supabase project** for El Colonia (do not reuse any old project).
- [ ] Apply migrations `001` through `060_elcolonia_ecommerce.sql` in sequential order.
- [ ] Generate a fresh 64-character `ENCRYPTION_KEY`:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- [ ] Set **`NEXT_PUBLIC_DEMO_MODE=false`** for production live environments.
- [ ] Configure `NEXT_PUBLIC_SITE_URL=https://crm.elcolonia.in` and `ALLOWED_INVITE_HOSTS=crm.elcolonia.in`.
- [ ] Set `META_APP_SECRET` and `WHATSAPP_TEMPLATES_DRY_RUN=false` once Meta approves the app.
- [ ] Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` cleanly.

## 2. Option A — Docker / Self-Hosted VPS

```bash
docker compose up -d --build
```

The provided `Dockerfile` uses Next.js `output: "standalone"` and runs behind HTTPS reverse proxy (Caddy / Nginx / Cloudflare Tunnel). Ensure `.env.local` is never committed to Git.

## 3. Option B — Managed Node.js (Hostinger / Railway / Vercel)

1. Connect your private Git repository (Node.js `>=22.12.0`).
2. Add all required environment variables in the host's secret manager (see `.env.local.example`).
3. Build command: `npm run build` · Start command: `npm run start`.
4. Confirm HTTPS is active (mandatory for Meta & WooCommerce webhooks).

## 4. Post-Deployment Verification

1. Visit `/login` — confirm **Demo Mode** button is hidden when `NEXT_PUBLIC_DEMO_MODE=false`.
2. Sign in as Owner, invite team members, verify role restrictions (`viewer` cannot edit settings).
3. Test Meta webhook verification challenge and WooCommerce `/api/woocommerce/test`.
4. Confirm daily database backups are enabled and `ENCRYPTION_KEY` is vaulted securely.
