# Authentication, Google OAuth & Custom SMTP Setup

This guide covers external configuration for the El Colonia WACRM Supabase project **`WACRM El`** (`gmxmlwrksdqfikmiyvwl`).

> **Security notice:** Never paste Client Secrets, SMTP passwords, Service Role keys, or API tokens into chat or commit them to Git. Enter secrets only in the Supabase Dashboard or your gitignored `.env.local` / server environment.

---

## 1. Why the "email rate limit exceeded" error happens

Supabase's **built-in** email sender is intended only for light testing and enforces a strict limit (typically **2–3 emails per hour** across your project). That causes:

```
email rate limit exceeded
```

even when testing signup or password reset a few times in a row.

**Fix properly (without disabling email verification):**
1. The app now locks submit buttons while requests are pending and enforces a **60-second resend cooldown** on `/verify-email` and `/forgot-password`.
2. Configure **Custom SMTP** in Supabase (Resend or Brevo below) so verification and reset emails deliver reliably with high limits.
3. Enable **Google OAuth** so teammates can sign in and accept invitations with verified Google identities without waiting for emails.

---

## 2. Supabase Auth URL Configuration

Open **Supabase Dashboard → Authentication → URL Configuration** (`https://supabase.com/dashboard/project/gmxmlwrksdqfikmiyvwl/auth/url-configuration`):

- **Site URL**
  - Local testing: `http://localhost:3000`
  - Production (Hostinger or Vercel): `https://your-crm-domain.com` (no trailing slash)
- **Additional Redirect URLs** (add all that apply):
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/callback?**`
  - `https://el-colonia-commerce-crm.vercel.app/auth/callback`
  - `https://el-colonia-commerce-crm.vercel.app/auth/callback?**`
  - `https://your-crm-domain.com/auth/callback`
  - `https://your-crm-domain.com/auth/callback?**`

Make sure **Confirm email** stays **enabled** under **Authentication → Providers → Email**.

---

## 3. Google OAuth Configuration (Localhost + Vercel + Production)

The **Continue with Google** button is now enabled on `/login`, `/signup`, and `/join/[token]`. It uses Supabase Auth PKCE exchange through `/auth/callback` with `prompt=select_account` so invited teammates can switch accounts cleanly.

### Step A — Create OAuth 2.0 credentials in Google Cloud Console
1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create/select a project for El Colonia.
2. Open **APIs & Services → OAuth consent screen**:
   - Choose **External** (or Internal if every user is on Google Workspace).
   - App name: `El Colonia CRM`.
   - Support email & developer contact: your official El Colonia email.
   - Add scopes: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`.
   - While in **Testing** mode, add your test Google emails under **Test users**. Publish the app before rolling out to employees.
3. Open **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins**:
     - `http://localhost:3000`
     - `https://el-colonia-commerce-crm.vercel.app`
     - `https://your-crm-domain.com` (when deployed)
   - **Authorized redirect URIs**:
     - `https://gmxmlwrksdqfikmiyvwl.supabase.co/auth/v1/callback`
     *(This is Supabase's callback URL — Supabase then redirects safely to your app's `/auth/callback` route.)*
4. Copy the **Client ID** and **Client Secret**.

### Step B — Enable Google Provider in Supabase
1. Open **Supabase Dashboard → Authentication → Sign In / Providers → Google**.
2. Toggle **Enable Sign in with Google** ON.
3. Paste the **Client ID** and **Client Secret** directly into the dashboard (never into `.env.local` or Git).
4. Click **Save**.

---

## 4. Custom SMTP Setup (Resend or Brevo)

Open **Supabase Dashboard → Project Settings → Authentication → SMTP Settings** (or **Authentication → Notifications / Emails → SMTP Settings**) and enable **Enable Custom SMTP**.

### Option A — Resend (Recommended, Free Tier: 3,000 emails/mo, 100/day)
1. Create an account at [resend.com](https://resend.com/) and verify your domain (e.g., `elcolonia.in`) by adding the SPF/DKIM DNS records Resend shows.
2. Create an API key with sending permission.
3. Enter in Supabase Custom SMTP:
   - **Sender email:** `noreply@elcolonia.in` (must use your verified domain)
   - **Sender name:** `El Colonia CRM`
   - **Host:** `smtp.resend.com`
   - **Port:** `465` (SSL) or `587` (TLS)
   - **Username:** `resend`
   - **Password:** `<your Resend API key>`

### Option B — Brevo (Free Tier: 300 emails/day)
1. Create an account at [brevo.com](https://www.brevo.com/) and verify your sender/domain.
2. Go to **SMTP & API → SMTP** and generate an SMTP key.
3. Enter in Supabase Custom SMTP:
   - **Sender email:** `noreply@elcolonia.in`
   - **Sender name:** `El Colonia CRM`
   - **Host:** `smtp-relay.brevo.com`
   - **Port:** `587`
   - **Username:** `<your Brevo SMTP login email>`
   - **Password:** `<your Brevo SMTP key>`

After saving Custom SMTP, test **Authentication → Rate Limits** and keep confirmation/verification limits sensible (e.g., 30–60/hour rather than disabling email verification).

---

## 5. Applying Migration `062_invitation_email_guard.sql`

The new migration `supabase/migrations/062_invitation_email_guard.sql` is **non-breaking and idempotent**:
- Adds nullable `invited_email` to `account_invitations` (existing open links continue working).
- Updates `peek_invitation` to return `invited_email`.
- Updates `redeem_invitation` (preserving all 34 table guards from `061`) to require `auth.users.email_confirmed_at IS NOT NULL`, enforce case-insensitive `invited_email` matching when set, and double-check `role <> 'owner'`.

Before pushing to `"WACRM El"`, preview with:

```powershell
npx supabase db push --dry-run --remote
```

Then, only after approving the preview:

```powershell
npx supabase db push --yes --remote
```

Note: The app API routes degrade gracefully on databases migrated only through `061` (open invite links still work; email-locked invites return HTTP `503` until `062` is applied).

---

## 6. Verification Status Matrix

| Area | Status | Notes |
| --- | --- | --- |
| Email validation, trimming & typo suggestions | Implemented & unit-tested | Frontend + backend (`validateEmail`, `EmailField`) |
| Password visibility toggle & strength guidance | Implemented & unit-tested | `/login`, `/signup`, `/reset-password` |
| `/verify-email` resend flow + 60s cooldown | Implemented | Needs Custom SMTP in Supabase for production delivery |
| Unverified user blocking (`middleware`, `dashboard-shell`, `/auth/callback`, `redeem`) | Implemented & unit-tested | Blocks CRM access until `email_confirmed_at` is set |
| User-friendly error mapping (incl. exact rate-limit string) | Implemented & unit-tested | No email enumeration |
| Google OAuth UI + PKCE callback + `select_account` | Implemented | **Pending external setup:** Google Cloud Client ID/Secret in Supabase |
| Email-locked invitations + wrong-account switch UI | Implemented | **Pending DB push:** `062_invitation_email_guard.sql` (awaiting approval) |
| Live SMTP email delivery | Not verified yet | Requires Resend or Brevo credentials in Supabase |
| Automated browser E2E (Playwright / Chrome DevTools) | Unavailable in this environment | No `DevToolsActivePort` browser socket available |
