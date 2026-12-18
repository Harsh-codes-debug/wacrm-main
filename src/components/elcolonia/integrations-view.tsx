"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Search,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import {
  INTEGRATION_CATEGORIES,
  INTEGRATIONS_CATALOG,
  type IntegrationCatalogItem,
  type IntegrationCategory,
} from "@/lib/integrations/catalog";
import { COST_TIER_META, getIntegrationCostTier, type CostTier } from "@/lib/integrations/cost-tier";
import { ConfirmDialog } from "./confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "connected" | "not_connected" | "live_supported" | "planned";

function TierBadge({ tier }: { tier: IntegrationCatalogItem["supportTier"] }) {
  const map = {
    live_supported: {
      label: "Backend ready",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    configurable: {
      label: "Adapter required",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    planned: {
      label: "Planned",
      cls: "border-border bg-muted text-muted-foreground",
    },
  };
  const info = map[tier];
  return (
    <span className={cn("inline-flex rounded-md border px-1.5 py-0.5 text-[11px] font-medium", info.cls)}>
      {info.label}
    </span>
  );
}

export function IntegrationsView() {
  const {
    state,
    isDemo,
    saveIntegrationDemo,
    disconnectIntegrationDemo,
    testIntegrationDemo,
    runSimulatedWooSync,
  } = useDemo();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | IntegrationCategory>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [costFilter, setCostFilter] = useState<"all" | CostTier>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const activeItem = activeId
    ? INTEGRATIONS_CATALOG.find((i) => i.id === activeId) ?? null
    : null;
  const activeState = activeItem
    ? state.integrationStates[activeItem.id]
    : undefined;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INTEGRATIONS_CATALOG.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      const st = state.integrationStates[item.id]?.status ?? "disconnected";
      if (statusFilter === "connected" && st !== "connected" && st !== "demo_configured") {
        return false;
      }
      if (statusFilter === "not_connected" && (st === "connected" || st === "demo_configured")) {
        return false;
      }
      if (statusFilter === "live_supported" && item.supportTier !== "live_supported") {
        return false;
      }
      if (statusFilter === "planned" && item.supportTier !== "planned") {
        return false;
      }
      if (costFilter !== "all" && getIntegrationCostTier(item.id) !== costFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [query, category, statusFilter, costFilter, state.integrationStates]);

  const openDrawer = (item: IntegrationCatalogItem) => {
    setActiveId(item.id);
    const meta = state.integrationStates[item.id]?.publicMetadata ?? {};
    const seed: Record<string, string> = {};
    for (const f of item.fields) {
      seed[f.key] = f.type === "password" ? "" : (meta[f.key] ?? "");
    }
    setFormValues(seed);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    if (isDemo) {
      const publicMeta: Record<string, string> = {};
      for (const f of activeItem.fields) {
        if (f.type !== "password" && formValues[f.key]) {
          publicMeta[f.key] = formValues[f.key].trim();
        }
      }
      saveIntegrationDemo(activeItem.id, publicMeta);
      toast.info(
        `Preview config saved locally for ${activeItem.name}. No secret API keys were stored or transmitted.`,
      );
      setFormValues((prev) => {
        const cleared = { ...prev };
        for (const f of activeItem.fields) {
          if (f.type === "password") cleared[f.key] = "";
        }
        return cleared;
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: activeItem.id, values: formValues }),
      });
      const body = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) throw new Error(body.error ?? "Failed to save integration.");
      toast.success(body.message ?? "Saved securely.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!activeItem) return;
    if (isDemo) {
      const res = testIntegrationDemo(activeItem.id);
      toast.warning(res.message);
      return;
    }
    const res = await fetch("/api/integrations/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: activeItem.id }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
    if (res.ok && data.ok) toast.success(data.message ?? "Verified connection.");
    else toast.error(data.error ?? "Connection test could not verify provider.");
  };

  const handleDisconnect = async () => {
    if (!activeItem) return;
    if (isDemo) {
      disconnectIntegrationDemo(activeItem.id);
      toast.success(`${activeItem.name} disconnected from demo preview.`);
      setConfirmDisconnect(false);
      return;
    }
    const res = await fetch(`/api/integrations?provider=${encodeURIComponent(activeItem.id)}`, {
      method: "DELETE",
    });
    if (res.ok) toast.success(`${activeItem.name} disconnected.`);
    else toast.error("Failed to disconnect integration.");
    setConfirmDisconnect(false);
  };

  const counts = useMemo(() => {
    const backendReady = INTEGRATIONS_CATALOG.filter((i) => i.supportTier === "live_supported").length;
    const configuredDemo = Object.values(state.integrationStates).filter(
      (s) => s.status === "demo_configured" || s.status === "connected",
    ).length;
    return { total: INTEGRATIONS_CATALOG.length, backendReady, configuredDemo };
  }, [state.integrationStates]);

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Integrations Marketplace
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {counts.total} apps across {INTEGRATION_CATEGORIES.length} categories · {counts.backendReady} backend-ready · {counts.configuredDemo} preview-configured
          </p>
        </div>
      </div>

      {/* Honesty Notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-3 text-[12.5px] text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-status-good" />
        <p>
          <strong className="font-medium text-foreground">Transparent connection status:</strong>{" "}
          {isDemo
            ? "Demo Mode stores zero secret API keys and never reports fake live connections."
            : "Credentials are AES-256-GCM encrypted server-side. Planned or external OAuth integrations require authorized accounts before live sync."}
        </p>
      </div>

      {/* Search + Filters */}
      <div className="space-y-2.5 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search apps, payments, shipping, AI…"
              className="h-8 pl-8 text-[13px]"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(
              [
                ["all", "All status"],
                ["live_supported", "Backend ready"],
                ["connected", "Configured"],
                ["not_connected", "Not connected"],
                ["planned", "Planned"],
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
            <span className="mx-1 hidden h-5 w-px self-center bg-border sm:inline-block" />
            {(
              [
                ["all", "All costs"],
                ["free_internal", "Free"],
                ["free_tier_limited", "Free tier"],
                ["paid_metered", "Paid API"],
              ] as Array<["all" | CostTier, string]>
            ).map(([id, label]) => (
              <button
                key={`cost-${id}`}
                type="button"
                onClick={() => setCostFilter(id)}
                className={cn(
                  "rounded px-2 py-1 text-[12px] font-medium transition-colors",
                  costFilter === id
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1 border-t border-border pt-2.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "rounded px-2.5 py-1 text-[12px] font-medium transition-colors",
              category === "all"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            All ({INTEGRATIONS_CATALOG.length})
          </button>
          {INTEGRATION_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded px-2.5 py-1 text-[12px] font-medium transition-colors",
                category === cat
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* App Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const st = state.integrationStates[item.id]?.status ?? "disconnected";
          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 transition-colors hover:border-foreground/30"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-[14px] font-semibold text-foreground">
                      {item.name}
                    </h2>
                    <p className="text-[11.5px] text-muted-foreground">
                      {item.category} · {item.authType}
                    </p>
                  </div>
                  <TierBadge tier={item.supportTier} />
                </div>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Cost:{" "}
                  <span
                    className={cn(
                      "font-medium",
                      getIntegrationCostTier(item.id) === "free_internal"
                        ? "text-status-good"
                        : getIntegrationCostTier(item.id) === "free_tier_limited"
                          ? "text-status-warning"
                          : "text-status-critical",
                    )}
                  >
                    {COST_TIER_META[getIntegrationCostTier(item.id)].label}
                  </span>
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      st === "connected"
                        ? "bg-status-good"
                        : st === "demo_configured"
                          ? "bg-status-warning"
                          : st === "error"
                            ? "bg-status-critical"
                            : "bg-zinc-300 dark:bg-zinc-600",
                    )}
                  />
                  {st === "connected"
                    ? "Connected"
                    : st === "demo_configured"
                      ? "Demo configured"
                      : st === "error"
                        ? "Error"
                        : "Not connected"}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-[12px]"
                  onClick={() => openDrawer(item)}
                >
                  Configure
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sync & Webhook Logs Summary */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Recent synchronization logs
          </div>
          <div className="divide-y divide-border">
            {state.syncLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                <div>
                  <p className="font-medium capitalize text-foreground">
                    {log.entity} ({log.status}) · {log.recordsProcessed} records
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{log.message}</p>
                </div>
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                  {new Date(log.timestamp).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Recent webhook events
          </div>
          <div className="divide-y divide-border">
            {state.webhookEvents.slice(0, 5).map((ev) => (
              <div key={ev.id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                <div>
                  <p className="flex items-center gap-1.5 font-medium text-foreground">
                    <CheckCircle2 className="h-3.5 w-3.5 text-status-good" />
                    <span className="font-mono text-[12px]">{ev.topic}</span>
                    {ev.duplicate && (
                      <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10.5px] text-amber-800">
                        Duplicate ignored
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{ev.summary}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {ev.source}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Configuration Side Drawer */}
      <Sheet open={Boolean(activeItem)} onOpenChange={(o) => !o && setActiveId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {activeItem && (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle className="flex flex-wrap items-center gap-2 text-[17px] font-semibold">
                  <span>{activeItem.name}</span>
                  <TierBadge tier={activeItem.supportTier} />
                </SheetTitle>
                <p className="text-[12.5px] text-muted-foreground">
                  {activeItem.category} · {activeItem.authType}
                </p>
              </SheetHeader>

              <div className="mt-5 space-y-5 text-[13px]">
                {activeItem.supportTier !== "live_supported" && (
                  <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {activeItem.supportTier === "planned"
                        ? "This integration is planned. You can save preview metadata now; live execution requires implementing and verifying its provider adapter."
                        : "Live verification requires an authorized external account, OAuth approval, or webhook adapter configuration."}
                    </span>
                  </div>
                )}

                {activeState?.lastError && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-3 text-[12px] text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                    Last check: {activeState.lastError}
                  </div>
                )}

                <form onSubmit={handleSave} className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                    <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                    Credentials ({isDemo ? "not stored in Demo Mode" : "AES-256-GCM encrypted server-side"})
                  </div>
                  {activeItem.fields.map((field) => (
                    <div key={field.key} className="space-y-1">
                      <Label htmlFor={`int-${field.key}`}>{field.label}</Label>
                      <Input
                        id={`int-${field.key}`}
                        type={field.type}
                        value={formValues[field.key] ?? ""}
                        placeholder={field.placeholder}
                        required={!isDemo && field.required}
                        onChange={(e) =>
                          setFormValues((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      />
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button type="submit" size="sm" disabled={saving}>
                      {saving ? "Saving…" : isDemo ? "Save preview" : "Connect / Save keys"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={handleTest}>
                      Test connection
                    </Button>
                    {(activeState?.status === "connected" ||
                      activeState?.status === "demo_configured") && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-status-critical hover:text-status-critical"
                        onClick={() => setConfirmDisconnect(true)}
                      >
                        <Unplug className="h-3.5 w-3.5" />
                        Disconnect
                      </Button>
                    )}
                  </div>
                </form>

                {activeItem.id === "woocommerce" && isDemo && (
                  <div className="rounded-md border border-border p-3">
                    <p className="mb-2 text-[12px] font-semibold text-foreground">
                      Manual sync preview
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(["customers", "products", "orders", "inventory"] as const).map((e) => (
                        <Button
                          key={e}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 justify-start text-[12px] capitalize"
                          onClick={() => {
                            runSimulatedWooSync(e);
                            toast.info(`Simulated ${e} sync logged.`);
                          }}
                        >
                          <RefreshCw className="h-3 w-3" />
                          Sync {e}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {activeItem.webhookPath && (
                  <div>
                    <p className="mb-1 text-[12px] font-semibold text-foreground">
                      Incoming webhook URL
                    </p>
                    <code className="block overflow-x-auto rounded border border-border bg-muted/60 px-2.5 py-1.5 font-mono text-[11.5px]">
                      {activeItem.webhookPath}
                    </code>
                  </div>
                )}

                <div>
                  <p className="mb-1.5 text-[12px] font-semibold text-foreground">
                    Setup instructions
                  </p>
                  <ol className="list-decimal space-y-1 pl-4 text-[12.5px] text-muted-foreground">
                    {activeItem.setupSteps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>

                <div className="border-t border-border pt-3 text-[12px]">
                  <p className="mb-1.5 font-semibold text-foreground">Event logs</p>
                  <p className="mb-2 text-muted-foreground">
                    Last tested:{" "}
                    {activeState?.lastTestedAt
                      ? new Date(activeState.lastTestedAt).toLocaleString("en-IN")
                      : "Never"}
                    {" · "}Last sync:{" "}
                    {activeState?.lastSyncedAt
                      ? new Date(activeState.lastSyncedAt).toLocaleString("en-IN")
                      : "Never"}
                  </p>
                  <div className="space-y-1.5">
                    {(activeState?.eventLogs ?? []).length === 0 ? (
                      <p className="text-muted-foreground">No events recorded yet.</p>
                    ) : (
                      (activeState?.eventLogs ?? []).map((l) => (
                        <div key={l.id} className="rounded border border-border bg-muted/30 p-2">
                          <p className="text-foreground">{l.message}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {new Date(l.timestamp).toLocaleString("en-IN")}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmDisconnect}
        onOpenChange={setConfirmDisconnect}
        title={`Disconnect ${activeItem?.name}?`}
        description="This clears stored connection metadata for this provider. You can reconnect later."
        confirmLabel="Disconnect"
        destructive
        onConfirm={handleDisconnect}
      />
    </div>
  );
}
