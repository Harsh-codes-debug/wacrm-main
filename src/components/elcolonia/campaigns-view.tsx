"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, ShieldCheck } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import { DemoDataTag } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function CampaignsDemoView() {
  const { state, createCampaign } = useDemo();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    audienceSegment: "VIP Customer · Opted In",
    templateName: "elc_festive_exclusive_offer",
    mediaLabel: "",
    scheduledAt: "",
  });

  const optedOutCount = state.customers.filter(
    (c) => c.consentStatus === "opted_out",
  ).length;
  const optedInCount = state.customers.filter(
    (c) => c.consentStatus === "opted_in",
  ).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    createCampaign({
      name: form.name.trim(),
      audienceSegment: form.audienceSegment,
      templateName: form.templateName,
      mediaLabel: form.mediaLabel.trim() || null,
      status: form.scheduledAt ? "scheduled" : "draft",
      scheduledAt: form.scheduledAt || null,
      totalRecipients: optedInCount,
      excludedOptOuts: optedOutCount,
    });
    toast.info(
      "Campaign saved in Demo Mode. Outbound bulk sending is strictly disabled.",
    );
    setOpen(false);
    setForm({
      name: "",
      audienceSegment: "VIP Customer · Opted In",
      templateName: "elc_festive_exclusive_offer",
      mediaLabel: "",
      scheduledAt: "",
    });
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              WhatsApp Campaigns
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Template-based campaigns strictly limited to opted-in audiences.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New Campaign
        </Button>
      </div>

      <div className="flex items-center gap-2.5 rounded-md border border-status-good/25 bg-status-good/10 px-4 py-2.5 text-xs text-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0 text-status-good" />
        <span>
          Compliance guard active: <strong>{optedOutCount}</strong> opted-out contact(s) are automatically excluded from marketing campaigns.
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-card-2 text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3">Audience</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Sent / Excl.</th>
                <th className="px-4 py-3">Delivered</th>
                <th className="px-4 py-3">Read</th>
                <th className="px-4 py-3">Failed</th>
                <th className="px-4 py-3 text-right">Attributed Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.campaigns.map((cmp) => {
                const delivPct = cmp.sentCount
                  ? Math.round((cmp.deliveredCount / cmp.sentCount) * 100)
                  : 0;
                const readPct = cmp.sentCount
                  ? Math.round((cmp.readCount / cmp.sentCount) * 100)
                  : 0;
                return (
                  <tr key={cmp.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{cmp.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {cmp.templateName}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {cmp.audienceSegment}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full border border-border bg-card-2 px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
                        {cmp.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                      {cmp.sentCount} sent · {cmp.excludedOptOuts} opt-out excl.
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-foreground">
                      {cmp.deliveredCount} ({delivPct}%)
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-foreground">
                      {cmp.readCount} ({readPct}%)
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-status-critical">
                      {cmp.failedCount}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                      {formatInr(cmp.attributedRevenueInr)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Marketing Campaign (Demo)</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <Label>Campaign Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Festive Necklace Edit"
              />
            </div>
            <div className="space-y-1">
              <Label>Audience Segment (Opted-in only)</Label>
              <select
                value={form.audienceSegment}
                onChange={(e) =>
                  setForm({ ...form, audienceSegment: e.target.value })
                }
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option>VIP Customer · Opted In</option>
                <option>Attar Lover · Opted In</option>
                <option>Bridal Sets · Opted In</option>
                <option>Repeat Buyer · Opted In</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Approved Template</Label>
              <select
                value={form.templateName}
                onChange={(e) =>
                  setForm({ ...form, templateName: e.target.value })
                }
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {state.templates
                  .filter((t) => t.status === "Approved")
                  .map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.category})
                    </option>
                  ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Media Attachment Label</Label>
                <Input
                  value={form.mediaLabel}
                  onChange={(e) => setForm({ ...form, mediaLabel: e.target.value })}
                  placeholder="Optional image/PDF"
                />
              </div>
              <div className="space-y-1">
                <Label>Schedule (optional)</Label>
                <Input
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Draft / Schedule</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
