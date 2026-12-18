import { WORKFLOW_TEMPLATES } from "@/lib/workflows/templates";
import type { EcWorkflow, EcWorkflowRun } from "@/lib/workflows/types";

export interface EcIntegrationState {
  providerId: string;
  status: "disconnected" | "demo_configured" | "connected" | "error";
  publicMetadata: Record<string, string>;
  lastTestedAt: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
  eventLogs: Array<{
    id: string;
    timestamp: string;
    level: "info" | "warning" | "error";
    message: string;
  }>;
}

export function createSeededWorkflows(nowMs: number): {
  workflows: EcWorkflow[];
  workflowRuns: EcWorkflowRun[];
  integrationStates: Record<string, EcIntegrationState>;
} {
  const daysAgo = (d: number, hour = 11) =>
    new Date(nowMs - d * 86400_000 + hour * 3600_000).toISOString();

  const pick = (slug: string, overrides: Partial<EcWorkflow>): EcWorkflow => {
    const tpl = WORKFLOW_TEMPLATES.find((t) => t.slug === slug)!;
    return {
      id: `wf-${slug}`,
      name: tpl.name,
      description: tpl.description,
      category: tpl.category,
      status: "active",
      triggerType: tpl.triggerType,
      triggerConfig: {},
      requiresOptIn: tpl.requiresOptIn,
      scheduleCron: tpl.scheduleCron ?? null,
      retryPolicy: { maxRetries: 2, backoffSeconds: 30 },
      graph: structuredClone(tpl.graph),
      executionCount: 0,
      successCount: 0,
      failedCount: 0,
      lastRunAt: null,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(2),
      ...overrides,
    };
  };

  const workflows: EcWorkflow[] = [
    pick("abandoned_cart_recovery", {
      executionCount: 18,
      successCount: 16,
      failedCount: 0,
      lastRunAt: daysAgo(0, -2),
    }),
    pick("order_confirmation", {
      executionCount: 22,
      successCount: 22,
      failedCount: 0,
      lastRunAt: daysAgo(0, -1),
    }),
    pick("shipping_notification", {
      executionCount: 14,
      successCount: 13,
      failedCount: 1,
      lastRunAt: daysAgo(1, -4),
    }),
    pick("vip_customer_segmentation", {
      executionCount: 11,
      successCount: 11,
      failedCount: 0,
      lastRunAt: daysAgo(3, 0),
    }),
    pick("low_stock_alert", {
      status: "paused",
      executionCount: 4,
      successCount: 4,
      failedCount: 0,
      lastRunAt: daysAgo(7, 0),
    }),
    pick("new_customer_welcome", {
      status: "draft",
      executionCount: 0,
      successCount: 0,
      failedCount: 0,
      lastRunAt: null,
    }),
  ];

  const workflowRuns: EcWorkflowRun[] = [
    {
      id: "wrun-seed-1",
      workflowId: "wf-abandoned_cart_recovery",
      workflowName: "Abandoned cart recovery",
      triggerType: "cart_abandoned",
      mode: "demo",
      status: "simulated",
      idempotencyKey: "seed-cart-101",
      attemptCount: 1,
      triggerPayload: {
        customer: { name: "Riya Joshi", phone: "+91 98100 80808", consent: "opted_in" },
        cart: { total: 1749, coupon: "BUMPER10" },
      },
      stepLogs: [
        { nodeId: "t1", nodeLabel: "Cart abandoned", nodeKind: "trigger", status: "simulated", message: "Triggered by cart_abandoned.", attempts: 1, durationMs: 2 },
        { nodeId: "d1", nodeLabel: "Wait 2 hours", nodeKind: "delay", status: "scheduled_delay", message: "Simulated wait of 2 hours.", attempts: 1, durationMs: 1 },
        { nodeId: "c1", nodeLabel: "Cart ≥ ₹1,500?", nodeKind: "condition", status: "simulated", message: "Evaluated cart.total gt 1499 → YES branch.", attempts: 1, durationMs: 2 },
        { nodeId: "a1", nodeLabel: "Create 10% coupon", nodeKind: "generate_coupon", status: "simulated", message: "Generated sample coupon CART-7Q2M (10% off).", attempts: 1, durationMs: 3 },
        { nodeId: "a2", nodeLabel: "Send WhatsApp reminder", nodeKind: "send_whatsapp", status: "simulated", message: 'Simulated send whatsapp: "Hi Riya Joshi, your El Colonia cart (1749) is waiting."', attempts: 1, durationMs: 4 },
      ],
      errorMessage: null,
      durationMs: 12,
      startedAt: daysAgo(0, -2),
      finishedAt: daysAgo(0, -2),
      triggeredBy: "Demo Simulator",
    },
    {
      id: "wrun-seed-2",
      workflowId: "wf-shipping_notification",
      workflowName: "Shipping notification",
      triggerType: "order_shipped",
      mode: "demo",
      status: "failed",
      idempotencyKey: "seed-ship-err-1",
      attemptCount: 3,
      triggerPayload: {
        customer: { name: "Sneha Patel", phone: "+91 98100 50505", consent: "opted_in" },
        order: { number: "EC-1058", tracking: "DLV98451230" },
      },
      stepLogs: [
        { nodeId: "t1", nodeLabel: "Order shipped", nodeKind: "trigger", status: "simulated", message: "Triggered by order_shipped.", attempts: 1, durationMs: 2 },
        { nodeId: "a1", nodeLabel: "WhatsApp tracking", nodeKind: "send_whatsapp", status: "failed", message: "WhatsApp Cloud API credentials not connected (failed after 3 attempts).", attempts: 3, durationMs: 28 },
      ],
      errorMessage: "WhatsApp Cloud API credentials not connected (failed after 3 attempts).",
      durationMs: 30,
      startedAt: daysAgo(1, -4),
      finishedAt: daysAgo(1, -4),
      triggeredBy: "Demo Simulator",
    },
    {
      id: "wrun-seed-3",
      workflowId: "wf-abandoned_cart_recovery",
      workflowName: "Abandoned cart recovery",
      triggerType: "cart_abandoned",
      mode: "demo",
      status: "skipped_consent",
      idempotencyKey: "seed-cart-optout",
      attemptCount: 1,
      triggerPayload: {
        customer: { name: "Divya Reddy", phone: "+91 98100 70707", consent: "opted_out" },
        cart: { total: 1999 },
      },
      stepLogs: [
        { nodeId: "t1", nodeLabel: "Cart abandoned", nodeKind: "trigger", status: "simulated", message: "Triggered by cart_abandoned.", attempts: 1, durationMs: 1 },
        { nodeId: "a2", nodeLabel: "Send WhatsApp reminder", nodeKind: "send_whatsapp", status: "skipped_consent", message: "Blocked: customer has opted out of marketing messages.", attempts: 1, durationMs: 1 },
      ],
      errorMessage: null,
      durationMs: 2,
      startedAt: daysAgo(2, -1),
      finishedAt: daysAgo(2, -1),
      triggeredBy: "Demo Simulator",
    },
  ];

  const integrationStates: Record<string, EcIntegrationState> = {
    woocommerce: {
      providerId: "woocommerce",
      status: "disconnected",
      publicMetadata: { storeUrl: "https://staging.elcolonia.in" },
      lastTestedAt: null,
      lastSyncedAt: null,
      lastError: null,
      eventLogs: [
        {
          id: "ilog-wc-1",
          timestamp: daysAgo(0, -3),
          level: "info",
          message: "Live elcolonia.in is currently static HTML — ready for WordPress + WooCommerce keys after redesign.",
        },
      ],
    },
    whatsapp_cloud: {
      providerId: "whatsapp_cloud",
      status: "disconnected",
      publicMetadata: {},
      lastTestedAt: null,
      lastSyncedAt: null,
      lastError: null,
      eventLogs: [
        {
          id: "ilog-wa-1",
          timestamp: daysAgo(0, -3),
          level: "info",
          message: "Outbound messaging disabled in Demo Mode. Connect Meta Cloud API credentials for production.",
        },
      ],
    },
  };

  return { workflows, workflowRuns, integrationStates };
}
