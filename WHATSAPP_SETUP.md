# WhatsApp Business Platform Setup — El Colonia

This platform uses **exclusively the official Meta WhatsApp Business Cloud API**. Unofficial WhatsApp Web scrapers, QR-hijacking sessions, or ban-risking tools are intentionally excluded.

## 1. Prerequisites

1. A Meta Business Portfolio verified for **Elcolonia Shan Private Limited** (business docs, Privacy Policy URL, Terms URL).
2. A dedicated phone number (not currently registered on WhatsApp Personal/Business App, or migrated via Meta's official coexistence/migration flow).
3. A **Meta App** created at [developers.facebook.com](https://developers.facebook.com/) with the **WhatsApp** product enabled.
4. A System User **Permanent Access Token** with `whatsapp_business_messaging` and `whatsapp_business_management` permissions.

## 2. Environment Variables (Server Only)

```env
META_APP_SECRET=<App Settings -> Basic -> App Secret>
META_APP_ID=<Optional: required for IMAGE-header templates>
ENCRYPTION_KEY=<64-hex-char AES-256-GCM key>
WHATSAPP_TEMPLATES_DRY_RUN=false   # Set true only in dev/CI
```

## 3. Connect in CRM UI (Live Mode)

1. Navigate to **Settings → WhatsApp Business API** (Admin/Owner role).
2. Enter your **Phone Number ID**, **WABA ID**, **Permanent Access Token**, and a **Verify Token**.
3. Configure the Meta App webhook URL:
   - Callback URL: `https://<your-crm-domain>/api/whatsapp/webhook`
   - Verify Token: exact match to the token saved above
   - Subscribed fields: `messages`, `message_template_status_update`
4. Verify HMAC-SHA256 signing is active (enforced automatically via `META_APP_SECRET`).

## 4. Template Approval & Pricing Notes

- **User-initiated service replies** within 24 hours of a customer's message are free under Meta's service messaging window (subject to Meta's current regional policies — verify latest India pricing before launch).
- **Business-initiated templates** (Marketing & Utility outside the 24h window) require Meta approval and incur per-message/conversation charges billed directly by Meta.
- Always obtain explicit WhatsApp opt-in at checkout before triggering marketing campaigns or abandoned cart reminders.
