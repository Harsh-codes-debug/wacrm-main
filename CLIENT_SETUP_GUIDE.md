# Client Setup Guide — El Colonia CRM

A simple checklist for the El Colonia owner to launch live operations step by step.

## Step 1 — Create Your Owner Account
1. Open your live CRM URL (e.g. `https://crm.elcolonia.in/signup`).
2. Register using your official company email and verify via the email link.
3. Log in — the **Owner Setup Checklist** appears automatically on the Overview page (regular employees will not see technical setup prompts).

## Step 2 — Configure Business Profile
Go to **Settings → Business profile** and confirm your legal entity (`Elcolonia Shan Private Limited`), support email, phone/WhatsApp number, support hours, and shipping address.

## Step 3 — Invite Employees
Go to **Team → Invite member**, choose a role (`admin`, `agent`, or `viewer`), copy the one-time `/join/<token>` link, and share it with your teammate. Teammates should sign up with their own email address and click **Accept**.

## Step 4 — Connect Your Storefront *(Skip if not ready)*
Go to **Integrations → Prioritized**:
- **El Colonia Custom Commerce API** or **WooCommerce** (once the redesigned WordPress + WooCommerce site is ready).
- Click **Configure**, save API keys, and click **Test connection**. Status stays **Not configured** until verified.

## Step 5 — Connect WhatsApp Business Cloud API
- Register your official Meta Business Account and obtain Phone Number ID, WABA ID, and System User Token.
- Save encrypted credentials under **Integrations → WhatsApp Business Cloud API** and point Meta's webhook callback to `/api/whatsapp/webhook`.
- Note: Meta charges per marketing/utility conversation; always respect customer opt-in consent.

## Step 6 — Optional Payments, Shipping & Google Workspace
Configure **Razorpay**, **Shiprocket**, **Google Sheets**, and **Gmail** only as needed — each integration shows its cost tier (**Free internal**, **Free tier**, or **Paid API**) honestly.

## Step 7 — Activate Automations
Open **Automations**, start from the **13 ready-to-use templates**, run **Test** in the visual builder first, and activate workflows only after required integrations show **Connected and verified**.
