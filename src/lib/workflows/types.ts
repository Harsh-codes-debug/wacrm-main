export type WorkflowStatus = "draft" | "active" | "paused" | "disabled";

export type WorkflowTriggerType =
  | "customer_registered"
  | "order_placed"
  | "payment_succeeded"
  | "payment_failed"
  | "order_packed"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled"
  | "cart_abandoned"
  | "product_back_in_stock"
  | "inventory_low"
  | "whatsapp_message"
  | "scheduled"
  | "incoming_webhook"
  | "manual";

export type WorkflowNodeKind =
  | "trigger"
  | "send_whatsapp"
  | "send_email"
  | "send_sms"
  | "update_customer"
  | "add_tag"
  | "create_ticket"
  | "notify_owner"
  | "google_sheets_row"
  | "create_shipment"
  | "http_request"
  | "generate_coupon"
  | "request_feedback"
  | "delay"
  | "condition";

export type WorkflowNodeCategory =
  | "Trigger"
  | "Messaging"
  | "CRM"
  | "Commerce"
  | "Integrations"
  | "Logic";

export interface WorkflowRetryPolicy {
  maxRetries: number;
  backoffSeconds: number;
}

export interface WorkflowNodeData extends Record<string, unknown> {
  label: string;
  kind: WorkflowNodeKind;
  description?: string;
  triggerType?: WorkflowTriggerType;
  config: Record<string, unknown>;
}

export interface WorkflowNode {
  id: string;
  type: "workflowNode";
  position: { x: number; y: number };
  data: WorkflowNodeData;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  label?: string;
}

