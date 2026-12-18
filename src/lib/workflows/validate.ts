import type { WorkflowGraph, WorkflowNode } from "./types";
import { TRIGGER_META_MAP } from "./types";

export interface WorkflowIssue {
  level: "error" | "warning";
  nodeId?: string;
  message: string;
}

export interface WorkflowValidationResult {
  valid: boolean;
  issues: WorkflowIssue[];
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const h = parsed.hostname.toLowerCase();
    if (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h === "0.0.0.0" ||
      h.endsWith(".local") ||
      /^10\./.test(h) ||
      /^192\.168\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
      /^169\.254\./.test(h)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function validateWorkflowGraph(
  graph: WorkflowGraph,
  requiresOptIn = true,
): WorkflowValidationResult {
  const issues: WorkflowIssue[] = [];
  const { nodes, edges } = graph;

  const triggers = nodes.filter((n) => n.data.kind === "trigger");
  if (triggers.length === 0) {
    issues.push({
      level: "error",
      message: "Add a Trigger node so the workflow knows when to start.",
    });
  } else if (triggers.length > 1) {
    issues.push({
      level: "error",
      message: "A workflow can only contain one Trigger node.",
    });
  }

  const nodeMap = new Map<string, WorkflowNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const validEdges = edges.filter(
    (e) => nodeMap.has(e.source) && nodeMap.has(e.target),
  );

  // Reachability from trigger
  if (triggers.length === 1) {
    const visited = new Set<string>();
    const queue = [triggers[0].id];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (visited.has(cur)) continue;
      visited.add(cur);
      for (const e of validEdges) {
        if (e.source === cur && !visited.has(e.target)) {
          queue.push(e.target);
        }
      }
    }
    for (const n of nodes) {
      if (n.data.kind !== "trigger" && !visited.has(n.id)) {
        issues.push({
          level: "warning",
          nodeId: n.id,
          message: `"${n.data.label}" is not connected to the trigger path.`,
        });
      }
    }
  }

  // Cycle detection (3-color DFS)
  const color = new Map<string, 0 | 1 | 2>();
  let hasCycle = false;
  const dfs = (id: string) => {
    color.set(id, 1);
    for (const e of validEdges) {
      if (e.source !== id) continue;
      const c = color.get(e.target) ?? 0;
      if (c === 1) {
        hasCycle = true;
        return;
      }
      if (c === 0) dfs(e.target);
      if (hasCycle) return;
    }
    color.set(id, 2);
  };
  for (const n of nodes) {
    if ((color.get(n.id) ?? 0) === 0) dfs(n.id);
  }
  if (hasCycle) {
    issues.push({
      level: "error",
      message: "Workflow contains a loop/cycle. Remove circular connections before activating.",
    });
  }

  // Node-level validation
  for (const node of nodes) {
    const { kind, config, label, triggerType } = node.data;

    if (kind === "trigger") {
      if (!triggerType || !TRIGGER_META_MAP[triggerType]) {
        issues.push({
          level: "error",
          nodeId: node.id,
          message: "Trigger node must specify a valid trigger event.",
        });
      } else if (
        TRIGGER_META_MAP[triggerType].marketingConsentSensitive &&
        !requiresOptIn
      ) {
        issues.push({
          level: "warning",
          nodeId: node.id,
          message: `Trigger "${TRIGGER_META_MAP[triggerType].label}" is marketing-sensitive. Enable opt-in consent enforcement.`,
        });
      }
      if (nodes.length === 1) {
        issues.push({
          level: "warning",
          nodeId: node.id,
          message: "Add at least one action node after the trigger.",
        });
      }
    }

    if (kind === "send_whatsapp") {
      const tpl = String(config.templateName ?? "").trim();
      const msg = String(config.message ?? "").trim();
      if (!tpl && !msg) {
        issues.push({
          level: "error",
          nodeId: node.id,
          message: `"${label}" requires a WhatsApp template name or message text.`,
        });
      }
    }

    if (kind === "send_email") {
      if (!String(config.subject ?? "").trim() || !String(config.body ?? "").trim()) {
        issues.push({
          level: "error",
          nodeId: node.id,
          message: `"${label}" requires both subject and message body.`,
        });
      }
    }

    if (kind === "send_sms") {
      if (!String(config.body ?? "").trim()) {
        issues.push({
          level: "error",
          nodeId: node.id,
          message: `"${label}" requires SMS message text.`,
        });
      }
    }

    if (kind === "http_request") {
      const url = String(config.url ?? "").trim();
      if (!url || !isSafeHttpsUrl(url)) {
        issues.push({
          level: "error",
          nodeId: node.id,
          message: `"${label}" requires a valid public HTTPS URL (private/local addresses are blocked).`,
        });
      }
    }

    if (kind === "delay") {
      const amt = Number(config.amount ?? 0);
      if (!Number.isFinite(amt) || amt <= 0) {
        issues.push({
          level: "error",
          nodeId: node.id,
          message: `"${label}" requires a positive wait duration.`,
        });
      }
    }

    if (kind === "condition") {
      if (!String(config.field ?? "").trim()) {
        issues.push({
          level: "error",
          nodeId: node.id,
          message: `"${label}" requires a condition field to evaluate.`,
        });
      }
      const outs = validEdges.filter((e) => e.source === node.id);
      const hasYes = outs.some((e) => e.sourceHandle === "yes" || e.label?.toLowerCase() === "yes");
      const hasNo = outs.some((e) => e.sourceHandle === "no" || e.label?.toLowerCase() === "no");
      if (!hasYes || !hasNo) {
        issues.push({
          level: "warning",
          nodeId: node.id,
          message: `"${label}" has an unconnected ${!hasYes && !hasNo ? "Yes/No" : !hasYes ? "Yes" : "No"} branch.`,
        });
      }
    }

    if (kind === "generate_coupon") {
      const val = Number(config.value ?? 0);
      if (!Number.isFinite(val) || val <= 0) {
        issues.push({
          level: "error",
          nodeId: node.id,
          message: `"${label}" requires a positive discount value.`,
        });
      }
    }

    if (kind === "add_tag" && !String(config.tag ?? "").trim()) {
      issues.push({
        level: "error",
        nodeId: node.id,
        message: `"${label}" requires a tag name.`,
      });
    }
  }

  return {
    valid: !issues.some((i) => i.level === "error"),
    issues,
  };
}
