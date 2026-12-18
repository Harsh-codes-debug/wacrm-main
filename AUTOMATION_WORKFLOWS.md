# Automation Workflows — El Colonia Commerce CRM

All 19 pre-configured e-commerce WhatsApp workflows are organized into four operational pillars. Every marketing/promotional workflow enforces **verified customer opt-in** and respects **quiet hours (21:00–09:00 IST)** and **STOP/UNSUBSCRIBE opt-out keywords**.

> In **Demo Mode**, enabling, editing, and testing workflows run strictly in local dry-run simulation — zero real WhatsApp messages are dispatched.

## 1. Customer Acquisition

| Workflow | Trigger | Delay | Template | Opt-in Required |
|---|---|---|---|---|
| Welcome Message | First inbound WhatsApp message | Instant | `elc_welcome_greeting` | No (user-initiated) |
| Website Enquiry Follow-up | Inbound enquiry keyword | 5 mins | `elc_welcome_greeting` | No (24h window) |
| Product Enquiry Assistant | Product question detected | Instant | `elc_welcome_greeting` | No (24h window) |
| New Customer Onboarding | WooCommerce `customer.created` | 10 mins | `elc_welcome_greeting` | Yes |

## 2. Order Automation (Transactional Utility)

| Workflow | Trigger | Delay | Template | Opt-in Required |
|---|---|---|---|---|
| Order Confirmation | WooCommerce `order.created` | Instant | `elc_order_confirmed` | Transactional |
| Payment Confirmation | WooCommerce `payment_complete` | Instant | `elc_payment_confirmed` | Transactional |
| Shipping Notification | Order status → `shipped` | Instant | `elc_order_shipped_tracking` | Transactional |
| Tracking Information Delivery | Tracking number attached | Instant | `elc_order_shipped_tracking` | Transactional |
| Delivery Confirmation | Order status → `delivered` | 15 mins | `elc_order_delivered` | Transactional |
| Cancellation & Refund Updates | Order status → `cancelled` / `refunded` | Instant | `elc_order_cancelled_refund` | Transactional |

## 3. Sales Recovery

| Workflow | Trigger | Delay | Template | Opt-in Required |
|---|---|---|---|---|
| Abandoned Cart Reminders | Checkout abandoned | 1h → 24h → 72h | `elc_abandoned_cart_reminder` | **Yes** |
| Pending Payment & COD Reminders | Order status → `pending_payment` | 2 hours | `elc_pending_payment_nudge` | Transactional |
| Product Recommendations | Cart viewed / high-intent reply | 30 mins | `elc_abandoned_cart_reminder` | **Yes** |
| Back-in-Stock Notifications | WooCommerce inventory `> 0` | Instant | `elc_back_in_stock_alert` | **Yes** |

## 4. Customer Retention

| Workflow | Trigger | Delay | Template | Opt-in Required |
|---|---|---|---|---|
| Post-Purchase Follow-up | Order delivered + 3 days | 3 days | `elc_order_delivered` | Service check-in |
| Review Requests | Order delivered + 5 days | 5 days | `elc_post_purchase_review` | **Yes** |
| Repeat Purchase Reminders | Attar delivered + 45 days | 45 days | `elc_festive_exclusive_offer` | **Yes** |
| Exclusive Offers | Manual / scheduled campaign | Scheduled | `elc_festive_exclusive_offer` | **Yes** |
| Inactive Customer Re-engagement | Last purchase `> 60 days` | 60 days | `elc_festive_exclusive_offer` | **Yes** |

## Compliance Guardrails

- **Opt-Out Enforcement:** Replies matching `STOP`, `UNSUBSCRIBE`, `OPT OUT`, or `REMOVE` mark the customer `opted_out` and block marketing campaigns and abandoned cart reminders.
- **Template Rules:** Any business-initiated message outside Meta's 24-hour customer service window requires a **Meta-approved template**.
- **Frequency Cap:** Default cap of 1 marketing message per customer per 24 hours.