export interface WorkflowGraph {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface EcWorkflow {
  id: string;
  name: string;
  description: string;
  category: "acquisition" | "orders" | "recovery" | "retention" | "operations";
  status: WorkflowStatus;
  triggerType: WorkflowTriggerType;
  triggerConfig: Record<string, unknown>;
  requiresOptIn: boolean;
  scheduleCron: string | null;
  retryPolicy: WorkflowRetryPolicy;
  graph: WorkflowGraph;
  executionCount: number;
  successCount: number;
  failedCount: number;
  lastRunAt: string | null;
  updatedAt: string;
  createdAt: string;
}

export type WorkflowStepStatus =
  | "success"
  | "simulated"
  | "failed"
  | "skipped_consent"
  | "skipped_branch"
  | "scheduled_delay"
  | "retrying";

export interface WorkflowStepLog {
  nodeId: string;
  nodeLabel: string;
  nodeKind: WorkflowNodeKind;
  status: WorkflowStepStatus;
  message: string;
  attempts: number;
  durationMs: number;
  output?: Record<string, unknown>;
}

export type WorkflowRunStatus =
  | "success"
  | "simulated"
  | "failed"
  | "partial"
  | "skipped_consent";

export interface EcWorkflowRun {
  id: string;
  workflowId: string;
  workflowName: string;
  triggerType: WorkflowTriggerType;
  mode: "demo" | "live";
  status: WorkflowRunStatus;
  idempotencyKey: string;
  attemptCount: number;
  triggerPayload: Record<string, unknown>;
  stepLogs: WorkflowStepLog[];
  errorMessage: string | null;
  durationMs: number;
  startedAt: string;
  finishedAt: string;
  triggeredBy: string;
}

export interface TriggerMeta {
  type: WorkflowTriggerType;
  label: string;
  group: "Customers" | "Orders & Payments" | "Catalog" | "Messaging" | "System";
  description: string;
  marketingConsentSensitive: boolean;
  samplePayload: Record<string, unknown>;
}

export const WORKFLOW_TRIGGERS: TriggerMeta[] = [
  {
    type: "customer_registered",
    label: "New customer registered",
    group: "Customers",
    description: "Fires when a customer signs up on the store or is added to CRM.",
    marketingConsentSensitive: true,
    samplePayload: {
      customer: { name: "Meera Nair", phone: "+91 98111 20011", email: "meera@example.com", consent: "opted_in", city: "Kochi" },
    },
  },
  {
    type: "order_placed",
    label: "New order placed",
    group: "Orders & Payments",
    description: "Fires when a new order is received from storefront or CRM.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Ananya Sharma", phone: "+91 98100 10101", email: "ananya@example.com", consent: "opted_in" },
      order: { number: "EC-2026-1091", total: 2499, status: "confirmed", items: "Kundan Bridal Necklace Set" },
    },
  },
  {
    type: "payment_succeeded",
    label: "Payment successful",
    group: "Orders & Payments",
    description: "Fires after UPI, Card, or NetBanking payment confirmation.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Rohan Verma", phone: "+91 98100 20202", consent: "opted_in" },
      order: { number: "EC-2026-1092", total: 1899, paymentStatus: "paid" },
    },
  },
  {
    type: "payment_failed",
    label: "Payment failed",
    group: "Orders & Payments",
    description: "Fires when a checkout payment attempt fails or expires.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Kavya Menon", phone: "+91 98100 30303", consent: "opted_in" },
      order: { number: "EC-2026-1093", total: 1599, paymentStatus: "failed" },
    },
  },
  {
    type: "order_packed",
    label: "Order packed",
    group: "Orders & Payments",
    description: "Fires when fulfilment marks an order packed and ready for pickup.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Priya Gupta", phone: "+91 98100 40404", consent: "opted_in" },
      order: { number: "EC-2026-1094", total: 1299, status: "processing" },
    },
  },
  {
    type: "order_shipped",
    label: "Order shipped",
    group: "Orders & Payments",
    description: "Fires when courier tracking details are attached to an order.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Sneha Patel", phone: "+91 98100 50505", consent: "opted_in" },
      order: { number: "EC-2026-1095", total: 2149, status: "shipped", tracking: "DLV98451230" },
    },
  },
  {
    type: "order_delivered",
    label: "Order delivered",
    group: "Orders & Payments",
    description: "Fires when courier confirms successful customer delivery.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Neha Kapoor", phone: "+91 98100 60606", consent: "opted_in" },
      order: { number: "EC-2026-1096", total: 3199, status: "delivered" },
    },
  },
  {
    type: "order_cancelled",
    label: "Order cancelled",
    group: "Orders & Payments",
    description: "Fires when an order is cancelled by customer or store staff.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Divya Iyer", phone: "+91 98100 70707", consent: "opted_in" },
      order: { number: "EC-2026-1097", total: 999, status: "cancelled" },
    },
  },
  {
    type: "cart_abandoned",
    label: "Cart abandoned",
    group: "Orders & Payments",
    description: "Fires when a checkout cart remains incomplete past the grace window.",
    marketingConsentSensitive: true,
    samplePayload: {
      customer: { name: "Riya Joshi", phone: "+91 98100 80808", consent: "opted_in" },
      cart: { total: 1749, coupon: "BUMPER10", items: "Oud Royal Attar 10ml" },
    },
  },
  {
    type: "product_back_in_stock",
    label: "Product back in stock",
    group: "Catalog",
    description: "Fires when an out-of-stock SKU is replenished above zero.",
    marketingConsentSensitive: true,
    samplePayload: {
      product: { name: "Temple Gold Jhumka", sku: "EC-EAR-09", stock: 24 },
      customer: { name: "Ananya Sharma", phone: "+91 98100 10101", consent: "opted_in" },
    },
  },
  {
    type: "inventory_low",
    label: "Inventory running low",
    group: "Catalog",
    description: "Fires when product stock drops below the low-stock threshold.",
    marketingConsentSensitive: false,
    samplePayload: {
      product: { name: "Emerald Choker Set", sku: "EC-NCK-04", stock: 3 },
    },
  },
  {
    type: "whatsapp_message",
    label: "New WhatsApp message",
    group: "Messaging",
    description: "Fires when an inbound message arrives in the WhatsApp Business Inbox.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Aarti Rao", phone: "+91 98100 90909", consent: "opted_in" },
      message: { text: "Need help with my order size" },
    },
  },
  {
    type: "scheduled",
    label: "Scheduled date and time",
    group: "System",
    description: "Runs on a recurring schedule (daily/weekly cron) or specific timestamp.",
    marketingConsentSensitive: false,
    samplePayload: {
      schedule: { runAt: "2026-12-19T09:00:00Z", label: "Daily 9:00 AM IST" },
    },
  },
  {
    type: "incoming_webhook",
    label: "Incoming webhook",
    group: "System",
    description: "Starts when an authenticated POST request hits the workflow webhook URL.",
    marketingConsentSensitive: false,
    samplePayload: {
      trigger: { source: "woocommerce", event: "custom.event", reference: "EVT-402" },
      customer: { name: "Aditi Singh", phone: "+91 98100 12121", consent: "opted_in" },
    },
  },
  {
    type: "manual",
    label: "Manual trigger",
    group: "System",
    description: "Runs on demand when an operator clicks Run now.",
    marketingConsentSensitive: false,
    samplePayload: {
      customer: { name: "Demo Customer", phone: "+91 98100 00001", consent: "opted_in" },
      order: { number: "EC-2026-1099", total: 1499, status: "confirmed" },
    },
  },
];

export const TRIGGER_META_MAP: Record<WorkflowTriggerType, TriggerMeta> =
  Object.fromEntries(WORKFLOW_TRIGGERS.map((t) => [t.type, t])) as Record<
    WorkflowTriggerType,
    TriggerMeta
  >;

export interface NodePaletteItem {
  kind: Exclude<WorkflowNodeKind, "trigger">;
  label: string;
  category: Exclude<WorkflowNodeCategory, "Trigger">;
  description: string;
  requiredIntegration?: string;
  defaultConfig: Record<string, unknown>;
}

