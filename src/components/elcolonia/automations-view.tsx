"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Play, Pencil, ShieldCheck } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import type { EcAutomationGroup, EcAutomationWorkflow } from "@/lib/demo/types";
import { DemoDataTag } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const GROUP_META: Record<EcAutomationGroup, { title: string; subtitle: string }> = {
  acquisition: {
    title: "Customer Acquisition",
    subtitle: "Welcome flows, enquiries, product discovery, and new buyer onboarding.",
  },
  orders: {
    title: "Order Automation",
    subtitle: "Transactional confirmations, shipping, tracking, delivery, and refunds.",
  },
  recovery: {
    title: "Sales Recovery",
    subtitle: "Abandoned cart nudges, pending payment reminders, and restock alerts.",
  },
  retention: {
    title: "Customer Retention",
    subtitle: "Post-purchase care, reviews, refill reminders, offers, and win-back flows.",
  },
};

const GROUP_ORDER: EcAutomationGroup[] = [
  "acquisition",
  "orders",
  "recovery",
  "retention",
];

export function AutomationsCommerceView() {
  const { state, toggleAutomation, updateAutomation, testAutomation } = useDemo();
  const [editing, setEditing] = useState<EcAutomationWorkflow | null>(null);
  const [form, setForm] = useState({
    name: "",
    delayLabel: "",
    templateName: "",
    description: "",
    requiresOptIn: false,
  });

  const openEdit = (wf: EcAutomationWorkflow) => {
    setEditing(wf);
    setForm({
      name: wf.name,
      delayLabel: wf.delayLabel,
      templateName: wf.templateName,
      description: wf.description,
      requiresOptIn: wf.requiresOptIn,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateAutomation(editing.id, form);
    toast.success(`Updated "${form.name}".`);
    setEditing(null);
  };

  const activeCount = state.automations.filter((a) => a.enabled).length;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Automation Workflows
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeCount} of {state.automations.length} workflows enabled. Tests run strictly in dry-run simulation mode.
          </p>
        </div>
      </div>

      {GROUP_ORDER.map((groupKey) => {
        const meta = GROUP_META[groupKey];
        const rows = state.automations.filter((a) => a.group === groupKey);
        return (
          <section key={groupKey} className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border bg-card-2 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-foreground">{meta.title}</h3>
              <p className="text-xs text-muted-foreground">{meta.subtitle}</p>
            </div>
            <div className="divide-y divide-border">
              {rows.map((wf) => (
                <div
                  key={wf.id}
                  className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{wf.name}</p>
                      <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {wf.delayLabel}
                      </span>
                      {wf.requiresOptIn && (
                        <span className="inline-flex items-center gap-1 rounded border border-status-good/25 bg-status-good/10 px-1.5 py-0.5 text-[10px] font-medium text-status-good">
                          <ShieldCheck className="h-3 w-3" />
                          Opt-in required
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{wf.description}</p>
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                      Trigger: {wf.trigger} · Template: {wf.templateName} ·{" "}
                      <span className="tabular-nums">{wf.executionCount} simulated runs</span>
                    </p>
                    {wf.lastTestResult && (
                      <p className="mt-2 rounded border border-primary/20 bg-primary-soft px-2.5 py-1.5 text-[11px] text-foreground">
                        {wf.lastTestResult}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(wf)}
                    >
                      <Pencil className="mr-1 h-3 w-3" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        testAutomation(wf.id);
                        toast.info(`Dry-run test completed for "${wf.name}".`);
                      }}
                    >
                      <Play className="mr-1 h-3 w-3" />
                      Test
                    </Button>
                    <Switch
                      checked={wf.enabled}
                      onCheckedChange={(checked) => {
                        toggleAutomation(wf.id, checked);
                        toast.success(
                          `${wf.name} ${checked ? "enabled" : "disabled"} (Demo Mode).`,
                        );
                      }}
                      aria-label={`Toggle ${wf.name}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Automation Workflow</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <Label>Workflow Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Timing / Delay</Label>
                <Input
                  value={form.delayLabel}
                  onChange={(e) =>
                    setForm({ ...form, delayLabel: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Template</Label>
                <select
                  value={form.templateName}
                  onChange={(e) =>
                    setForm({ ...form, templateName: e.target.value })
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {state.templates.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={form.requiresOptIn}
                onChange={(e) =>
                  setForm({ ...form, requiresOptIn: e.target.checked })
                }
              />
              Require verified marketing opt-in before sending
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Workflow</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
