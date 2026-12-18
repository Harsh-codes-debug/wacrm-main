# Automation Module — Open-Source Licenses & Cost Boundaries

This automation engine is built to be **commercially reusable** across future CRM clients with **zero dependency on paid automation SaaS tools** (no Zapier, Make, or n8n Cloud required).

## Verified Software Licenses

All core libraries were verified via `npm view <pkg> license version` or the upstream GitHub repository before use:

| Component | Package / Image | Version | SPDX License | Commercial SaaS Use? |
| --- | --- | --- | --- | --- |
| Visual workflow builder | `@xyflow/react` | 13.1.0 (latest verified) / installed ^12.12.0 | **MIT** | Yes |
| Auto-layout graph engine | `@dagrejs/dagre` | 3.1.5 (latest verified) / installed ^3.1.1 | **MIT** | Yes |
| Background job queue | `bullmq` | 6.7.16 | **MIT** | Yes |
| Valkey/Redis client | `ioredis` | 6.2.0 | **MIT** | Yes |
| Worker TypeScript runner | `tsx` | 4.23.16 | **MIT** | Yes |
| Queue broker server | `valkey/valkey:8-alpine` | Valkey 8 (Linux Foundation) | **BSD-3-Clause** | Yes (no SSPL/RSAL restrictions) |
| Database persistence | PostgreSQL / Supabase | existing repo | PostgreSQL License / Apache-2.0 | Yes |

## Free Internal Automations vs. Third-Party Metered Services

### 1. Free Internal Automations (Self-Hosted, No Per-Execution Fee)
These execute entirely inside your own infrastructure (`React Flow` + `BullMQ` + `Valkey` + `PostgreSQL` + `SSRF-safe webhooks`):
- All 15 triggers (orders, payments, cart abandoned, stock, scheduled cron, incoming webhook, manual)
- If/else branching & conditions
- Wait / delay scheduling
- Tagging customers & updating CRM records
- Creating support tickets & internal owner alerts
- Generating discount coupons
- Outbound HTTPS API / webhook calls (SSRF-protected)
- WooCommerce / self-hosted n8n / custom storefront webhooks
- Execution logs, duplicate event protection (idempotency keys), retries with exponential backoff

### 2. Free-Tier External Services (Usage Limits Apply)
- Google Sheets, Gmail, Google Drive, Google Calendar (Google Cloud API quotas)
- Telegram Bot API, Slack / Discord incoming webhooks
- Google Analytics 4, Google Search Console, Meta Conversions API
- Brevo free tier, Mailchimp free tier, Google Gemini / Groq free tiers

### 3. Paid / Metered Third-Party Services
These require client-owned accounts and charge directly per usage or transaction:
- **WhatsApp Business Cloud API** (Meta charges per marketing/utility conversation; service window rules apply)
- **Twilio SMS** (per-segment carrier fees)
- **OpenAI / Anthropic Claude** (per-token API billing)
- **Razorpay / Stripe / PayPal / Cashfree** (payment gateway transaction fees)
- **Shiprocket / Delhivery / Blue Dart** (courier shipping charges)
- **Zapier / Make** (optional only — NOT required!)

## Multi-Tenant Reuse for Commercial CRM Clients

Set these environment variables per client deployment (see `src/lib/workflows/tenant-config.ts`):

```env
AUTOMATION_TENANT_ID=client-slug
NEXT_PUBLIC_BRAND_NAME="Client CRM"
AUTOMATION_QUEUE_PREFIX=client-crm-automation
VALKEY_URL=redis://:password@host:6379/0
AUTOMATION_DEFAULT_TIMEZONE=Asia/Kolkata
WORKER_CONCURRENCY=5
```

Start the self-hosted worker stack:

```bash
docker compose -f docker-compose.automation.yml up -d
```

When `VALKEY_URL` is omitted (for example on serverless demo deployments), workflows degrade cleanly to the PostgreSQL `ec_workflow_jobs` table processed by `GET /api/workflows/cron`.
