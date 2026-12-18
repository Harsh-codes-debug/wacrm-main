import { describe, expect, it } from "vitest";
import { WORKFLOW_TRIGGERS, type EcWorkflow, type WorkflowGraph } from "./types";
import { WORKFLOW_TEMPLATES } from "./templates";
import { validateWorkflowGraph } from "./validate";
import { executeWorkflowGraph, evaluateCondition, interpolateVariables } from "./engine";
import { INTEGRATION_CATEGORIES, INTEGRATIONS_CATALOG } from "@/lib/integrations/catalog";

function makeWorkflow(graph: WorkflowGraph, overrides: Partial<EcWorkflow> = {}): EcWorkflow {
  const now = new Date().toISOString();
  return {
    id: "wf-test",
    name: "Test Workflow",
    description: "",
    category: "orders",
    status: "active",
    triggerType: "cart_abandoned",
    triggerConfig: {},
    requiresOptIn: true,
    scheduleCron: null,
    retryPolicy: { maxRetries: 2, backoffSeconds: 30 },
    graph,
    executionCount: 0,
    successCount: 0,
    failedCount: 0,
    lastRunAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("workflow catalog & templates", () => {
  it("defines all 15 required triggers", () => {
    expect(WORKFLOW_TRIGGERS.length).toBe(15);
    const types = new Set(WORKFLOW_TRIGGERS.map((t) => t.type));
    expect(types.has("cart_abandoned")).toBe(true);
    expect(types.has("order_packed")).toBe(true);
    expect(types.has("incoming_webhook")).toBe(true);
    expect(types.has("scheduled")).toBe(true);
    expect(types.has("manual")).toBe(true);
  });

  it("ships 13 valid ready-to-use templates", () => {
    expect(WORKFLOW_TEMPLATES.length).toBe(13);
    for (const tpl of WORKFLOW_TEMPLATES) {
      const res = validateWorkflowGraph(tpl.graph, tpl.requiresOptIn);
      expect(res.valid, `Template ${tpl.slug} failed: ${JSON.stringify(res.issues)}`).toBe(true);
    }
  });

  it("covers all 8 integration categories with honest support tiers", () => {
    expect(INTEGRATION_CATEGORIES.length).toBe(8);
    expect(INTEGRATIONS_CATALOG.length).toBeGreaterThanOrEqual(31);
    const ids = new Set(INTEGRATIONS_CATALOG.map((i) => i.id));
    for (const req of [
      "woocommerce", "shopify", "whatsapp_cloud", "razorpay", "stripe",
      "shiprocket", "delhivery", "google_sheets", "gmail", "openai",
      "google_gemini", "anthropic", "groq", "n8n", "zapier", "make", "webhooks",
    ]) {
      expect(ids.has(req)).toBe(true);
    }
  });
});

describe("workflow validator", () => {
  it("rejects circular graphs", () => {
    const graph: WorkflowGraph = {
      nodes: [
        { id: "t1", type: "workflowNode", position: { x: 0, y: 0 }, data: { label: "Start", kind: "trigger", triggerType: "manual", config: {} } },
        { id: "a1", type: "workflowNode", position: { x: 0, y: 100 }, data: { label: "Tag", kind: "add_tag", config: { tag: "VIP" } } },
      ],
      edges: [
        { id: "e1", source: "t1", target: "a1" },
        { id: "e2", source: "a1", target: "t1" },
      ],
    };
    const res = validateWorkflowGraph(graph);
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => /cycle|loop/i.test(i.message))).toBe(true);
  });

  it("blocks private / non-HTTPS webhook URLs", () => {
    const graph: WorkflowGraph = {
      nodes: [
        { id: "t1", type: "workflowNode", position: { x: 0, y: 0 }, data: { label: "Start", kind: "trigger", triggerType: "manual", config: {} } },
        { id: "h1", type: "workflowNode", position: { x: 0, y: 100 }, data: { label: "Hook", kind: "http_request", config: { url: "http://127.0.0.1:8080/hook" } } },
      ],
      edges: [{ id: "e1", source: "t1", target: "h1" }],
    };
    const res = validateWorkflowGraph(graph);
    expect(res.valid).toBe(false);
  });
});

describe("workflow execution engine", () => {
  it("interpolates nested variables", () => {
    expect(
      interpolateVariables("Hi {{customer.name}}, order {{order.number}}", {
        customer: { name: "Ananya" },
        order: { number: "EC-1055" },
      }),
    ).toBe("Hi Ananya, order EC-1055");
  });

  it("evaluates condition operators accurately", () => {
    expect(evaluateCondition({ field: "order.total", operator: "gt", value: "1500" }, { order: { total: 2000 } })).toBe(true);
    expect(evaluateCondition({ field: "order.total", operator: "gt", value: "1500" }, { order: { total: 900 } })).toBe(false);
    expect(evaluateCondition({ field: "customer.consent", operator: "opted_in" }, { customer: { consent: "opted_in" } })).toBe(true);
  });

  it("follows the YES branch and generates a coupon in abandoned cart recovery", () => {
    const tpl = WORKFLOW_TEMPLATES.find((t) => t.slug === "abandoned_cart_recovery")!;
    const run = executeWorkflowGraph({
      workflow: makeWorkflow(tpl.graph),
      payload: {
        customer: { name: "Riya", consent: "opted_in" },
        cart: { total: 2500 },
      },
      mode: "demo",
      triggeredBy: "test",
    });
    expect(run.status).toBe("simulated");
    expect(run.stepLogs.some((s) => s.nodeKind === "generate_coupon")).toBe(true);
    expect(run.stepLogs.some((s) => s.nodeId === "a3")).toBe(false);
  });

  it("blocks outbound marketing actions for opted-out customers", () => {
    const tpl = WORKFLOW_TEMPLATES.find((t) => t.slug === "new_customer_welcome")!;
    const run = executeWorkflowGraph({
      workflow: makeWorkflow(tpl.graph, { triggerType: "customer_registered", requiresOptIn: true }),
      payload: {
        customer: { name: "Divya", consent: "opted_out" },
      },
      mode: "demo",
      triggeredBy: "test",
    });
    const wa = run.stepLogs.find((s) => s.nodeKind === "send_whatsapp");
    expect(wa?.status).toBe("skipped_consent");
  });

  it("reports retry count on simulated failures", () => {
    const tpl = WORKFLOW_TEMPLATES.find((t) => t.slug === "order_confirmation")!;
    const run = executeWorkflowGraph({
      workflow: makeWorkflow(tpl.graph, { requiresOptIn: false, retryPolicy: { maxRetries: 2, backoffSeconds: 10 } }),
      payload: { customer: { name: "Aarav", consent: "opted_in" }, order: { number: "EC-1099", total: 999 } },
      mode: "demo",
      triggeredBy: "test",
      simulateFailureNodeId: "a1",
    });
    expect(run.status).toBe("failed");
    expect(run.attemptCount).toBe(3);
  });

  it("fails honestly in live mode when required integration is disconnected", () => {
    const tpl = WORKFLOW_TEMPLATES.find((t) => t.slug === "order_confirmation")!;
    const run = executeWorkflowGraph({
      workflow: makeWorkflow(tpl.graph, { requiresOptIn: false }),
      payload: { customer: { name: "Aarav", consent: "opted_in" }, order: { number: "EC-1099", total: 999 } },
      mode: "live",
      triggeredBy: "test",
      connectedProviders: new Set(),
    });
    expect(run.status).toBe("failed");
    expect(run.errorMessage).toMatch(/not connected/i);
  });
});
