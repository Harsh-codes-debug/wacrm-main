"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  GitBranch,
  Globe,
  LayoutGrid,
  Mail,
  MessageSquare,
  Play,
  Redo2,
  Save,
  Smartphone,
  Star,
  Table2,
  Tag,
  Ticket,
  Trash2,
  Truck,
  Undo2,
  UserCog,
  Percent,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { executeWorkflowGraph } from "@/lib/workflows/engine";
import { validateWorkflowGraph } from "@/lib/workflows/validate";
import { COST_TIER_META, WORKFLOW_NODE_COST_TIER } from "@/lib/integrations/cost-tier";
import {
  TEMPLATE_VARIABLES,
  TRIGGER_META_MAP,
  WORKFLOW_NODE_PALETTE,
  WORKFLOW_TRIGGERS,
  type EcWorkflow,
  type EcWorkflowRun,
  type NodePaletteItem,
  type WorkflowEdge,
  type WorkflowGraph,
  type WorkflowNode,
  type WorkflowNodeData,
  type WorkflowNodeKind,
  type WorkflowRetryPolicy,
  type WorkflowStatus,
  type WorkflowTriggerType,
} from "@/lib/workflows/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const KIND_ICONS: Record<WorkflowNodeKind, typeof Zap> = {
  trigger: Zap,
  send_whatsapp: MessageSquare,
  send_email: Mail,
  send_sms: Smartphone,
  update_customer: UserCog,
  add_tag: Tag,
  create_ticket: Ticket,
  notify_owner: Bell,
  google_sheets_row: Table2,
  create_shipment: Truck,
  http_request: Globe,
  generate_coupon: Percent,
  request_feedback: Star,
  delay: Clock,
  condition: GitBranch,
};

const PALETTE_GROUPS = [
  "Messaging",
  "CRM",
  "Commerce",
  "Integrations",
  "Logic",
] as const;

function nodePreview(data: WorkflowNodeData): string {
  const cfg = data.config;
  switch (data.kind) {
    case "trigger":
      return data.triggerType
        ? TRIGGER_META_MAP[data.triggerType]?.label ?? data.triggerType
        : "Select trigger event";
    case "send_whatsapp":
      return String(cfg.templateName || cfg.message || "Configure message");
    case "send_email":
      return String(cfg.subject || "Configure email");
    case "send_sms":
      return String(cfg.body || "Configure SMS");
    case "add_tag":
      return `Tag: ${String(cfg.tag || "—")}`;
    case "update_customer":
      return `${String(cfg.field || "field")} = ${String(cfg.value || "—")}`;
    case "delay":
      return `Wait ${String(cfg.amount || 1)} ${String(cfg.unit || "hours")}`;
    case "condition":
      return `${String(cfg.field || "field")} ${String(cfg.operator || "")} ${String(cfg.value || "")}`;
    case "generate_coupon":
      return `${String(cfg.prefix || "ELC")} · ${String(cfg.value || 10)}${cfg.discountType === "flat" ? " INR" : "%"}`;
    case "http_request":
      return `${String(cfg.method || "POST")} ${String(cfg.url || "https://...")}`;
    case "google_sheets_row":
      return String(cfg.sheetName || "Spreadsheet row");
    case "create_shipment":
      return `${String(cfg.courier || "Shiprocket")} (${String(cfg.service || "Standard")})`;
    case "create_ticket":
      return `Priority: ${String(cfg.priority || "high")}`;
    case "notify_owner":
      return String(cfg.message || "Internal alert");
    case "request_feedback":
      return `Channel: ${String(cfg.channel || "whatsapp")}`;
  }
}

