"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Edit2, Play, Search } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import type { EcAutomationGroup, EcAutomationWorkflow } from "@/lib/demo/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type FilterMode = "all" | "active" | "paused" | "failed" | EcAutomationGroup;

const GROUP_LABELS: Record<EcAutomationGroup, string> = {
  acquisition: "Acquisition",
  orders: "Orders",
  recovery: "Recovery",
  retention: "Retention",
};

function formatDate(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AutomationsViewInner({ initialFilter }: { initialFilter: FilterMode }) {
  const { state, toggleAutomation, updateAutomation, testAutomation } = useDemo();

  const [filter, setFilter] = useState<FilterMode>(initialFilter);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<EcAutomationWorkflow | null>(null);
  const [editDelay, setEditDelay] = useState("");
  const [editTpl, setEditTpl] = useState("");
  const [editOptIn, setEditOptIn] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.automations.filter((w) => {
      if (filter === "active" && !w.enabled) return false;
      if (filter === "paused" && w.enabled) return false;
      if (filter === "failed" && (w.failedCount ?? 0) === 0) return false;
      if (
        filter !== "all" &&
        filter !== "active" &&
        filter !== "paused" &&
        filter !== "failed" &&
        w.group !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.trigger.toLowerCase().includes(q) ||
        w.templateName.toLowerCase().includes(q)
      );
    });
  }, [state.automations, filter, query]);

  const openEdit = (w: EcAutomationWorkflow) => {
    setEditing(w);
    setEditDelay(w.delayLabel);
    setEditTpl(w.templateName);
    setEditOptIn(w.requiresOptIn);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateAutomation(editing.id, {
      delayLabel: editDelay.trim() || editing.delayLabel,
      templateName: editTpl.trim() || editing.templateName,
      requiresOptIn: editOptIn,
    });
    toast.success(`Updated "${editing.name}".`);
    setEditing(null);
  };

  const failedTotal = state.automations.filter((a) => (a.failedCount ?? 0) > 0).length;

  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Automations
        </h1>
        <span className="text-[12.5px] text-muted-foreground tabular-nums">
          {state.automations.filter((a) => a.enabled).length} of {state.automations.length} enabled
        </span>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search workflows or triggers…"
            className="h-8 pl-8 text-[13px]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "paused", label: "Paused" },
              { id: "failed", label: `Failed (${failedTotal})` },
              { id: "acquisition", label: "Acquisition" },
              { id: "orders", label: "Orders" },
              { id: "recovery", label: "Recovery" },
              { id: "retention", label: "Retention" },
            ] as Array<{ id: FilterMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded px-2.5 py-1 text-[12px] font-medium transition-colors",
                filter === tab.id
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact table */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Workflow</th>
                <th className="px-4 py-2.5">Trigger</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Last run</th>
                <th className="px-4 py-2.5 text-right">Performance</th>
                <th className="px-4 py-2.5 text-center">Enabled</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    No workflows match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((w) => {
                  const failed = w.failedCount ?? 0;
                  return (
                    <tr key={w.id} className="hover:bg-muted/40">
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-foreground">{w.name}</p>
                        <p className="text-[11.5px] text-muted-foreground">
                          {GROUP_LABELS[w.group]} · {w.delayLabel}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-muted-foreground">
                        {w.trigger}
                      </td>
                      <td className="px-4 py-2.5">
                        {failed > 0 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11.5px] font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-status-critical" />
                            {failed} failed
                          </span>
                        ) : w.enabled ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11.5px] font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-status-good" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-zinc-400" />
                            Paused
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[12.5px] text-muted-foreground">
                        {formatDate(w.lastRunAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-[12.5px] text-foreground">
                        {w.executionCount} runs
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Switch
                          checked={w.enabled}
                          onCheckedChange={(checked) => {
                            toggleAutomation(w.id, checked);
                            toast.success(
                              `${w.name} ${checked ? "enabled" : "paused"}.`,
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
                            onClick={() => {
                              const msg = testAutomation(w.id);
                              toast.info(msg);
                            }}
                          >
                            <Play className="h-3 w-3" />
                            Test
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-[12px]"
                            onClick={() => openEdit(w)}
                          >
                            <Edit2 className="h-3 w-3" />
                            Edit
                          </Button>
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

      {/* Edit Dialog */}
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">
              {editing?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-3 text-[13px]">
            <p className="text-[12.5px] text-muted-foreground">{editing?.description}</p>
            <div className="space-y-1">
              <Label htmlFor="auto-delay">Send timing / delay</Label>
              <Input
                id="auto-delay"
                value={editDelay}
                onChange={(e) => setEditDelay(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="auto-tpl">WhatsApp template name</Label>
              <Input
                id="auto-tpl"
                value={editTpl}
                onChange={(e) => setEditTpl(e.target.value)}
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 pt-1 text-[12.5px]">
              <Checkbox
                checked={editOptIn}
                onCheckedChange={(checked) => setEditOptIn(Boolean(checked))}
              />
              <span>Require marketing opt-in consent before sending</span>
            </label>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AutomationsViewParams() {
  const searchParams = useSearchParams();
  const f = searchParams.get("filter");
  const initialFilter: FilterMode =
    f === "failed" || f === "active" || f === "paused" ? f : "all";
  return <AutomationsViewInner key={initialFilter} initialFilter={initialFilter} />;
}

export function AutomationsView() {
  return (
    <Suspense
      fallback={
        <div className="h-[460px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <AutomationsViewParams />
    </Suspense>
  );
}

export { AutomationsView as AutomationsCommerceView };
