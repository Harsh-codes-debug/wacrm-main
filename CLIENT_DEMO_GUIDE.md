# Client Demo Guide — Presenting El Colonia Commerce CRM

This guide walks through a crisp 10-minute presentation for the **El Colonia** business owner using the **isolated Demo Mode**.

## Before the Meeting

1. Ensure `.env.local` contains `NEXT_PUBLIC_DEMO_MODE=true`.
2. Run `npm run dev` and open **[http://localhost:3000/login](http://localhost:3000/login)**.
3. Verify no live WhatsApp or WooCommerce accounts are connected.

## Suggested 10-Minute Walkthrough

1. **Branded Sign-In (`/login`)**
   - Show the **ELCOLONIA — Commerce CRM** identity crafted in El Colonia's exact antique gold (`#a67c2e`), warm ivory, and espresso palette with *Cormorant Garamond* & *Jost*.
   - Click **Explore Demo Mode** — highlight the clear top **DEMO MODE** banner proving all data is fictional and zero outbound messages are sent.
2. **Overview Dashboard (`/dashboard`)**
   - Toggle `7 days` / `14 days` / `30 days`.
   - Point out Revenue, Orders, Customers, Abandoned Carts, Recovered Revenue, and Campaign Read Rate — all labelled **Demo Data**.
3. **Products (`/products`)**
   - Show El Colonia's real categories (`Earrings`, `Necklace Sets`, `Jewellery Sets`, `Attar`, `Mangalsutra`, `Bangle & Bracelet`) with verified storefront pricing (`₹299`–`₹2,999`). Switch between Table and Grid views.
4. **Orders (`/orders`)**
   - Filter across all 7 statuses (`Pending payment` → `Delivered` → `Refunded`).
   - Open `EC-2026-1047` to demonstrate courier tracking, coupon discounts (`SUPER15` / `BUMPER10`), and full status timeline.
5. **Abandoned Carts (`/abandoned-carts`)**
   - Show the `1h → 24h → 72h` recovery cadence.
   - Demonstrate **Blocked** state on `Divya Reddy (Demo)` (opted out!) vs **Remind** simulation on `Simran Kaur (Demo)`.
6. **WhatsApp Inbox (`/inbox`)**
   - Show customer LTV & order history right beside the chat thread, quick replies, internal team note mode, and simulated reply tag.
7. **Automations (`/automations`)**
   - Walk through the 4 pillars (19 workflows), toggle a switch, and click **Test** to run a live dry-run simulation.
8. **AI Assistant (`/agents`)**
   - Click sample prompts: `"Are your attars non-alcoholic?"` (answers verified fact), `"What is your return policy?"` (refuses to invent unconfirmed policy and recommends human handoff!), and `"Check status for EC-2026-1047 phone 0101"` (verifies phone last 4 digits!).
9. **Integrations (`/integrations`)**
   - Show readiness for the proposed **WordPress + WooCommerce** website redesign (encrypted keys, HMAC webhook verification, duplicate delivery protection, sync logs).
10. **Dark Mode & Settings (`/settings`)**
    - Toggle Light/Dark mode in the top bar and show Business Profile, Quiet Hours, Opt-Out Keywords, Export, and Security Audit Log.
    - Review the **Owner Confirmation Checklist** (shipping/return policies, GST, official SVG logo, payment gateway, Meta WABA number).