export const WORKFLOW_NODE_PALETTE: NodePaletteItem[] = [
  {
    kind: "send_whatsapp",
    label: "Send WhatsApp",
    category: "Messaging",
    description: "Send an approved template or session message.",
    requiredIntegration: "whatsapp_cloud",
    defaultConfig: {
      templateName: "elc_order_confirmed",
      message: "Hi {{customer.name}}, thank you for shopping with El Colonia.",
      requiresOptIn: true,
    },
  },
  {
    kind: "send_email",
    label: "Send email",
    category: "Messaging",
    description: "Send a transactional or follow-up email.",
    requiredIntegration: "gmail",
    defaultConfig: {
      to: "{{customer.email}}",
      subject: "Update from El Colonia",
      body: "Hi {{customer.name}}, here is an update on order {{order.number}}.",
    },
  },
  {
    kind: "send_sms",
    label: "Send SMS",
    category: "Messaging",
    description: "Deliver a fallback SMS notification via Twilio.",
    requiredIntegration: "twilio",
    defaultConfig: {
      to: "{{customer.phone}}",
      body: "El Colonia update for order {{order.number}}.",
    },
  },
  {
    kind: "update_customer",
    label: "Update customer",
    category: "CRM",
    description: "Update a field on the CRM customer profile.",
    defaultConfig: { field: "segment", value: "VIP" },
  },
  {
    kind: "add_tag",
    label: "Add customer tag",
    category: "CRM",
    description: "Attach a tag for segmentation and campaigns.",
    defaultConfig: { tag: "Follow-up" },
  },
  {
    kind: "create_ticket",
    label: "Create support ticket",
    category: "CRM",
    description: "Open a support escalation assigned to staff.",
    defaultConfig: { subject: "Customer assistance needed", priority: "high" },
  },
  {
    kind: "notify_owner",
    label: "Notify store owner",
    category: "CRM",
    description: "Send an internal alert via dashboard, Slack, or email.",
    defaultConfig: {
      channel: "dashboard",
      message: "Alert: {{order.number}} {{product.name}}",
    },
  },
  {
    kind: "create_shipment",
    label: "Create shipping request",
    category: "Commerce",
    description: "Request pickup with Shiprocket, Delhivery, or Blue Dart.",
    requiredIntegration: "shiprocket",
    defaultConfig: { courier: "Shiprocket", service: "Standard" },
  },
  {
    kind: "generate_coupon",
    label: "Generate coupon",
    category: "Commerce",
    description: "Create a single-use discount code for recovery or rewards.",
    defaultConfig: {
      prefix: "ELC",
      discountType: "percent",
      value: 10,
      minOrderInr: 1299,
    },
  },
  {
    kind: "request_feedback",
    label: "Request feedback",
    category: "Commerce",
    description: "Ask delivered customers for a product review.",
    requiredIntegration: "whatsapp_cloud",
    defaultConfig: { channel: "whatsapp", templateName: "elc_review_request" },
  },
  {
    kind: "google_sheets_row",
    label: "Add Google Sheets row",
    category: "Integrations",
    description: "Append order or event data to a spreadsheet.",
    requiredIntegration: "google_sheets",
    defaultConfig: {
      sheetName: "Orders Log",
      values: "{{order.number}}, {{customer.name}}, {{order.total}}",
    },
  },
  {
    kind: "http_request",
    label: "Send API / webhook",
    category: "Integrations",
    description: "Call an external HTTPS endpoint or automation webhook.",
    defaultConfig: {
      method: "POST",
      url: "https://example.com/webhooks/elcolonia",
      body: '{"order":"{{order.number}}","total":"{{order.total}}"}',
    },
  },
  {
    kind: "delay",
    label: "Wait / delay",
    category: "Logic",
    description: "Pause workflow execution before the next step.",
    defaultConfig: { amount: 2, unit: "hours" },
  },
  {
    kind: "condition",
    label: "If / else condition",
    category: "Logic",
    description: "Branch execution into Yes or No paths.",
    defaultConfig: { field: "order.total", operator: "gt", value: "2000" },
  },
];

export const TEMPLATE_VARIABLES = [
  { token: "{{customer.name}}", label: "Customer name" },
  { token: "{{customer.phone}}", label: "Customer phone" },
  { token: "{{customer.email}}", label: "Customer email" },
  { token: "{{customer.consent}}", label: "Consent status" },
  { token: "{{order.number}}", label: "Order ID" },
  { token: "{{order.total}}", label: "Order total" },
  { token: "{{order.status}}", label: "Order status" },
  { token: "{{order.tracking}}", label: "Tracking ID" },
  { token: "{{cart.total}}", label: "Cart value" },
  { token: "{{cart.coupon}}", label: "Cart coupon" },
  { token: "{{product.name}}", label: "Product name" },
  { token: "{{product.stock}}", label: "Stock qty" },
  { token: "{{coupon.code}}", label: "Generated coupon" },
] as const;

export function getNodePaletteMeta(kind: Exclude<WorkflowNodeKind, "trigger">) {
  return WORKFLOW_NODE_PALETTE.find((n) => n.kind === kind)!;
}