function WorkflowNodeCard({ data, selected }: NodeProps<Node<WorkflowNodeData>>) {
  const Icon = KIND_ICONS[data.kind] ?? Zap;
  const isTrigger = data.kind === "trigger";
  const isCondition = data.kind === "condition";

  return (
    <div
      className={cn(
        "w-[228px] rounded-lg border bg-card text-left transition-colors",
        selected
          ? "border-foreground ring-1 ring-foreground"
          : "border-border hover:border-foreground/40",
      )}
    >
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Top}
          className="!h-2.5 !w-2.5 !border-2 !border-card !bg-zinc-500"
        />
      )}

      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <div
          className={cn(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded border",
            isTrigger
              ? "border-emerald-200 bg-emerald-50 text-status-good dark:border-emerald-900/60 dark:bg-emerald-950/40"
              : isCondition
                ? "border-amber-200 bg-amber-50 text-status-warning dark:border-amber-900/60 dark:bg-amber-950/40"
                : "border-border bg-muted text-foreground",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-semibold text-foreground">
            {data.label}
          </p>
          <p className="text-[10.5px] capitalize text-muted-foreground">
            {data.kind.replace(/_/g, " ")}
          </p>
        </div>
      </div>

      <div className="px-3 py-2">
        <p className="truncate text-[11.5px] text-muted-foreground">
          {nodePreview(data)}
        </p>
      </div>

      {isCondition ? (
        <div className="relative flex items-center justify-between border-t border-border px-4 py-1 text-[10.5px] font-medium">
          <span className="text-status-good">Yes</span>
          <span className="text-status-critical">No</span>
          <Handle
            id="yes"
            type="source"
            position={Position.Bottom}
            style={{ left: "26%" }}
            className="!h-2.5 !w-2.5 !border-2 !border-card !bg-status-good"
          />
          <Handle
            id="no"
            type="source"
            position={Position.Bottom}
            style={{ left: "74%" }}
            className="!h-2.5 !w-2.5 !border-2 !border-card !bg-status-critical"
          />
        </div>
      ) : (
        <Handle
          type="source"
          position={Position.Bottom}
          className="!h-2.5 !w-2.5 !border-2 !border-card !bg-zinc-500"
        />
      )}
    </div>
  );
}

const NODE_TYPES = { workflowNode: WorkflowNodeCard };

function applyDagreLayout(
  nodes: Node<WorkflowNodeData>[],
  edges: Edge[],
): Node<WorkflowNodeData>[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", nodesep: 60, ranksep: 72 });
  nodes.forEach((n) => g.setNode(n.id, { width: 228, height: 100 }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return nodes.map((n) => {
    const pos = g.node(n.id);
    return {
      ...n,
      position: { x: pos.x - 114, y: pos.y - 50 },
    };
  });
}

function toRfNodes(nodes: WorkflowNode[]): Node<WorkflowNodeData>[] {
  return nodes.map((n) => ({
    id: n.id,
    type: "workflowNode",
    position: n.position,
    data: n.data,
  }));
}

function toRfEdges(edges: WorkflowEdge[]): Edge[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle ?? undefined,
    label: e.label,
    style: { stroke: "var(--muted-foreground)", strokeWidth: 1.5 },
  }));
}

function serializeGraph(
  nodes: Node<WorkflowNodeData>[],
  edges: Edge[],
): WorkflowGraph {
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      type: "workflowNode",
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
      data: n.data,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? null,
      label: typeof e.label === "string" ? e.label : undefined,
    })),
  };
}

interface BuilderProps {
  initialWorkflow: EcWorkflow;
  isNew?: boolean;
}

