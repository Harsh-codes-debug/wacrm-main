"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const STEPS = [
  "Audience",
  "Template",
  "Preview",
  "Schedule",
  "Confirm",
] as const;

const AUDIENCE_OPTIONS = [
  { id: "opted_in_all", label: "All opted-in customers" },
  { id: "vip", label: "VIP & repeat buyers" },
  { id: "abandoned", label: "Abandoned cart contacts" },
  { id: "festive", label: "Festive / bridal buyers" },
] as const;

function CampaignsViewInner({ defaultOpen }: { defaultOpen: boolean }) {
  const { state, createCampaign } = useDemo();

  const [wizardOpen, setWizardOpen] = useState(defaultOpen);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [audienceId, setAudienceId] = useState<string>("opted_in_all");
  const [templateName, setTemplateName] = useState(
    () => state.templates.find((t) => t.status === "Approved")?.name ?? "",
  );
  const [sendMode, setSendMode] = useState<"draft" | "scheduled">("scheduled");
  const [scheduleDate, setScheduleDate] = useState(() =>
    new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16),
  );

  const approvedTemplates = useMemo(
    () => state.templates.filter((t) => t.status === "Approved"),
    [state.templates],
  );

  const audienceStats = useMemo(() => {
    const optedOut = state.customers.filter((c) => c.consentStatus === "opted_out").length;
    const optedIn = state.customers.filter((c) => c.consentStatus === "opted_in");
    if (audienceId === "vip") {
      const matched = optedIn.filter((c) => c.tags.some((t) => t.toLowerCase().includes("vip")));
      return { eligible: Math.max(1, matched.length), excludedOptOuts: optedOut };
    }
    if (audienceId === "abandoned") {
      const eligible = state.abandonedCarts.filter((c) => c.consentStatus === "opted_in").length;
      const excluded = state.abandonedCarts.filter((c) => c.consentStatus === "opted_out").length;
      return { eligible, excludedOptOuts: excluded };
    }
    if (audienceId === "festive") {
      const matched = optedIn.filter((c) =>
        c.tags.some((t) => /bridal|festive|jewellery/i.test(t)),
      );
      return { eligible: Math.max(1, matched.length), excludedOptOuts: optedOut };
    }
    return { eligible: optedIn.length, excludedOptOuts: optedOut };
  }, [state.customers, state.abandonedCarts, audienceId]);

  const selectedTemplate =
    approvedTemplates.find((t) => t.name === templateName) ?? approvedTemplates[0];
  const selectedAudienceLabel =
    AUDIENCE_OPTIONS.find((a) => a.id === audienceId)?.label ?? "All opted-in customers";

  const previewBody = useMemo(() => {
    if (!selectedTemplate) return "";
    return selectedTemplate.bodyText
      .replace(/\{\{1\}\}/g, "Ananya")
      .replace(/\{\{2\}\}/g, "BUMPER10")
      .replace(/\{\{3\}\}/g, "10% off on orders above ₹1,299");
  }, [selectedTemplate]);

  const openWizard = () => {
    setStep(0);
    setName("");
    setWizardOpen(true);
  };

  const handleConfirm = () => {
    const campaignName = name.trim() || `${selectedTemplate?.name ?? "Campaign"} — ${new Date().toLocaleDateString("en-IN")}`;
    createCampaign({
      name: campaignName,
      audienceSegment: selectedAudienceLabel,
      templateName: selectedTemplate?.name ?? "template",
      mediaLabel: null,
      status: sendMode,
      scheduledAt: sendMode === "scheduled" ? new Date(scheduleDate).toISOString() : null,
      totalRecipients: audienceStats.eligible,
      excludedOptOuts: audienceStats.excludedOptOuts,
    });
    toast.success(
      sendMode === "draft"
        ? "Campaign saved as draft."
        : "Campaign scheduled in Demo Mode (no live WhatsApp messages sent).",
    );
    setWizardOpen(false);
    setStep(0);
  };

  const statusBadge = (status: string) => {
    const cls =
      status === "completed"
        ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
        : status === "scheduled"
          ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
          : "border-border bg-muted text-muted-foreground";
    return (
      <span className={cn("inline-flex rounded-md border px-2 py-0.5 text-[11.5px] font-medium capitalize", cls)}>
        {status}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Campaigns
        </h1>
        <Button type="button" size="sm" onClick={openWizard}>
          <Plus className="h-3.5 w-3.5" />
          Create campaign
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Campaign</th>
                <th className="px-4 py-2.5">Audience</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Recipients</th>
                <th className="px-4 py-2.5 text-right">Opt-outs excl.</th>
                <th className="px-4 py-2.5 text-right">Delivered</th>
                <th className="px-4 py-2.5 text-right">Read rate</th>
                <th className="px-4 py-2.5 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.campaigns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                    No campaigns yet.
                  </td>
                </tr>
              ) : (
                state.campaigns.map((c) => {
                  const readRate =
                    c.sentCount > 0 ? Math.round((c.readCount / c.sentCount) * 100) : 0;
                  return (
                    <tr key={c.id} className="hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{c.name}</p>
                        <p className="text-[11.5px] text-muted-foreground">{c.templateName}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{c.audienceSegment}</td>
                      <td className="px-4 py-3">{statusBadge(c.status)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-foreground">
                        {c.totalRecipients}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                        {c.excludedOptOuts}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-foreground">
                        {c.deliveredCount}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-foreground">
                        {c.sentCount > 0 ? `${readRate}%` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                        {c.attributedRevenueInr > 0 ? formatInr(c.attributedRevenueInr) : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5-step Campaign Wizard */}
      <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">
              Create WhatsApp campaign
            </DialogTitle>
          </DialogHeader>

          {/* Stepper */}
          <ol className="flex items-center justify-between gap-1 border-b border-border pb-3 text-[12px]">
            {STEPS.map((label, idx) => {
              const active = idx === step;
              const done = idx < step;
              return (
                <li
                  key={label}
                  className={cn(
                    "flex items-center gap-1.5",
                    active
                      ? "font-semibold text-foreground"
                      : done
                        ? "text-status-good"
                        : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px]",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : done
                          ? "border-status-good bg-status-good text-white"
                          : "border-border bg-card",
                    )}
                  >
                    {done ? <Check className="h-3 w-3" /> : idx + 1}
                  </span>
                  <span className="hidden sm:inline">{label}</span>
                </li>
              );
            })}
          </ol>

          <div className="min-h-[210px] py-2 text-[13px]">
            {step === 0 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cmp-name">Campaign name</Label>
                  <Input
                    id="cmp-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Weekend Jewellery Offer"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Select audience</Label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {AUDIENCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAudienceId(opt.id)}
                        className={cn(
                          "rounded-md border p-3 text-left text-[13px] transition-colors",
                          audienceId === opt.id
                            ? "border-foreground bg-muted font-medium text-foreground"
                            : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[12px] text-muted-foreground">
                  Eligible opted-in recipients:{" "}
                  <strong className="font-medium text-foreground">{audienceStats.eligible}</strong>
                  {" · "}Opted-out excluded:{" "}
                  <strong className="font-medium text-foreground">
                    {audienceStats.excludedOptOuts}
                  </strong>
                </p>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-3">
                <Label>Choose an approved WhatsApp template</Label>
                <Select
                  value={selectedTemplate?.name ?? ""}
                  onValueChange={(v) => v && setTemplateName(v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select template" />
                  </SelectTrigger>
                  <SelectContent>
                    {approvedTemplates.map((t) => (
                      <SelectItem key={t.id} value={t.name}>
                        {t.name} ({t.category})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedTemplate && (
                  <div className="rounded-md border border-border bg-muted/40 p-3 text-[12.5px]">
                    <p className="font-medium text-foreground">
                      {selectedTemplate.name}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                      {selectedTemplate.bodyText}
                    </p>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <p className="text-[12.5px] text-muted-foreground">
                  Preview with sample customer values:
                </p>
                <div className="rounded-lg border border-border bg-background p-4">
                  <div className="max-w-sm rounded-lg border border-emerald-200 bg-[#DCFCE7] px-3.5 py-2.5 text-[13px] text-zinc-900 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-50">
                    {selectedTemplate?.headerText && (
                      <p className="mb-1 font-semibold">{selectedTemplate.headerText}</p>
                    )}
                    <p className="whitespace-pre-wrap">{previewBody}</p>
                    {selectedTemplate?.footerText && (
                      <p className="mt-1.5 text-[11px] text-emerald-800/75 dark:text-emerald-200/75">
                        {selectedTemplate.footerText}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSendMode("scheduled")}
                    className={cn(
                      "rounded-md border p-3 text-left text-[13px]",
                      sendMode === "scheduled"
                        ? "border-foreground bg-muted font-medium"
                        : "border-border bg-card text-muted-foreground",
                    )}
                  >
                    Schedule send
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendMode("draft")}
                    className={cn(
                      "rounded-md border p-3 text-left text-[13px]",
                      sendMode === "draft"
                        ? "border-foreground bg-muted font-medium"
                        : "border-border bg-card text-muted-foreground",
                    )}
                  >
                    Save as draft
                  </button>
                </div>
                {sendMode === "scheduled" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="cmp-when">Send date & time</Label>
                    <Input
                      id="cmp-when"
                      type="datetime-local"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                    />
                  </div>
                )}
                <p className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-2.5 text-[12px] text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Opted-out customers ({audienceStats.excludedOptOuts}) are automatically excluded. No real WhatsApp messages are dispatched in Demo Mode.
                </p>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-2 rounded-md border border-border bg-muted/30 p-4 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Campaign</span>
                  <span className="font-medium text-foreground">
                    {name.trim() || `${selectedTemplate?.name} campaign`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Audience</span>
                  <span className="font-medium text-foreground">{selectedAudienceLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Eligible recipients</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {audienceStats.eligible} ({audienceStats.excludedOptOuts} opt-outs excluded)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Template</span>
                  <span className="font-medium text-foreground">{selectedTemplate?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className="font-medium capitalize text-foreground">{sendMode}</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={handleConfirm}>
                <Check className="h-3.5 w-3.5" />
                {sendMode === "draft" ? "Save draft" : "Confirm schedule"}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CampaignsViewParams() {
  const searchParams = useSearchParams();
  const defaultOpen = searchParams.get("new") === "1";
  return <CampaignsViewInner key={defaultOpen ? "new" : "list"} defaultOpen={defaultOpen} />;
}

export function CampaignsView() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <CampaignsViewParams />
    </Suspense>
  );
}

export { CampaignsView as CampaignsDemoView };
