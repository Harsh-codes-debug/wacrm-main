# Product Requirements Document (PRD) — El Colonia Commerce CRM

## 1. Product Vision

Provide **El Colonia** (`https://elcolonia.in/`, operated by *Elcolonia Shan Private Limited*, New Delhi) with a unified, WooCommerce-ready **WhatsApp CRM & E-commerce Automation Platform** to present alongside their proposed WordPress + WooCommerce storefront redesign.

## 2. Verified Brand Research (`https://elcolonia.in/`, checked 2026-12-19)

| Attribute | Verified Finding |
|---|---|
| Business Name | ELCOLONIA (*Elcolonia Shan Private Limited*) |
| Positioning | Exquisite Indian Jewellery & Non-Alcoholic Attars |
| Current Tech Stack | Static HTML/CSS storefront served behind Cloudflare (not yet WooCommerce) |
| Primary Accent Color | Burnished Antique Gold (`#a67c2e`, dark `#8c6325`, light `#dfbd76`) |
| Surface Colors | Warm Cream (`#fbf4e9`), Deep Espresso (`#18130e`), Charcoal (`#2a2218`), Warm Stone (`#6b6258`) |
| Typography | `Cormorant Garamond` (display serif) + `Jost` (body/UI sans) |
| Core Categories | Earrings, Rings, Necklace Sets, Bangle & Bracelet, Attar, Mangalsutra, Jewellery Sets |
| Occasion/Style Collections | Festive Jewellery, Wedding Jewellery, Gifts and Accessories, Statement Jewellery, Saree Accessories, New Arrivals, Best Sellers |
| Sample Verified Products & Prices | Blossom Signature Attar 10 ml (`₹999`, MRP `₹1,499`), Golden Aura Attar 10 ml (`₹1,199`, MRP `₹1,899`), Gold Tone Crystal Drop Earrings (`₹299`), Multicolor Floral Stone Jhumkas (`₹299`), Royal Heritage Jhumkas (`₹499`), Gold Tone Cocktail Necklace (`₹1,399`), Blue Green Stone Set (`₹2,299`), Silver Tone Pink & Mint Set (`₹2,299`), Bridal Jewellery Set (`₹2,999`), Black & Gold Beaded Mangalsutra (`₹299`), Green Stone Bracelet (`₹599`), Floral Enamel Necklace (`₹1,599`) |
| Active Website Coupons | `BUMPER10` (10% off up to ₹150, min ₹1,299) and `SUPER15` (15% off up to ₹300, min ₹2,149) |
| Listed Contact Details | Call/WhatsApp `+91 7042401872` · Email `proelcolonia@gmail.com` · Listed 24/7 support |
| Registered Address | House No. 69, 1st Floor, Block E-3, JJ Colony, Sultanpuri (Near Gurudwara), Nangloi, North West Delhi, Delhi 110041, India |
| Social Handles | Instagram `@elcoloniawith__life`, YouTube `@elcoloniawithlife`, Pinterest `elcolonia_withlife` |

## 3. Items Requiring Owner Confirmation (Never Fabricated)

1. Exact dispatch SLA, courier partner(s), shipping threshold, and COD fees/availability.
2. Return, exchange, replacement window, and refund processing timelines.
3. Official Privacy Policy and Terms of Service copy (required for Meta WABA verification & checkout).
4. GSTIN and invoice numbering format.
5. Domain/hosting migration plan from static Cloudflare site to WordPress + WooCommerce.
6. Final SVG/transparent PNG logo file (live site serves `assets/brand/logo.webp`).
7. Payment gateway choice for WooCommerce (Razorpay, Cashfree, PhonePe, COD).
8. Official Meta WhatsApp Business phone number and messaging budget.
9. Jewellery care instructions, plating warranty, and fragrance disclaimers.
10. Customer opt-in checkbox copy at checkout and marketing cadence.

## 4. Core Functional Modules

1. **Overview Dashboard** — revenue, orders, customers, WhatsApp conversations, abandoned carts, recovered revenue, campaign read rate, date filters (`7d`/`14d`/`30d`), interactive charts.
2. **WhatsApp Shared Inbox** — real-time threads, customer profile rail, unread badges, quick replies, attachments, assignment, internal notes, status filter, search.
3. **Customers** — profiles, purchase history, total spend, LTV, tags/segments, consent status, notes, duplicate phone detection, CSV import/export.
4. **Orders** — all 7 statuses (`pending_payment`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`), payment status, courier/tracking, order timeline, coupon totals.
5. **Products** — catalog table/grid, SKUs, categories, pricing vs MRP, stock indicators, WooCommerce mapping.
6. **Abandoned Carts** — value at risk, recovery rate, opt-out guard, 3-step reminder cadence, mark recovered.
7. **Campaigns** — opted-in audience targeting, template picker, media attachments, scheduling, delivery/read/reply/failed analytics, opt-out exclusion guard.
8. **Automations** — 19 configurable workflows across Acquisition, Orders, Recovery, and Retention with enable/disable, edit, and dry-run test.
9. **Message Templates** — Utility/Marketing template library, Meta status tracking, variable bubble preview.
10. **AI Assistant** — grounded verified-facts Q&A, product recommendations, Order ID + phone last-4 verification, refusal on unconfirmed policies, human handoff, optional BYOK provider.
11. **Analytics** — revenue trend, category breakdown, campaign funnel, CSV export.
12. **Integrations** — WooCommerce REST v3 + webhook config, sync logs, event logs, WhatsApp Business API, optional AI provider.
13. **Team Management** — `owner` / `admin` / `agent` / `viewer` RBAC roster & permission matrix.
14. **Settings** — business profile, appearance (light/dark + themes), quiet hours, opt-out keywords, notifications, data export, security & audit logs.

## 5. Non-Functional Requirements

- **Official Messaging Only:** Meta WhatsApp Cloud API; no unofficial WhatsApp Web scraping or automation.
- **Strict Isolation:** Demo Mode data never touches production Supabase tables or triggers outbound calls.
- **Honest Status Reporting:** Clearly distinguish completed, simulated, and pending live integrations.
- **Security:** AES-256-GCM credential encryption, HMAC-SHA256 webhooks, SSRF protection, RLS, and strict RBAC.
