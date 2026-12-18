"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Copy,
  FileText,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  RotateCw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { WORKFLOW_TEMPLATES } from "@/lib/workflows/templates";
import { TRIGGER_META_MAP } from "@/lib/workflows/types";
import type {
  EcWorkflow,
  EcWorkflowRun,
  WorkflowRunStatus,
  WorkflowStatus,
} from "@/lib/workflows/types";
import { ConfirmDialog } from "./confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type HubTab = "workflows" | "templates" | "history";
type StatusFilter = "all" | WorkflowStatus | "failed";
type RunFilter = "all" | WorkflowRunStatus;

function formatDateTime(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function WorkflowStatusPill({ status }: { status: WorkflowStatus }) {
  const styles: Record<WorkflowStatus, { label: string; dot: string; cls: string }> = {
    active: {
      label: "Active",
      dot: "bg-status-good",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    draft: {
      label: "Draft",
      dot: "bg-zinc-400",
      cls: "border-border bg-muted text-muted-foreground",
    },
    paused: {
      label: "Paused",
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    disabled: {
      label: "Disabled",
      dot: "bg-zinc-400",
      cls: "border-border bg-card text-muted-foreground",
    },
  };
  const info = styles[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11.5px] font-medium", info.cls)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", info.dot)} />
      {info.label}
    </span>
  );
}

