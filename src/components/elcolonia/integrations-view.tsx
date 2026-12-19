"use client";

import { useEffect, useMemo, useState } from "react";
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
import {
  COST_TIER_META,
  getIntegrationCostTier,
  type CostTier,
} from "@/lib/integrations/cost-tier";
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

const PRIORITY_IDS = new Set([
  "elcolonia_commerce",
  "woocommerce",
  "whatsapp_cloud",
  "razorpay",
  "shiprocket",
  "google_sheets",
  "gmail",
  "custom_rest_api",
  "webhooks",
  "openai",
  "anthropic",
]);

type HonestStatus =
  | "connected_verified"
  | "connection_failed"
  | "demo_only"
  | "coming_soon"
  | "not_configured";

interface LiveConfigRow {
  provider: string;
  public_metadata?: Record<string, string>;
  is_enabled?: boolean;
  last_tested_at?: string | null;
  last_test_status?: string | null;
  last_synced_at?: string | null;
  last_error?: string | null;
}

function StatusLabel({ status }: { status: HonestStatus }) {
  const map: Record<HonestStatus, { label: string; dot: string; cls: string }> = {
    connected_verified: {
      label: "Connected and verified",
      dot: "bg-status-good",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    connection_failed: {
      label: "Connection failed",
      dot: "bg-status-critical",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    },
    demo_only: {
      label: "Demo only",
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    coming_soon: {
      label: "Coming soon",
      dot: "bg-zinc-400",
      cls: "border-border bg-muted text-muted-foreground",
    },
    not_configured: {
      label: "Not configured",
      dot: "bg-zinc-300 dark:bg-zinc-600",
      cls: "border-border bg-card text-muted-foreground",
    },
  };
  const info = map[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium", info.cls)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", info.dot)} />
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

  const [section, setSection] = useState<"available" | "coming_soon">("available");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | IntegrationCategory>("all");
  const [costFilter, setCostFilter] = useState<"all" | CostTier>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [liveConfigs, setLiveConfigs] = useState<Record<string, LiveConfigRow>>({});
  const [liveError, setLiveError] = useState<string | null>(null);

  useEffect(() => {
    if (isDemo) return;
    let cancelled = false;
    fetch("/api/integrations")
      .then(async (res) => {
        if (!res.ok) throw new Error(`Could not load live integration status (HTTP ${res.status}).`);
        const body = (await res.json()) as { integrations?: LiveConfigRow[] };
        if (cancelled) return;
        const map: Record<string, LiveConfigRow> = {};
        for (const row of body.integrations ?? []) map[row.provider] = row;
        setLiveConfigs(map);
      })
      .catch((err) => {
        if (!cancelled) setLiveError(err instanceof Error ? err.message : "Failed to load integrations.");
      });
    return () => {
      cancelled = true;
    };
  }, [isDemo]);

  const getHonestStatus = (item: IntegrationCatalogItem): HonestStatus => {
    if (isDemo) {
      const ds = state.integrationStates[item.id]?.status;
      if (ds === "demo_configured") return "demo_only";
      return item.supportTier === "planned" ? "coming_soon" : "not_configured";
    }
    const lc = liveConfigs[item.id];
    if (lc?.last_test_status === "connected") return "connected_verified";
    if (lc?.last_test_status === "failed" || lc?.last_error) return "connection_failed";
    if (item.supportTier === "planned") return "coming_soon";
    return "not_configured";
  };

  const activeItem = activeId
    ? INTEGRATIONS_CATALOG.find((i) => i.id === activeId) ?? null
    : null;
  const activeDemoState = activeItem ? state.integrationStates[activeItem.id] : undefined;
  const activeLiveRow = activeItem ? liveConfigs[activeItem.id] : undefined;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INTEGRATIONS_CATALOG.filter((item) => {
      const isPriority = PRIORITY_IDS.has(item.id) && item.supportTier !== "planned";
      if (section === "available" && !isPriority && item.id !== "elcolonia_commerce") return false;
      if (section === "coming_soon" && (isPriority || item.id === "elcolonia_commerce")) return false;
      if (category !== "all" && item.category !== category) return false;
      if (costFilter !== "all" && getIntegrationCostTier(item.id) !== costFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [section, query, category, costFilter]);

  const openDrawer = (item: IntegrationCatalogItem) => {
    setActiveId(item.id);
    const meta = isDemo
      ? (state.integrationStates[item.id]?.publicMetadata ?? {})
      : (liveConfigs[item.id]?.public_metadata ?? {});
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
      toast.info("Demo only: saved preview metadata locally. Zero secret keys transmitted.");
      setFormValues((prev) => {
        const cleared = { ...prev };
        for (const f of activeItem.fields) if (f.type === "password") cleared[f.key] = "";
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
      if (!res.ok) throw new Error(body.error ?? "Save failed.");
      toast.success(body.message ?? "Credentials encrypted and saved.");
      setLiveConfigs((prev) => ({
        ...prev,
        [activeItem.id]: {
          provider: activeItem.id,
          is_enabled: true,
          last_test_status: "untested",
          last_error: null,
        },
      }));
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
    const data = (await res.json()) as { ok?: boolean; error?: string; message?: string; testedAt?: string };
    if (res.ok && data.ok) {
      toast.success(data.message ?? "Connected and verified.");
      setLiveConfigs((prev) => ({
        ...prev,
        [activeItem.id]: {
          ...prev[activeItem.id],
          provider: activeItem.id,
          last_test_status: "connected",
          last_tested_at: data.testedAt ?? new Date().toISOString(),
          last_error: null,
        },
      }));
    } else {
      const msg = data.error ?? "Verification failed.";
      toast.error(msg);
      setLiveConfigs((prev) => ({
        ...prev,
        [activeItem.id]: {
          ...prev[activeItem.id],
          provider: activeItem.id,
          last_test_status: "failed",
          last_error: msg,
        },
      }));
    }
  };

  const handleDisconnect = async () => {
    if (!activeItem) return;
    if (isDemo) {
      disconnectIntegrationDemo(activeItem.id);
      toast.success(`${activeItem.name} reset to Not configured.`);
      setConfirmDisconnect(false);
      return;
    }
    const res = await fetch(`/api/integrations?provider=${encodeURIComponent(activeItem.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success(`${activeItem.name} disconnected.`);
      setLiveConfigs((prev) => {
        const next = { ...prev };
        delete next[activeItem.id];
        return next;
      });
    } else {
      toast.error("Failed to disconnect.");
    }
    setConfirmDisconnect(false);
  };

  const availableCount = INTEGRATIONS_CATALOG.filter(
    (i) => (PRIORITY_IDS.has(i.id) && i.supportTier !== "planned") || i.id === "elcolonia_commerce",
  ).length;
  const comingSoonCount = INTEGRATIONS_CATALOG.length - availableCount;

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Integrations
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Prioritized commerce, messaging, payment, shipping, and Google connectors.
          </p>
        </div>
        <div className="inline-flex rounded-md border border-border bg-card p-0.5 text-[12.5px]">
          <button
            type="button"
            onClick={() => setSection("available")}
            className={cn(
              "rounded px-3 py-1 font-medium transition-colors",
              section === "available" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Prioritized ({availableCount})
          </button>
          <button
            type="button"
            onClick={() => setSection("coming_soon")}
            className={cn(
              "rounded px-3 py-1 font-medium transition-colors",
              section === "coming_soon" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Coming soon ({comingSoonCount})
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-2.5 text-[12.5px] text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-status-good" />
        <p>
          {isDemo
            ? "Demo only: secrets are never stored or sent, and live verification is disabled."
            : "Live credentials are AES-256-GCM encrypted server-side. No provider shows Connected until verified."}
        </p>
      </div>

      {!isDemo && liveError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-[12.5px] text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {liveError}
        </div>
      )}

      {/* Search + Category + Cost Filters */}
      <div className="space-y-2.5 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search integrations…"
              className="h-8 pl-8 text-[13px]"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(
              [
                ["all", "All costs"],
                ["free_internal", "Free internal"],
                ["free_tier_limited", "Free tier"],
                ["paid_metered", "Paid API"],
              ] as Array<["all" | CostTier, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCostFilter(id)}
                className={cn(
                  "rounded px-2.5 py-1 text-[12px] font-medium transition-colors",
                  costFilter === id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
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
              "rounded px-2.5 py-1 text-[12px] font-medium",
              category === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
            )}
          >
            All categories
          </button>
          {INTEGRATION_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded px-2.5 py-1 text-[12px] font-medium",
                category === cat ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Marketplace Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center text-[13px] text-muted-foreground">
          No integrations match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const st = getHonestStatus(item);
            const tier = getIntegrationCostTier(item.id);
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-lg border border-border bg-card p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-[14px] font-semibold text-foreground">
                        {item.name}
                      </h2>
                      <p className="text-[11.5px] text-muted-foreground">
                        {item.category} · {COST_TIER_META[tier].label}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <StatusLabel status={st} />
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
      )}

      {/* Demo-only logs — NEVER rendered in Live Mode */}
      {isDemo && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-[13px] font-semibold text-foreground">
              Demo sync log
            </div>
            <div className="divide-y divide-border">
              {state.syncLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="px-4 py-2.5 text-[12.5px]">
                  <p className="font-medium capitalize text-foreground">
                    {log.entity} ({log.status}) · {log.recordsProcessed} records
                  </p>
                  <p className="text-muted-foreground">{log.message}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-[13px] font-semibold text-foreground">
              Demo webhook events
            </div>
            <div className="divide-y divide-border">
              {state.webhookEvents.slice(0, 4).map((ev) => (
                <div key={ev.id} className="flex items-start gap-2 px-4 py-2.5 text-[12.5px]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-good" />
                  <div>
                    <p className="font-mono text-[12px] text-foreground">{ev.topic}</p>
                    <p className="text-muted-foreground">{ev.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Configuration Drawer */}
      <Sheet open={Boolean(activeItem)} onOpenChange={(o) => !o && setActiveId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {activeItem && (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle className="flex flex-wrap items-center gap-2 text-[17px] font-semibold">
                  <span>{activeItem.name}</span>
                  <StatusLabel status={getHonestStatus(activeItem)} />
                </SheetTitle>
                <p className="text-[12.5px] text-muted-foreground">
                  {activeItem.category} · {activeItem.authType} ·{" "}
                  {COST_TIER_META[getIntegrationCostTier(activeItem.id)].label}
                </p>
              </SheetHeader>

              <div className="mt-5 space-y-5 text-[13px]">
                {activeItem.supportTier !== "live_supported" && (
                  <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {activeItem.supportTier === "planned"
                        ? "Coming soon: live adapter not built yet. Credentials cannot be verified until the adapter is implemented."
                        : "Requires an authorized external provider account or OAuth app before live verification succeeds."}
                    </span>
                  </div>
                )}

                <form onSubmit={handleSave} className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                    <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                    Credentials ({isDemo ? "demo preview only" : "AES-256-GCM encrypted server-side"})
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
                          setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button type="submit" size="sm" disabled={saving}>
                      {saving ? "Saving…" : isDemo ? "Save preview" : "Save encrypted keys"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={handleTest}>
                      Test connection
                    </Button>
                    {(activeDemoState?.status === "demo_configured" || activeLiveRow) && (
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
                      Simulated sync (demo only)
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
                      Webhook endpoint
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

                <div className="border-t border-border pt-3 text-[12px] text-muted-foreground">
                  Last tested:{" "}
                  {(isDemo ? activeDemoState?.lastTestedAt : activeLiveRow?.last_tested_at)
                    ? new Date(
                        (isDemo ? activeDemoState?.lastTestedAt : activeLiveRow?.last_tested_at)!,
                      ).toLocaleString("en-IN")
                    : "Never"}
                  {" · "}Last sync:{" "}
                  {(isDemo ? activeDemoState?.lastSyncedAt : activeLiveRow?.last_synced_at)
                    ? new Date(
                        (isDemo ? activeDemoState?.lastSyncedAt : activeLiveRow?.last_synced_at)!,
                      ).toLocaleString("en-IN")
                    : "Never"}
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
        description="This removes stored connection settings for this integration."
        confirmLabel="Disconnect"
        destructive
        onConfirm={handleDisconnect}
      />
    </div>
  );
}
