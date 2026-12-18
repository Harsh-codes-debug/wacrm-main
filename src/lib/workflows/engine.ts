import type {
  EcWorkflow,
  EcWorkflowRun,
  WorkflowEdge,
  WorkflowNode,
  WorkflowRunStatus,
  WorkflowStepLog,
} from "./types";

function getByPath(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur && typeof cur === "object" && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return undefined;
    }
  }
  return cur;
}

export function interpolateVariables(
  template: string,
  context: Record<string, unknown>,
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_, key: string) => {
    const val = getByPath(context, key);
    return val === undefined || val === null ? "" : String(val);
  });
}

export function evaluateCondition(
  config: Record<string, unknown>,
  context: Record<string, unknown>,
): boolean {
  const field = String(config.field ?? "");
  const operator = String(config.operator ?? "equals");
  const expected = String(config.value ?? "");
  const actual = getByPath(context, field);

  if (operator === "opted_in") return String(actual ?? "").toLowerCase() === "opted_in";
  if (operator === "exists") return actual !== undefined && actual !== null && String(actual) !== "";

  const actualStr = String(actual ?? "");
  if (operator === "equals") return actualStr.toLowerCase() === expected.toLowerCase();
  if (operator === "not_equals") return actualStr.toLowerCase() !== expected.toLowerCase();
  if (operator === "contains") return actualStr.toLowerCase().includes(expected.toLowerCase());
  if (operator === "gt") return Number(actual) > Number(expected);
  if (operator === "lt") return Number(actual) < Number(expected);
  return false;
}