export function RunStatusPill({ status }: { status: WorkflowRunStatus }) {
  const map: Record<WorkflowRunStatus, { label: string; cls: string }> = {
    success: {
      label: "Success",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    simulated: {
      label: "Simulated",
      cls: "border-border bg-muted text-foreground",
    },
    partial: {
      label: "Partial",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    failed: {
      label: "Failed",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    },
    skipped_consent: {
      label: "Consent skipped",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
  };
  const info = map[status];
  return (
    <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-[11.5px] font-medium", info.cls)}>
      {info.label}
    </span>
  );
}

function AutomationsHubInner({
  initialFilter,
  initialTab,
}: {
  initialFilter: StatusFilter;
  initialTab: HubTab;
}) {
  const router = useRouter();
  const {
    state,
    duplicateWorkflow,
    deleteWorkflow,
    setWorkflowStatus,
    runWorkflowDemo,
  } = useDemo();

  const [tab, setTab] = useState<HubTab>(initialTab);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialFilter);
  const [tplCategory, setTplCategory] = useState<string>("all");
  const [runFilter, setRunFilter] = useState<RunFilter>("all");
  const [pendingDelete, setPendingDelete] = useState<EcWorkflow | null>(null);
  const [selectedRun, setSelectedRun] = useState<EcWorkflowRun | null>(null);
  const [runtime, setRuntime] = useState<{
    queueBackend: string;
    valkey?: { reachable: boolean; configured: boolean };
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/automation/runtime-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setRuntime(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const workflows = state.workflows;
  const runs = state.workflowRuns;

  const summary = useMemo(() => {
    const active = workflows.filter((w) => w.status === "active").length;
    const totalExec = workflows.reduce((s, w) => s + w.executionCount, 0);
    const totalSucc = workflows.reduce((s, w) => s + w.successCount, 0);
    const failedWfs = workflows.filter((w) => w.failedCount > 0).length;
    return {
      active,
      totalExec,
      successRate: totalExec > 0 ? Math.round((totalSucc / totalExec) * 100) : 100,
      failedWfs,
    };
  }, [workflows]);

  const filteredWorkflows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workflows.filter((w) => {
      if (statusFilter === "failed" && w.failedCount === 0) return false;
      if (statusFilter !== "all" && statusFilter !== "failed" && w.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        (TRIGGER_META_MAP[w.triggerType]?.label ?? w.triggerType).toLowerCase().includes(q)
      );
    });
  }, [workflows, query, statusFilter]);

  const filteredTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORKFLOW_TEMPLATES.filter((t) => {
      if (tplCategory !== "all" && t.category !== tplCategory) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [query, tplCategory]);

  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      if (runFilter !== "all" && r.status !== runFilter) return false;
      if (!query.trim()) return true;
      return r.workflowName.toLowerCase().includes(query.trim().toLowerCase());
    });
  }, [runs, runFilter, query]);

  const handleManualRun = (w: EcWorkflow) => {
    const sample = TRIGGER_META_MAP[w.triggerType]?.samplePayload ?? {};
    const run = runWorkflowDemo(w.id, sample);
    if (!run) return;
    if (run.status === "failed") {
      toast.error(`"${w.name}" run failed: ${run.errorMessage ?? "Check logs"}`);
    } else {
      toast.success(`Simulated "${w.name}" (${run.stepLogs.length} steps). View in Execution history.`);
    }
    setSelectedRun(run);
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      {/* Header + prominent Create Automation button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Automations
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Visual drag-and-drop workflows for orders, cart recovery, messaging, and alerts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTab("templates")}
          >
            Browse templates ({WORKFLOW_TEMPLATES.length})
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => router.push("/automations/new")}
          >
            <Plus className="h-3.5 w-3.5" />
            Create automation
          </Button>
        </div>
      </div>

      {/* Open-source Engine & Cost Transparency Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-2 text-[12px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-status-good" />
          <span className="font-medium text-foreground">
            Open-source stack:
          </span>
          <span>React Flow (MIT) · BullMQ + ioredis (MIT) · Valkey 8 (BSD-3-Clause) · Postgres</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-border bg-muted px-1.5 py-0.5 font-medium text-foreground">
            {runtime?.queueBackend === "bullmq+valkey"
              ? "Queue: BullMQ + Valkey live"
              : runtime?.queueBackend === "db_cron_fallback"
                ? "Queue: Postgres cron fallback"
                : "Queue: Demo simulator"}
          </span>
          <span className="hidden sm:inline">
            Internal steps free · External APIs metered separately
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-3.5">
          <p className="text-[12px] font-medium text-muted-foreground">Active workflows</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-foreground">
            {summary.active}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3.5">
          <p className="text-[12px] font-medium text-muted-foreground">Total executions</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-foreground">
            {summary.totalExec}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3.5">
          <p className="text-[12px] font-medium text-muted-foreground">Success rate</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-foreground">
            {summary.successRate}%
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3.5">
          <p className="text-[12px] font-medium text-muted-foreground">Workflows with failures</p>
          <p className={cn("mt-1 text-[22px] font-semibold tabular-nums", summary.failedWfs > 0 ? "text-status-critical" : "text-foreground")}>
            {summary.failedWfs}
          </p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="inline-flex rounded-md border border-border bg-card p-0.5 text-[12.5px]">
          {(
            [
              { id: "workflows", label: `Workflows (${workflows.length})` },
              { id: "templates", label: `Templates (${WORKFLOW_TEMPLATES.length})` },
              { id: "history", label: `Execution history (${runs.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "rounded px-3 py-1 font-medium transition-colors",
                tab === item.id
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === "templates" ? "Search templates…" : "Search workflows…"
            }
            className="h-8 pl-8 text-[13px]"
          />
        </div>
      </div>

      {/* WORKFLOWS TAB */}
      {tab === "workflows" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ["all", "All"],
                ["active", "Active"],
                ["draft", "Draft"],
                ["paused", "Paused"],
                ["disabled", "Disabled"],
                ["failed", `Failed (${summary.failedWfs})`],
              ] as Array<[StatusFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStatusFilter(id)}
                className={cn(
                  "rounded px-2.5 py-1 text-[12px] font-medium transition-colors",
                  statusFilter === id
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                    <th className="px-4 py-2.5">Workflow</th>
                    <th className="px-4 py-2.5">Trigger</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Last run</th>
                    <th className="px-4 py-2.5 text-right">Runs / Failed</th>
                    <th className="px-4 py-2.5 text-center">Active</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredWorkflows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                        No workflows match this filter.{" "}
                        <Link href="/automations/new" className="font-medium text-foreground underline">
                          Create one
                        </Link>
                      </td>
                    </tr>
                  ) : (
                    filteredWorkflows.map((w) => {
                      const trigLabel =
                        TRIGGER_META_MAP[w.triggerType]?.label ?? w.triggerType;
                      return (
                        <tr key={w.id} className="hover:bg-muted/40">
                          <td className="px-4 py-2.5">
                            <Link
                              href={`/automations/${encodeURIComponent(w.id)}/edit`}
                              className="font-medium text-foreground hover:underline"
                            >
                              {w.name}
                            </Link>
                            <p className="text-[11.5px] text-muted-foreground capitalize">
                              {w.category} · {w.graph.nodes.length} nodes
                            </p>
                          </td>
                          <td className="px-4 py-2.5 text-[12.5px] text-muted-foreground">
                            {trigLabel}
                          </td>
                          <td className="px-4 py-2.5">
                            <WorkflowStatusPill status={w.status} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-[12.5px] text-muted-foreground">
                            {formatDateTime(w.lastRunAt)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-[12.5px]">
                            <span className="text-foreground">{w.executionCount}</span>
                            {w.failedCount > 0 && (
                              <span className="ml-1.5 text-status-critical">
                                ({w.failedCount} failed)
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <Switch
                              checked={w.status === "active"}
                              onCheckedChange={(checked) => {
                                setWorkflowStatus(w.id, checked ? "active" : "paused");
                                toast.success(
                                  `${w.name} ${checked ? "activated" : "paused"}.`,
                                );
                              }}
                              aria-label={`Toggle ${w.name}`}
                            />
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-[12px]"
                                onClick={() => handleManualRun(w)}
                              >
                                <Play className="h-3 w-3" />
                                Run
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  aria-label={`Actions for ${w.name}`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() =>
                                      router.push(`/automations/${encodeURIComponent(w.id)}/edit`)
                                    }
                                  >
                                    <Pencil className="size-3.5" />
                                    Edit in builder
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() =>
                                      router.push(`/automations/${encodeURIComponent(w.id)}/logs`)
                                    }
                                  >
                                    <FileText className="size-3.5" />
                                    View logs
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      const copy = duplicateWorkflow(w.id);
                                      if (copy) toast.success(`Duplicated as "${copy.name}".`);
                                    }}
                                  >
                                    <Copy className="size-3.5" />
                                    Duplicate
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setWorkflowStatus(w.id, "disabled");
                                      toast.info(`"${w.name}" disabled.`);
                                    }}
                                  >
                                    Disable workflow
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setPendingDelete(w)}
                                  >
                                    <Trash2 className="size-3.5" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TEMPLATES TAB */}
      {tab === "templates" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1">
            {(["all", "acquisition", "orders", "recovery", "retention", "operations"] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTplCategory(cat)}
                  className={cn(
                    "rounded px-2.5 py-1 text-[12px] font-medium capitalize transition-colors",
                    tplCategory === cat
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {cat}
                </button>
              ),
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.slug}
                className="flex flex-col justify-between rounded-lg border border-border bg-card p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                      {tpl.category}
                    </span>
                    <span className="text-[11.5px] text-muted-foreground tabular-nums">
                      {tpl.graph.nodes.length} nodes
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-[14px] font-semibold text-foreground">
                    {tpl.name}
                  </h2>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                    {tpl.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="truncate text-[11.5px] text-muted-foreground">
                    {TRIGGER_META_MAP[tpl.triggerType]?.label}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 shrink-0 text-[12px]"
                    onClick={() => router.push(`/automations/new?template=${tpl.slug}`)}
                  >
                    Use template
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EXECUTION HISTORY TAB */}
      {tab === "history" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1">
            {(["all", "simulated", "success", "partial", "failed", "skipped_consent"] as RunFilter[]).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRunFilter(f)}
                  className={cn(
                    "rounded px-2.5 py-1 text-[12px] font-medium capitalize transition-colors",
                    runFilter === f
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f.replace("_", " ")}
                </button>
              ),
            )}
          </div>
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                    <th className="px-4 py-2.5">Workflow</th>
                    <th className="px-4 py-2.5">Trigger</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Time</th>
                    <th className="px-4 py-2.5 text-right">Attempts</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRuns.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                        No execution logs match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRuns.map((run) => (
                      <tr
                        key={run.id}
                        onClick={() => setSelectedRun(run)}
                        className="cursor-pointer hover:bg-muted/40"
                      >
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-foreground">{run.workflowName}</p>
                          {run.errorMessage && (
                            <p className="max-w-md truncate text-[11.5px] text-status-critical">
                              {run.errorMessage}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-[12.5px] text-muted-foreground">
                          {TRIGGER_META_MAP[run.triggerType]?.label ?? run.triggerType}
                        </td>
                        <td className="px-4 py-2.5">
                          <RunStatusPill status={run.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-[12.5px] text-muted-foreground">
                          {formatDateTime(run.startedAt)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-foreground">
                          {run.attemptCount}
                        </td>
                        <td
                          className="px-4 py-2.5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {run.status === "failed" && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-[12px]"
                              onClick={() => {
                                const retry = runWorkflowDemo(run.workflowId, run.triggerPayload);
                                if (retry) {
                                  toast.info("Retry simulated in Demo Mode.");
                                  setSelectedRun(retry);
                                }
                              }}
                            >
                              <RotateCw className="h-3 w-3" />
                              Retry
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Run trace drawer */}
      <Sheet open={Boolean(selectedRun)} onOpenChange={(o) => !o && setSelectedRun(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selectedRun && (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle className="flex items-center gap-2 text-[16px] font-semibold">
                  <span>{selectedRun.workflowName}</span>
                  <RunStatusPill status={selectedRun.status} />
                </SheetTitle>
                <p className="text-[12px] text-muted-foreground">
                  {formatDateTime(selectedRun.startedAt)} · {selectedRun.durationMs}ms · Mode: {selectedRun.mode}
                </p>
              </SheetHeader>
              <div className="mt-4 space-y-4 text-[13px]">
                {selectedRun.errorMessage && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-3 text-[12.5px] text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                    {selectedRun.errorMessage}
                  </div>
                )}
                <div>
                  <p className="mb-2 text-[12px] font-semibold text-foreground">Step trace</p>
                  <ol className="space-y-2 border-l border-border pl-3">
                    {selectedRun.stepLogs.map((s, i) => (
                      <li key={`${s.nodeId}-${i}`} className="rounded border border-border bg-card p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground">{s.nodeLabel}</span>
                          <span className="text-[11px] uppercase text-muted-foreground">
                            {s.status.replace("_", " ")}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] text-muted-foreground">{s.message}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                          Attempts: {s.attempts} · {s.durationMs}ms
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="mb-1 text-[12px] font-semibold text-foreground">Trigger payload</p>
                  <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-[11.5px] text-foreground">
                    {JSON.stringify(selectedRun.triggerPayload, null, 2)}
                  </pre>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(o) => !o && setPendingDelete(null)}
        title={`Delete "${pendingDelete?.name}"?`}
        description="This removes the workflow and its execution history from your demo workspace."
        confirmLabel="Delete workflow"
        destructive
        onConfirm={() => {
          if (pendingDelete) {
            deleteWorkflow(pendingDelete.id);
            toast.success("Workflow deleted.");
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}

function AutomationsHubParams() {
  const searchParams = useSearchParams();
  const f = searchParams.get("filter");
  const initialFilter: StatusFilter =
    f === "failed" || f === "active" || f === "paused" || f === "draft" || f === "disabled"
      ? f
      : "all";
  const t = searchParams.get("tab");
  const initialTab: HubTab =
    t === "templates" || t === "history" ? t : "workflows";
  return (
    <AutomationsHubInner
      key={`${initialFilter}|${initialTab}`}
      initialFilter={initialFilter}
      initialTab={initialTab}
    />
  );
}

export function AutomationsView() {
  return (
    <Suspense
      fallback={
        <div className="h-[460px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <AutomationsHubParams />
    </Suspense>
  );
}

export { AutomationsView as AutomationsCommerceView };
