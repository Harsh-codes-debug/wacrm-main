import type {
  EcWorkflow,
  WorkflowEdge,
  WorkflowGraph,
  WorkflowNode,
  WorkflowTriggerType,
} from "./types";

export interface WorkflowTemplate {
  slug: string;
  name: string;
  description: string;
  category: EcWorkflow["category"];
  triggerType: WorkflowTriggerType;
  requiresOptIn: boolean;
  scheduleCron?: string;
  graph: WorkflowGraph;
}

function n(
  id: string,
  x: number,
  y: number,
  kind: WorkflowNode["data"]["kind"],
  label: string,
  config: Record<string, unknown>,
  triggerType?: WorkflowTriggerType,
): WorkflowNode {
  return {
    id,
    type: "workflowNode",
    position: { x, y },
    data: { label, kind, config, triggerType },
  };
}

function e(source: string, target: string, sourceHandle?: "yes" | "no"): WorkflowEdge {
  return {
    id: `${source}-${sourceHandle ?? "out"}-${target}`,
    source,
    target,
    sourceHandle: sourceHandle ?? null,
    label: sourceHandle === "yes" ? "Yes" : sourceHandle === "no" ? "No" : undefined,
  };
}

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    slug: "abandoned_cart_recovery",
    name: "Abandoned cart recovery",
    description: "Wait 2 hours, verify opt-in consent, send a recovery reminder, and log high-value carts.",
    category: "recovery",
    triggerType: "cart_abandoned",
    requiresOptIn: true,
    graph: {
      nodes: [
        n("t1", 260, 40, "trigger", "Cart abandoned", {}, "cart_abandoned"),
        n("d1", 260, 170, "delay", "Wait 2 hours", { amount: 2, unit: "hours" }),
        n("c1", 260, 300, "condition", "Cart ≥ ₹1,500?", { field: "cart.total", operator: "gt", value: "1499" }),
        n("a1", 80, 450, "generate_coupon", "Create 10% coupon", { prefix: "CART", discountType: "percent", value: 10, minOrderInr: 1299 }),
        n("a2", 80, 590, "send_whatsapp", "Send WhatsApp reminder", { templateName: "elc_abandoned_cart_1", message: "Hi {{customer.name}}, your El Colonia cart ({{cart.total}}) is waiting. Use {{coupon.code}}.", requiresOptIn: true }),
        n("a3", 440, 450, "send_whatsapp", "Send gentle reminder", { templateName: "elc_abandoned_cart_soft", message: "Hi {{customer.name}}, items in your cart are still available.", requiresOptIn: true }),
      ],
      edges: [
        e("t1", "d1"),
        e("d1", "c1"),
        e("c1", "a1", "yes"),
        e("a1", "a2"),
        e("c1", "a3", "no"),
      ],
    },
  },
  {
    slug: "order_confirmation",
    name: "Order confirmation",
    description: "Send instant WhatsApp confirmation and log each new order to Google Sheets.",
    category: "orders",
    triggerType: "order_placed",
    requiresOptIn: false,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "New order placed", {}, "order_placed"),
        n("a1", 250, 175, "send_whatsapp", "Send confirmation", { templateName: "elc_order_confirmed", message: "Hi {{customer.name}}, order {{order.number}} for ₹{{order.total}} is confirmed.", requiresOptIn: false }),
        n("a2", 250, 315, "google_sheets_row", "Log order to Sheets", { sheetName: "Orders", values: "{{order.number}}, {{customer.name}}, {{order.total}}" }),
      ],
      edges: [e("t1", "a1"), e("a1", "a2")],
    },
  },
  {
    slug: "payment_reminder",
    name: "Payment reminder",
    description: "Retry failed payments with a WhatsApp link and notify support if unresolved.",
    category: "recovery",
    triggerType: "payment_failed",
    requiresOptIn: false,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Payment failed", {}, "payment_failed"),
        n("d1", 250, 170, "delay", "Wait 30 minutes", { amount: 30, unit: "minutes" }),
        n("a1", 250, 300, "send_whatsapp", "Send payment link", { templateName: "elc_payment_retry", message: "Hi {{customer.name}}, payment for {{order.number}} did not complete. Retry here anytime.", requiresOptIn: false }),
        n("a2", 250, 440, "notify_owner", "Alert ops team", { channel: "dashboard", message: "Payment retry sent for {{order.number}}" }),
      ],
      edges: [e("t1", "d1"), e("d1", "a1"), e("a1", "a2")],
    },
  },
  {
    slug: "shipping_notification",
    name: "Shipping notification",
    description: "Send courier tracking ID via WhatsApp and email when an order ships.",
    category: "orders",
    triggerType: "order_shipped",
    requiresOptIn: false,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Order shipped", {}, "order_shipped"),
        n("a1", 110, 190, "send_whatsapp", "WhatsApp tracking", { templateName: "elc_order_shipped", message: "Order {{order.number}} has shipped! Tracking: {{order.tracking}}.", requiresOptIn: false }),
        n("a2", 390, 190, "send_email", "Email tracking", { to: "{{customer.email}}", subject: "Your order {{order.number}} shipped", body: "Track your package using ID {{order.tracking}}." }),
      ],
      edges: [e("t1", "a1"), e("t1", "a2")],
    },
  },
  {
    slug: "delivery_confirmation",
    name: "Delivery confirmation",
    description: "Confirm delivery and thank the customer on WhatsApp.",
    category: "orders",
    triggerType: "order_delivered",
    requiresOptIn: false,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Order delivered", {}, "order_delivered"),
        n("a1", 250, 180, "send_whatsapp", "Delivery confirmation", { templateName: "elc_order_delivered", message: "Hi {{customer.name}}, order {{order.number}} has been delivered. Enjoy your purchase!", requiresOptIn: false }),
        n("a2", 250, 320, "add_tag", "Tag delivered buyer", { tag: "Delivered" }),
      ],
      edges: [e("t1", "a1"), e("a1", "a2")],
    },
  },
  {
    slug: "product_review_request",
    name: "Product review request",
    description: "Wait 3 days after delivery, then request verified customer feedback.",
    category: "retention",
    triggerType: "order_delivered",
    requiresOptIn: true,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Order delivered", {}, "order_delivered"),
        n("d1", 250, 175, "delay", "Wait 3 days", { amount: 3, unit: "days" }),
        n("a1", 250, 315, "request_feedback", "Request review", { channel: "whatsapp", templateName: "elc_review_request" }),
      ],
      edges: [e("t1", "d1"), e("d1", "a1")],
    },
  },
  {
    slug: "customer_birthday_offer",
    name: "Customer birthday offer",
    description: "Run daily to generate a personal coupon and send a birthday wish to opted-in customers.",
    category: "retention",
    triggerType: "scheduled",
    requiresOptIn: true,
    scheduleCron: "0 9 * * *",
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Daily 9 AM check", { cron: "0 9 * * *" }, "scheduled"),
        n("a1", 250, 175, "generate_coupon", "Create birthday code", { prefix: "BDAY", discountType: "percent", value: 15, minOrderInr: 1499 }),
        n("a2", 250, 315, "send_whatsapp", "Send birthday offer", { templateName: "elc_birthday_offer", message: "Happy Birthday {{customer.name}}! Enjoy 15% off with {{coupon.code}}.", requiresOptIn: true }),
      ],
      edges: [e("t1", "a1"), e("a1", "a2")],
    },
  },
  {
    slug: "vip_customer_segmentation",
    name: "VIP customer segmentation",
    description: "Automatically tag high-value orders as VIP and notify the store owner.",
    category: "retention",
    triggerType: "payment_succeeded",
    requiresOptIn: false,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Payment successful", {}, "payment_succeeded"),
        n("c1", 250, 175, "condition", "Order > ₹3,000?", { field: "order.total", operator: "gt", value: "3000" }),
        n("a1", 90, 330, "add_tag", "Add VIP tag", { tag: "VIP" }),
        n("a2", 90, 470, "notify_owner", "Notify owner", { channel: "dashboard", message: "VIP order {{order.number}} (₹{{order.total}})" }),
        n("a3", 420, 330, "update_customer", "Set standard tier", { field: "segment", value: "Repeat" }),
      ],
      edges: [e("t1", "c1"), e("c1", "a1", "yes"), e("a1", "a2"), e("c1", "a3", "no")],
    },
  },
  {
    slug: "low_stock_alert",
    name: "Low stock alert",
    description: "Alert the store owner and log SKU restock rows when inventory dips low.",
    category: "operations",
    triggerType: "inventory_low",
    requiresOptIn: false,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Inventory running low", {}, "inventory_low"),
        n("a1", 250, 180, "notify_owner", "Alert inventory lead", { channel: "dashboard", message: "Low stock: {{product.name}} ({{product.stock}} left)" }),
        n("a2", 250, 320, "google_sheets_row", "Log restock row", { sheetName: "Restock Queue", values: "{{product.name}}, {{product.stock}}" }),
      ],
      edges: [e("t1", "a1"), e("a1", "a2")],
    },
  },
  {
    slug: "daily_sales_report",
    name: "Daily sales report",
    description: "Scheduled summary pushing daily metrics to owner notifications and Sheets.",
    category: "operations",
    triggerType: "scheduled",
    requiresOptIn: false,
    scheduleCron: "0 20 * * *",
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Daily 8 PM schedule", { cron: "0 20 * * *" }, "scheduled"),
        n("a1", 250, 180, "notify_owner", "Send daily summary", { channel: "dashboard", message: "Daily sales report ready for El Colonia." }),
        n("a2", 250, 320, "google_sheets_row", "Archive daily row", { sheetName: "Daily Reports", values: "Daily summary archived" }),
      ],
      edges: [e("t1", "a1"), e("a1", "a2")],
    },
  },
  {
    slug: "new_customer_welcome",
    name: "New customer welcome message",
    description: "Welcome newly registered shoppers and tag them as New Customer.",
    category: "acquisition",
    triggerType: "customer_registered",
    requiresOptIn: true,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Customer registered", {}, "customer_registered"),
        n("a1", 250, 175, "add_tag", "Tag new customer", { tag: "New Customer" }),
        n("a2", 250, 315, "send_whatsapp", "Send welcome message", { templateName: "elc_welcome_offer", message: "Welcome to El Colonia, {{customer.name}}! Use BUMPER10 for 10% off orders ₹1,299+.", requiresOptIn: true }),
      ],
      edges: [e("t1", "a1"), e("a1", "a2")],
    },
  },
  {
    slug: "inactive_customer_followup",
    name: "Inactive customer follow-up",
    description: "Re-engage opted-in customers with a curated WhatsApp message after inactivity.",
    category: "retention",
    triggerType: "scheduled",
    requiresOptIn: true,
    scheduleCron: "0 11 * * 1",
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Weekly Monday 11 AM", { cron: "0 11 * * 1" }, "scheduled"),
        n("c1", 250, 175, "condition", "Opted in?", { field: "customer.consent", operator: "opted_in", value: "" }),
        n("a1", 90, 325, "send_whatsapp", "Re-engagement note", { templateName: "elc_winback", message: "Hi {{customer.name}}, explore our latest jewellery & attars at elcolonia.in.", requiresOptIn: true }),
        n("a2", 410, 325, "add_tag", "Skip — no consent", { tag: "Consent Needed" }),
      ],
      edges: [e("t1", "c1"), e("c1", "a1", "yes"), e("c1", "a2", "no")],
    },
  },
  {
    slug: "customer_support_escalation",
    name: "Customer support escalation",
    description: "Detect urgent inbound WhatsApp messages, open a ticket, and notify the owner.",
    category: "operations",
    triggerType: "whatsapp_message",
    requiresOptIn: false,
    graph: {
      nodes: [
        n("t1", 250, 40, "trigger", "Inbound WhatsApp", {}, "whatsapp_message"),
        n("c1", 250, 175, "condition", "Mentions urgent/help?", { field: "message.text", operator: "contains", value: "help" }),
        n("a1", 90, 325, "create_ticket", "Create high-priority ticket", { subject: "WhatsApp escalation from {{customer.name}}", priority: "high" }),
        n("a2", 90, 465, "notify_owner", "Alert support lead", { channel: "dashboard", message: "Urgent message from {{customer.name}}" }),
      ],
      edges: [e("t1", "c1"), e("c1", "a1", "yes"), e("a1", "a2")],
    },
  },
];

export function getWorkflowTemplate(slug: string): WorkflowTemplate | undefined {
  return WORKFLOW_TEMPLATES.find((t) => t.slug === slug);
}