function makeCouponCode(prefix: string): string {
  const clean = prefix.toUpperCase().replace(/[^A-Z0-9]/g, "") || "ELC";
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${clean}-${rand}`;
}

export interface ExecuteWorkflowOptions {
  workflow: EcWorkflow;
  payload: Record<string, unknown>;
  mode: "demo" | "live";
  triggeredBy: string;
  idempotencyKey?: string;
  simulateFailureNodeId?: string;
  connectedProviders?: Set<string>;
}

export function executeWorkflowGraph(options: ExecuteWorkflowOptions): EcWorkflowRun {
  const {
    workflow,
    payload,
    mode,
    triggeredBy,
    idempotencyKey = `run-${workflow.id}-${Date.now()}`,
    simulateFailureNodeId,
    connectedProviders = new Set(),
  } = options;

  const startedAtMs = Date.now();
  const context: Record<string, unknown> = structuredClone(payload);
  const stepLogs: WorkflowStepLog[] = [];
  const { nodes, edges } = workflow.graph;
  const nodeMap = new Map<string, WorkflowNode>(nodes.map((n) => [n.id, n]));
  const triggerNode = nodes.find((n) => n.data.kind === "trigger");

  let errorMessage: string | null = null;
  let maxAttempts = 1;
  let consentBlocked = false;
  let anyFailure = false;

  const nextEdges = (nodeId: string, handle?: string): WorkflowEdge[] =>
    edges.filter((e) => {
      if (e.source !== nodeId) return false;
      if (!handle) return true;
      return e.sourceHandle === handle || e.label?.toLowerCase() === handle;
    });

  const customerConsent = String(getByPath(context, "customer.consent") ?? "pending");
  const isOptedOut = customerConsent === "opted_out";

  if (!triggerNode) {
    return {
      id: `wrun-${startedAtMs.toString(36)}`,
      workflowId: workflow.id,
      workflowName: workflow.name,
      triggerType: workflow.triggerType,
      mode,
      status: "failed",
      idempotencyKey,
      attemptCount: 1,
      triggerPayload: payload,
      stepLogs: [],
      errorMessage: "Workflow has no trigger node.",
      durationMs: 0,
      startedAt: new Date(startedAtMs).toISOString(),
      finishedAt: new Date().toISOString(),
      triggeredBy,
    };
  }

  const visited = new Set<string>();
  const queue: string[] = [triggerNode.id];

  while (queue.length > 0 && visited.size < 40) {
    const nodeId = queue.shift()!;
    if (visited.has(nodeId)) continue;
    visited.add(nodeId);
    const node = nodeMap.get(nodeId);
    if (!node) continue;

    const t0 = Date.now();
    const { kind, label, config } = node.data;

    if (kind === "trigger") {
      stepLogs.push({
        nodeId: node.id,
        nodeLabel: label,
        nodeKind: kind,
        status: mode === "demo" ? "simulated" : "success",
        message: `Triggered by ${workflow.triggerType}.`,
        attempts: 1,
        durationMs: Math.max(1, Date.now() - t0),
      });
      nextEdges(node.id).forEach((e) => queue.push(e.target));
      continue;
    }

    if (simulateFailureNodeId && node.id === simulateFailureNodeId) {
      const attempts = Math.max(1, workflow.retryPolicy.maxRetries + 1);
      maxAttempts = Math.max(maxAttempts, attempts);
      anyFailure = true;
      errorMessage = `Node "${label}" failed after ${attempts} attempt(s) (simulated error).`;
      stepLogs.push({
        nodeId: node.id,
        nodeLabel: label,
        nodeKind: kind,
        status: "failed",
        message: errorMessage,
        attempts,
        durationMs: Math.max(4, Date.now() - t0),
      });
      continue;
    }

    if (kind === "condition") {
      const passed = evaluateCondition(config, context);
      const handle = passed ? "yes" : "no";
      stepLogs.push({
        nodeId: node.id,
        nodeLabel: label,
        nodeKind: kind,
        status: mode === "demo" ? "simulated" : "success",
        message: `Evaluated ${String(config.field ?? "")} ${String(config.operator ?? "")} ${String(config.value ?? "")} → ${handle.toUpperCase()} branch.`,
        attempts: 1,
        durationMs: Math.max(1, Date.now() - t0),
        output: { branch: handle, passed },
      });
      nextEdges(node.id, handle).forEach((e) => queue.push(e.target));
      continue;
    }

    if (kind === "delay") {
      const amt = Number(config.amount ?? 1);
      const unit = String(config.unit ?? "hours");
      stepLogs.push({
        nodeId: node.id,
        nodeLabel: label,
        nodeKind: kind,
        status: "scheduled_delay",
        message:
          mode === "demo"
            ? `Simulated wait of ${amt} ${unit} (continued immediately in dry-run).`
            : `Queued delayed continuation for ${amt} ${unit}.`,
        attempts: 1,
        durationMs: Math.max(1, Date.now() - t0),
      });
      nextEdges(node.id).forEach((e) => queue.push(e.target));
      continue;
    }

    // Consent check on outbound marketing messaging nodes
    const checksOptIn =
      (kind === "send_whatsapp" || kind === "send_email" || kind === "send_sms" || kind === "request_feedback") &&
      (workflow.requiresOptIn || config.requiresOptIn === true);
    if (checksOptIn && isOptedOut) {
      consentBlocked = true;
      stepLogs.push({
        nodeId: node.id,
        nodeLabel: label,
        nodeKind: kind,
        status: "skipped_consent",
        message: "Blocked: customer has opted out of marketing messages.",
        attempts: 1,
        durationMs: Math.max(1, Date.now() - t0),
      });
      continue;
    }

    if (kind === "generate_coupon") {
      const code = makeCouponCode(String(config.prefix ?? "ELC"));
      context.coupon = { code, value: config.value, discountType: config.discountType };
      stepLogs.push({
        nodeId: node.id,
        nodeLabel: label,
        nodeKind: kind,
        status: mode === "demo" ? "simulated" : "success",
        message: `Generated ${mode === "demo" ? "sample " : ""}coupon ${code} (${String(config.value ?? 10)}${config.discountType === "flat" ? " INR" : "%"} off).`,
        attempts: 1,
        durationMs: Math.max(1, Date.now() - t0),
        output: { couponCode: code },
      });
      nextEdges(node.id).forEach((e) => queue.push(e.target));
      continue;
    }

    // Live-mode integration gating: never fabricate external success
    const requiredProviderMap: Partial<Record<string, string>> = {
      send_whatsapp: "whatsapp_cloud",
      request_feedback: "whatsapp_cloud",
      send_email: "gmail",
      send_sms: "twilio",
      google_sheets_row: "google_sheets",
      create_shipment: "shiprocket",
    };
    const requiredProvider = requiredProviderMap[kind];
    if (mode === "live" && requiredProvider && !connectedProviders.has(requiredProvider)) {
      anyFailure = true;
      errorMessage = `Integration "${requiredProvider}" is not connected. Configure it in Integrations before running live.`;
      stepLogs.push({
        nodeId: node.id,
        nodeLabel: label,
        nodeKind: kind,
        status: "failed",
        message: errorMessage,
        attempts: 1,
        durationMs: Math.max(1, Date.now() - t0),
      });
      continue;
    }

    const preview = interpolateVariables(
      String(config.message ?? config.body ?? config.values ?? config.subject ?? config.tag ?? ""),
      context,
    );

    stepLogs.push({
      nodeId: node.id,
      nodeLabel: label,
      nodeKind: kind,
      status: mode === "demo" ? "simulated" : "success",
      message:
        mode === "demo"
          ? `Simulated ${kind.replace(/_/g, " ")}${preview ? `: "${preview.slice(0, 90)}"` : ""}`
          : `Executed ${kind.replace(/_/g, " ")}${preview ? `: "${preview.slice(0, 90)}"` : ""}`,
      attempts: 1,
      durationMs: Math.max(2, Date.now() - t0),
      output: preview ? { preview } : undefined,
    });

    nextEdges(node.id).forEach((e) => queue.push(e.target));
  }

  let status: WorkflowRunStatus = mode === "demo" ? "simulated" : "success";
  const actionSteps = stepLogs.filter((s) => s.nodeKind !== "trigger");
  if (
    anyFailure &&
    actionSteps.some((s) => s.status === "simulated" || s.status === "success")
  ) {
    status = "partial";
  } else if (anyFailure) {
    status = "failed";
  } else if (
    consentBlocked &&
    !actionSteps.some((s) => s.status !== "skipped_consent")
  ) {
    status = "skipped_consent";
  }

  const finishedAtMs = Date.now();
  return {
    id: `wrun-${startedAtMs.toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    workflowId: workflow.id,
    workflowName: workflow.name,
    triggerType: workflow.triggerType,
    mode,
    status,
    idempotencyKey,
    attemptCount: maxAttempts,
    triggerPayload: payload,
    stepLogs,
    errorMessage,
    durationMs: Math.max(1, finishedAtMs - startedAtMs),
    startedAt: new Date(startedAtMs).toISOString(),
    finishedAt: new Date(finishedAtMs).toISOString(),
    triggeredBy,
  };
}