function WorkflowBuilderInner({ initialWorkflow, isNew = false }: BuilderProps) {
  const router = useRouter();
  const { isDemo, saveWorkflow, runWorkflowDemo } = useDemo();
  const { screenToFlowPosition, fitView } = useReactFlow();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [wfId] = useState(initialWorkflow.id);
  const [name, setName] = useState(initialWorkflow.name);
  const [description, setDescription] = useState(initialWorkflow.description);
  const [status, setStatus] = useState<WorkflowStatus>(initialWorkflow.status);
  const [requiresOptIn, setRequiresOptIn] = useState(initialWorkflow.requiresOptIn);
  const [scheduleCron, setScheduleCron] = useState(initialWorkflow.scheduleCron ?? "");
  const [retryPolicy, setRetryPolicy] = useState<WorkflowRetryPolicy>(
    initialWorkflow.retryPolicy,
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<WorkflowNodeData>>(
    toRfNodes(initialWorkflow.graph.nodes),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(
    toRfEdges(initialWorkflow.graph.edges),
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialWorkflow.graph.nodes[0]?.id ?? null,
  );
  const [inspectorTab, setInspectorTab] = useState<"config" | "validate" | "test">("config");
  const [testConsent, setTestConsent] = useState<"opted_in" | "opted_out">("opted_in");
  const [failNodeId, setFailNodeId] = useState<string>("none");
  const [lastTestRun, setLastTestRun] = useState<EcWorkflowRun | null>(null);
  const [saving, setSaving] = useState(false);

  // Undo / Redo history
  const [history, setHistory] = useState<WorkflowGraph[]>([initialWorkflow.graph]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const pushHistory = useCallback(
    (nextNodes: Node<WorkflowNodeData>[], nextEdges: Edge[]) => {
      const snap = serializeGraph(nextNodes, nextEdges);
      setHistory((prev) => [...prev.slice(0, historyIdx + 1), snap].slice(-30));
      setHistoryIdx((idx) => Math.min(29, idx + 1));
    },
    [historyIdx],
  );

  const undo = useCallback(() => {
    if (historyIdx <= 0) return;
    const target = history[historyIdx - 1];
    setHistoryIdx(historyIdx - 1);
    setNodes(toRfNodes(target.nodes));
    setEdges(toRfEdges(target.edges));
  }, [history, historyIdx, setNodes, setEdges]);

  const redo = useCallback(() => {
    if (historyIdx >= history.length - 1) return;
    const target = history[historyIdx + 1];
    setHistoryIdx(historyIdx + 1);
    setNodes(toRfNodes(target.nodes));
    setEdges(toRfEdges(target.edges));
  }, [history, historyIdx, setNodes, setEdges]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const graph = useMemo(() => serializeGraph(nodes, edges), [nodes, edges]);
  const validation = useMemo(
    () => validateWorkflowGraph(graph, requiresOptIn),
    [graph, requiresOptIn],
  );
  const errorCount = validation.issues.filter((i) => i.level === "error").length;

  const triggerNode = nodes.find((n) => n.data.kind === "trigger");
  const triggerType: WorkflowTriggerType =
    triggerNode?.data.triggerType ?? initialWorkflow.triggerType;

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  const onConnect = useCallback(
    (conn: Connection) => {
      const label =
        conn.sourceHandle === "yes"
          ? "Yes"
          : conn.sourceHandle === "no"
            ? "No"
            : undefined;
      setEdges((eds) => {
        const next = addEdge(
          {
            ...conn,
            label,
            style: { stroke: "var(--muted-foreground)", strokeWidth: 1.5 },
          },
          eds,
        );
        pushHistory(nodes, next);
        return next;
      });
    },
    [nodes, setEdges, pushHistory],
  );

  const addPaletteNode = useCallback(
    (item: NodePaletteItem, position?: { x: number; y: number }) => {
      const id = `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      const fallbackPos = (() => {
        const last = nodes[nodes.length - 1];
        return last
          ? { x: last.position.x, y: last.position.y + 135 }
          : { x: 250, y: 180 };
      })();
      const newNode: Node<WorkflowNodeData> = {
        id,
        type: "workflowNode",
        position: position ?? fallbackPos,
        data: {
          label: item.label,
          kind: item.kind,
          description: item.description,
          config: structuredClone(item.defaultConfig),
        },
      };
      setNodes((prev) => {
        const next = [...prev, newNode];
        pushHistory(next, edges);
        return next;
      });
      setSelectedNodeId(id);
      setInspectorTab("config");
    },
    [nodes, edges, setNodes, pushHistory],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const kind = e.dataTransfer.getData("application/elcolonia-node");
      const item = WORKFLOW_NODE_PALETTE.find((p) => p.kind === kind);
      if (!item) return;
      const pos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      addPaletteNode(item, pos);
    },
    [screenToFlowPosition, addPaletteNode],
  );

  const updateSelectedData = (patch: Partial<WorkflowNodeData>) => {
    if (!selectedNodeId) return;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedNodeId ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    );
  };

  const updateSelectedConfig = (key: string, value: unknown) => {
    if (!selectedNode) return;
    updateSelectedData({
      config: { ...selectedNode.data.config, [key]: value },
    });
  };

  const appendVariable = (key: string, token: string) => {
    if (!selectedNode) return;
    const cur = String(selectedNode.data.config[key] ?? "");
    updateSelectedConfig(key, cur ? `${cur} ${token}` : token);
  };

  const deleteSelectedNode = () => {
    if (!selectedNode || selectedNode.data.kind === "trigger") return;
    const nextNodes = nodes.filter((n) => n.id !== selectedNode.id);
    const nextEdges = edges.filter(
      (e) => e.source !== selectedNode.id && e.target !== selectedNode.id,
    );
    setNodes(nextNodes);
    setEdges(nextEdges);
    setSelectedNodeId(nextNodes[0]?.id ?? null);
    pushHistory(nextNodes, nextEdges);
  };

  const handleAutoLayout = () => {
    const laidOut = applyDagreLayout(nodes, edges);
    setNodes(laidOut);
    pushHistory(laidOut, edges);
    setTimeout(() => fitView({ padding: 0.2 }), 40);
  };

  const persist = async (targetStatus: WorkflowStatus): Promise<boolean> => {
    if (targetStatus === "active" && !validation.valid) {
      setInspectorTab("validate");
      toast.error(`Fix ${errorCount} validation error(s) before activating.`);
      return false;
    }

    const wf: EcWorkflow = {
      ...initialWorkflow,
      id: wfId,
      name: name.trim() || "Untitled workflow",
      description: description.trim(),
      status: targetStatus,
      triggerType,
      requiresOptIn,
      scheduleCron: scheduleCron.trim() || null,
      retryPolicy,
      graph,
      updatedAt: new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (isDemo) {
        saveWorkflow(wf);
        setStatus(targetStatus);
        toast.success(
          targetStatus === "active"
            ? "Workflow activated in Demo Mode."
            : "Workflow saved as draft.",
        );
        if (isNew) {
          router.replace(`/automations/${encodeURIComponent(wf.id)}/edit`);
        }
        return true;
      }

      const url = isNew ? "/api/workflows" : `/api/workflows/${encodeURIComponent(wfId)}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(wf),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; workflow?: { id: string } };
      if (!res.ok) throw new Error(body.error ?? "Failed to save workflow.");
      setStatus(targetStatus);
      toast.success(targetStatus === "active" ? "Workflow activated." : "Workflow saved.");
      if (isNew && body.workflow?.id) {
        router.replace(`/automations/${encodeURIComponent(body.workflow.id)}/edit`);
      }
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save workflow.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleRunTest = () => {
    const basePayload = structuredClone(
      TRIGGER_META_MAP[triggerType]?.samplePayload ?? {},
    );
    const customer =
      basePayload.customer && typeof basePayload.customer === "object"
        ? (basePayload.customer as Record<string, unknown>)
        : {};
    customer.consent = testConsent;
    basePayload.customer = customer;

    const wf: EcWorkflow = {
      ...initialWorkflow,
      id: wfId,
      name: name.trim() || "Untitled workflow",
      description,
      status,
      triggerType,
      requiresOptIn,
      scheduleCron: scheduleCron || null,
      retryPolicy,
      graph,
    };

    const failId = failNodeId === "none" ? undefined : failNodeId;
    if (isDemo && !isNew) {
      const savedRun = runWorkflowDemo(wf.id, basePayload, {
        simulateFailureNodeId: failId,
      });
      if (savedRun) {
        setLastTestRun(savedRun);
        setInspectorTab("test");
        return;
      }
    }

    const dryRun = executeWorkflowGraph({
      workflow: wf,
      payload: basePayload,
      mode: "demo",
      triggeredBy: "Builder Dry-Run",
      simulateFailureNodeId: failId,
    });
    setLastTestRun(dryRun);
    setInspectorTab("test");
    toast.info(`Dry-run completed (${dryRun.status}). No external actions sent.`);
  };

  return (
    <div className="-mx-4 -my-5 flex h-[calc(100vh-80px)] min-h-[600px] flex-col bg-background lg:-mx-6">
      {/* Top Toolbar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/automations"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Back to automations"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Workflow name"
            className="h-8 w-52 text-[13.5px] font-semibold sm:w-64"
          />
          <span className="hidden rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground sm:inline-flex">
            {status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={historyIdx <= 0}
            onClick={undo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={historyIdx >= history.length - 1}
            onClick={redo}
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            onClick={handleAutoLayout}
            title="Auto-arrange nodes"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Auto layout</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            onClick={() => setInspectorTab("validate")}
          >
            {errorCount > 0 ? (
              <AlertCircle className="h-3.5 w-3.5 text-status-critical" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-status-good" />
            )}
            <span className="hidden sm:inline">
              Validate{errorCount > 0 ? ` (${errorCount})` : ""}
            </span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            onClick={handleRunTest}
          >
            <Play className="h-3.5 w-3.5" />
            Test
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            disabled={saving}
            onClick={() => persist("draft")}
          >
            <Save className="h-3.5 w-3.5" />
            Save draft
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8"
            disabled={saving}
            onClick={() => persist(status === "active" ? "paused" : "active")}
          >
            {status === "active" ? "Pause" : "Activate"}
          </Button>
        </div>
      </header>

      {/* Main 3-Pane Builder Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Node Palette */}
        <aside className="hidden w-[224px] shrink-0 flex-col border-r border-border bg-card md:flex">
          <div className="border-b border-border px-3 py-2">
            <p className="text-[12px] font-semibold text-foreground">Add step</p>
            <p className="text-[11px] text-muted-foreground">Drag to canvas or click</p>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-3">
            {PALETTE_GROUPS.map((group) => (
              <div key={group}>
                <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                  {group}
                </p>
                <div className="space-y-1">
                  {WORKFLOW_NODE_PALETTE.filter((n) => n.category === group).map((item) => {
                    const Icon = KIND_ICONS[item.kind];
                    const tier = WORKFLOW_NODE_COST_TIER[item.kind];
                    const tierMeta = COST_TIER_META[tier];
                    return (
                      <button
                        key={item.kind}
                        type="button"
                        draggable
                        title={tierMeta.description}
                        onDragStart={(e) =>
                          e.dataTransfer.setData("application/elcolonia-node", item.kind)
                        }
                        onClick={() => addPaletteNode(item)}
                        className="flex w-full cursor-grab items-center justify-between gap-1.5 rounded-md border border-border bg-background px-2 py-1.5 text-left text-[12px] text-foreground transition-colors hover:border-foreground/30 hover:bg-muted active:cursor-grabbing"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span
                          className={cn(
                            "shrink-0 rounded px-1 py-0.5 text-[9.5px] font-medium",
                            tier === "free_internal"
                              ? "bg-muted text-muted-foreground"
                              : tier === "free_tier_limited"
                                ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                                : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
                          )}
                        >
                          {tierMeta.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Center React Flow Canvas */}
        <div
          ref={wrapperRef}
          className="relative min-w-0 flex-1"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={NODE_TYPES}
            onNodeClick={(_, node) => {
              setSelectedNodeId(node.id);
              setInspectorTab("config");
            }}
            onNodeDragStop={() => pushHistory(nodes, edges)}
            fitView
            deleteKeyCode={["Backspace", "Delete"]}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={18}
              size={1}
              color="var(--border)"
            />
            <Controls showInteractive={false} />
            <MiniMap
              pannable
              zoomable
              className="!border !border-border !bg-card"
              nodeColor="var(--muted-foreground)"
            />
          </ReactFlow>
        </div>

        {/* Right Inspector Panel */}
        <aside className="flex w-[290px] shrink-0 flex-col border-l border-border bg-card lg:w-[320px]">
          <div className="flex border-b border-border text-[12.5px]">
            {(
              [
                ["config", "Configure"],
                ["validate", `Validate (${validation.issues.length})`],
                ["test", "Test"],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setInspectorTab(t)}
                className={cn(
                  "flex-1 border-b-2 py-2.5 font-medium transition-colors",
                  inspectorTab === t
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-[13px]">
            {inspectorTab === "config" && (
              <div className="space-y-4">
                {selectedNode ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {selectedNode.data.kind.replace(/_/g, " ")}
                      </p>
                      {selectedNode.data.kind !== "trigger" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-status-critical"
                          onClick={deleteSelectedNode}
                          title="Delete node"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="node-label">Step label</Label>
                      <Input
                        id="node-label"
                        value={selectedNode.data.label}
                        onChange={(e) => updateSelectedData({ label: e.target.value })}
                      />
                    </div>

                    {selectedNode.data.kind === "trigger" && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <Label>Trigger event</Label>
                          <Select
                            value={selectedNode.data.triggerType ?? "manual"}
                            onValueChange={(v) =>
                              v &&
                              updateSelectedData({
                                triggerType: v as WorkflowTriggerType,
                                label:
                                  TRIGGER_META_MAP[v as WorkflowTriggerType]?.label ?? v,
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {WORKFLOW_TRIGGERS.map((t) => (
                                <SelectItem key={t.type} value={t.type}>
                                  {t.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {selectedNode.data.triggerType === "scheduled" && (
                          <div className="space-y-1">
                            <Label htmlFor="wf-cron">Cron schedule (UTC)</Label>
                            <Input
                              id="wf-cron"
                              value={scheduleCron}
                              onChange={(e) => setScheduleCron(e.target.value)}
                              placeholder="0 9 * * *"
                            />
                          </div>
                        )}
                        {selectedNode.data.triggerType === "incoming_webhook" && (
                          <div className="space-y-1">
                            <Label>Webhook endpoint URL</Label>
                            <code className="block break-all rounded border border-border bg-muted/60 px-2.5 py-1.5 font-mono text-[11px]">
                              /api/workflows/webhook/{wfId}
                            </code>
                          </div>
                        )}
                        <div className="space-y-1">
                          <Label htmlFor="wf-desc">Description</Label>
                          <Textarea
                            id="wf-desc"
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                          />
                        </div>
                        <label className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-[12px]">
                          <span>Enforce opt-in consent</span>
                          <Switch
                            checked={requiresOptIn}
                            onCheckedChange={setRequiresOptIn}
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label htmlFor="wf-retries">Max retries</Label>
                            <Input
                              id="wf-retries"
                              type="number"
                              min={0}
                              max={5}
                              value={retryPolicy.maxRetries}
                              onChange={(e) =>
                                setRetryPolicy((p) => ({
                                  ...p,
                                  maxRetries: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                                }))
                              }
                            />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor="wf-backoff">Backoff (sec)</Label>
                            <Input
                              id="wf-backoff"
                              type="number"
                              min={5}
                              value={retryPolicy.backoffSeconds}
                              onChange={(e) =>
                                setRetryPolicy((p) => ({
                                  ...p,
                                  backoffSeconds: Math.max(5, Number(e.target.value) || 30),
                                }))
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {selectedNode.data.kind === "send_whatsapp" && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <Label>Template name</Label>
                          <Input
                            value={String(selectedNode.data.config.templateName ?? "")}
                            onChange={(e) =>
                              updateSelectedConfig("templateName", e.target.value)
                            }
                            placeholder="elc_order_confirmed"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Message preview / body</Label>
                          <Textarea
                            rows={4}
                            value={String(selectedNode.data.config.message ?? "")}
                            onChange={(e) =>
                              updateSelectedConfig("message", e.target.value)
                            }
                          />
                        </div>
                        <VariableChips onPick={(tok) => appendVariable("message", tok)} />
                      </div>
                    )}

                    {selectedNode.data.kind === "send_email" && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <Label>To</Label>
                          <Input
                            value={String(selectedNode.data.config.to ?? "")}
                            onChange={(e) => updateSelectedConfig("to", e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Subject</Label>
                          <Input
                            value={String(selectedNode.data.config.subject ?? "")}
                            onChange={(e) => updateSelectedConfig("subject", e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Body</Label>
                          <Textarea
                            rows={3}
                            value={String(selectedNode.data.config.body ?? "")}
                            onChange={(e) => updateSelectedConfig("body", e.target.value)}
                          />
                        </div>
                        <VariableChips onPick={(tok) => appendVariable("body", tok)} />
                      </div>
                    )}

                    {selectedNode.data.kind === "send_sms" && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <Label>Recipient</Label>
                          <Input
                            value={String(selectedNode.data.config.to ?? "")}
                            onChange={(e) => updateSelectedConfig("to", e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>SMS text</Label>
                          <Textarea
                            rows={3}
                            value={String(selectedNode.data.config.body ?? "")}
                            onChange={(e) => updateSelectedConfig("body", e.target.value)}
                          />
                        </div>
                        <VariableChips onPick={(tok) => appendVariable("body", tok)} />
                      </div>
                    )}

                    {selectedNode.data.kind === "condition" && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <Label>Field path</Label>
                          <Input
                            value={String(selectedNode.data.config.field ?? "")}
                            onChange={(e) => updateSelectedConfig("field", e.target.value)}
                            placeholder="order.total"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Operator</Label>
                          <Select
                            value={String(selectedNode.data.config.operator ?? "equals")}
                            onValueChange={(v) => updateSelectedConfig("operator", v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="equals">equals</SelectItem>
                              <SelectItem value="not_equals">not equals</SelectItem>
                              <SelectItem value="contains">contains</SelectItem>
                              <SelectItem value="gt">greater than (&gt;)</SelectItem>
                              <SelectItem value="lt">less than (&lt;)</SelectItem>
                              <SelectItem value="exists">exists</SelectItem>
                              <SelectItem value="opted_in">is opted in</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>Value</Label>
                          <Input
                            value={String(selectedNode.data.config.value ?? "")}
                            onChange={(e) => updateSelectedConfig("value", e.target.value)}
                            placeholder="2000"
                          />
                        </div>
                      </div>
                    )}

                    {selectedNode.data.kind === "delay" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label>Amount</Label>
                          <Input
                            type="number"
                            min={1}
                            value={Number(selectedNode.data.config.amount ?? 1)}
                            onChange={(e) =>
                              updateSelectedConfig("amount", Number(e.target.value) || 1)
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Unit</Label>
                          <Select
                            value={String(selectedNode.data.config.unit ?? "hours")}
                            onValueChange={(v) => updateSelectedConfig("unit", v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="minutes">Minutes</SelectItem>
                              <SelectItem value="hours">Hours</SelectItem>
                              <SelectItem value="days">Days</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    {selectedNode.data.kind === "http_request" && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <Label>HTTP Method</Label>
                          <Select
                            value={String(selectedNode.data.config.method ?? "POST")}
                            onValueChange={(v) => updateSelectedConfig("method", v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="POST">POST</SelectItem>
                              <SelectItem value="GET">GET</SelectItem>
                              <SelectItem value="PUT">PUT</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>HTTPS URL</Label>
                          <Input
                            value={String(selectedNode.data.config.url ?? "")}
                            onChange={(e) => updateSelectedConfig("url", e.target.value)}
                            placeholder="https://example.com/webhook"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>JSON Body</Label>
                          <Textarea
                            rows={3}
                            className="font-mono text-[12px]"
                            value={String(selectedNode.data.config.body ?? "")}
                            onChange={(e) => updateSelectedConfig("body", e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    {selectedNode.data.kind === "add_tag" && (
                      <div className="space-y-1">
                        <Label>Tag name</Label>
                        <Input
                          value={String(selectedNode.data.config.tag ?? "")}
                          onChange={(e) => updateSelectedConfig("tag", e.target.value)}
                        />
                      </div>
                    )}

                    {selectedNode.data.kind === "update_customer" && (
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <Label>Customer field</Label>
                          <Input
                            value={String(selectedNode.data.config.field ?? "")}
                            onChange={(e) => updateSelectedConfig("field", e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>New value</Label>
                          <Input
                            value={String(selectedNode.data.config.value ?? "")}
                            onChange={(e) => updateSelectedConfig("value", e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    {selectedNode.data.kind === "generate_coupon" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label>Prefix</Label>
                          <Input
                            value={String(selectedNode.data.config.prefix ?? "ELC")}
                            onChange={(e) => updateSelectedConfig("prefix", e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Value</Label>
                          <Input
                            type="number"
                            min={1}
                            value={Number(selectedNode.data.config.value ?? 10)}
                            onChange={(e) =>
                              updateSelectedConfig("value", Number(e.target.value) || 10)
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Type</Label>
                          <Select
                            value={String(selectedNode.data.config.discountType ?? "percent")}
                            onValueChange={(v) => updateSelectedConfig("discountType", v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="percent">Percent (%)</SelectItem>
                              <SelectItem value="flat">Flat (INR)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>Min order (INR)</Label>
                          <Input
                            type="number"
                            min={0}
                            value={Number(selectedNode.data.config.minOrderInr ?? 0)}
                            onChange={(e) =>
                              updateSelectedConfig("minOrderInr", Number(e.target.value) || 0)
                            }
                          />
                        </div>
                      </div>
                    )}

                    {(selectedNode.data.kind === "notify_owner" ||
                      selectedNode.data.kind === "create_ticket" ||
                      selectedNode.data.kind === "google_sheets_row" ||
                      selectedNode.data.kind === "create_shipment" ||
                      selectedNode.data.kind === "request_feedback") && (
                      <div className="space-y-2">
                        {Object.entries(selectedNode.data.config).map(([k, v]) => (
                          <div key={k} className="space-y-1">
                            <Label className="capitalize">{k.replace(/([A-Z])/g, " $1")}</Label>
                            <Input
                              value={String(v ?? "")}
                              onChange={(e) => updateSelectedConfig(k, e.target.value)}
                            />
                          </div>
                        ))}
                        <VariableChips
                          onPick={(tok) =>
                            appendVariable(
                              selectedNode.data.kind === "google_sheets_row"
                                ? "values"
                                : selectedNode.data.kind === "create_ticket"
                                  ? "subject"
                                  : "message",
                              tok,
                            )
                          }
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-[12.5px] text-muted-foreground">
                    Click any node on the canvas to configure it.
                  </p>
                )}
              </div>
            )}

            {inspectorTab === "validate" && (
              <div className="space-y-2.5">
                {validation.issues.length === 0 ? (
                  <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-[12.5px] text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Workflow passed all validation checks and is ready to activate.</span>
                  </div>
                ) : (
                  validation.issues.map((issue, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (issue.nodeId) {
                          setSelectedNodeId(issue.nodeId);
                          setInspectorTab("config");
                        }
                      }}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-md border p-2.5 text-left text-[12px]",
                        issue.level === "error"
                          ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                          : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
                      )}
                    >
                      {issue.level === "error" ? (
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{issue.message}</span>
                    </button>
                  ))
                )}
              </div>
            )}

            {inspectorTab === "test" && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>Sample customer consent</Label>
                  <Select
                    value={testConsent}
                    onValueChange={(v) => setTestConsent(v as "opted_in" | "opted_out")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="opted_in">Opted in</SelectItem>
                      <SelectItem value="opted_out">Opted out (tests consent block)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Simulate failure on step (optional)</Label>
                  <Select
                    value={failNodeId}
                    onValueChange={(v) => setFailNodeId(v ?? "none")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {nodes
                        .filter((n) => n.data.kind !== "trigger")
                        .map((n) => (
                          <SelectItem key={n.id} value={n.id}>
                            {n.data.label}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="button" size="sm" className="w-full" onClick={handleRunTest}>
                  <Play className="h-3.5 w-3.5" />
                  Run simulation
                </Button>

                {lastTestRun && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-[12px] font-semibold text-foreground">
                      Result:{" "}
                      <span className="capitalize">
                        {lastTestRun.status.replace("_", " ")}
                      </span>{" "}
                      ({lastTestRun.durationMs}ms)
                    </p>
                    {lastTestRun.stepLogs.map((s, i) => (
                      <div key={i} className="rounded border border-border bg-muted/40 p-2 text-[11.5px]">
                        <p className="font-medium text-foreground">{s.nodeLabel}</p>
                        <p className="mt-0.5 text-muted-foreground">{s.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function VariableChips({ onPick }: { onPick: (token: string) => void }) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] text-muted-foreground">Insert variable:</p>
      <div className="flex flex-wrap gap-1">
        {TEMPLATE_VARIABLES.slice(0, 8).map((v) => (
          <button
            key={v.token}
            type="button"
            onClick={() => onPick(v.token)}
            className="rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10.5px] text-foreground hover:bg-muted"
          >
            {v.token}
          </button>
        ))}
      </div>
    </div>
  );
}

export function WorkflowBuilder(props: BuilderProps) {
  return (
    <ReactFlowProvider>
      <WorkflowBuilderInner {...props} />
    </ReactFlowProvider>
  );
}
