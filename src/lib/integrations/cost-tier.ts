import type { WorkflowNodeKind } from "@/lib/workflows/types";

export type CostTier = "free_internal" | "free_tier_limited" | "paid_metered";

export interface CostTierMeta {
  tier: CostTier;
  label: string;
  shortLabel: string;
  description: string;
}

export const COST_TIER_META: Record<CostTier, CostTierMeta> = {
  free_internal: {
    tier: "free_internal",
    label: "Free internal",
    shortLabel: "Free",
    description: "Runs on your own open-source engine (React Flow + BullMQ + Valkey + Postgres). No per-execution SaaS fee.",
  },
  free_tier_limited: {
    tier: "free_tier_limited",
    label: "Free tier (limits)",
    shortLabel: "Free tier",
    description: "External provider offers a free tier with rate, quota, or daily volume limits.",
  },
  paid_metered: {
    tier: "paid_metered",
    label: "Paid / metered",
    shortLabel: "Paid API",
    description: "Third-party service charges per message, token, shipment, or transaction fee.",
  },
};

export const WORKFLOW_NODE_COST_TIER: Record<WorkflowNodeKind, CostTier> = {
  trigger: "free_internal",
  delay: "free_internal",
  condition: "free_internal",
  update_customer: "free_internal",
  add_tag: "free_internal",
  create_ticket: "free_internal",
  notify_owner: "free_internal",
  generate_coupon: "free_internal",
  http_request: "free_internal",
  google_sheets_row: "free_tier_limited",
  send_email: "free_tier_limited",
  send_whatsapp: "paid_metered",
  request_feedback: "paid_metered",
  send_sms: "paid_metered",
  create_shipment: "paid_metered",
};

export const INTEGRATION_COST_TIER: Record<string, CostTier> = {
  // E-commerce
  elcolonia_commerce: "free_internal",
  woocommerce: "free_internal",
  shopify: "paid_metered",
  // Messaging
  whatsapp_cloud: "paid_metered",
  telegram: "free_tier_limited",
  twilio: "paid_metered",
  slack: "free_tier_limited",
  discord: "free_tier_limited",
  // Payments
  razorpay: "paid_metered",
  stripe: "paid_metered",
  paypal: "paid_metered",
  cashfree: "paid_metered",
  // Shipping
  shiprocket: "paid_metered",
  delhivery: "paid_metered",
  bluedart: "paid_metered",
  // Google Workspace
  google_sheets: "free_tier_limited",
  gmail: "free_tier_limited",
  google_drive: "free_tier_limited",
  google_calendar: "free_tier_limited",
  // Marketing & Analytics
  google_analytics: "free_tier_limited",
  google_search_console: "free_tier_limited",
  meta_capi: "free_tier_limited",
  mailchimp: "free_tier_limited",
  brevo: "free_tier_limited",
  // AI Services
  openai: "paid_metered",
  google_gemini: "free_tier_limited",
  anthropic: "paid_metered",
  groq: "free_tier_limited",
  // Automation & Developer Tools (no paid Zapier/Make/n8n Cloud dependency required!)
  n8n: "free_internal",
  zapier: "paid_metered",
  make: "paid_metered",
  custom_rest_api: "free_internal",
  webhooks: "free_internal",
};

export function getIntegrationCostTier(providerId: string): CostTier {
  return INTEGRATION_COST_TIER[providerId] ?? "free_tier_limited";
}
