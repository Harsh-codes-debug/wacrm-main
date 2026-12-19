"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Download, RotateCcw, ShieldCheck } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { useTheme } from "@/hooks/use-theme";
import { THEMES } from "@/lib/themes";
import { ConfirmDialog } from "./confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type TabKey =
  | "profile"
  | "appearance"
  | "automation"
  | "notifications"
  | "export"
  | "security";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "profile", label: "Business profile" },
  { key: "appearance", label: "Appearance" },
  { key: "automation", label: "Automation rules" },
  { key: "notifications", label: "Notifications" },
  { key: "export", label: "Data export" },
  { key: "security", label: "Security & audit" },
];

function SettingsDemoInner({ initialTab }: { initialTab: TabKey }) {
  const { state, updateSettings, resetDemo } = useDemo();
  const { theme, setTheme, mode, setMode } = useTheme();
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "elcolonia-demo-workspace-export.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported demo workspace JSON.");
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Settings
        </h1>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/agents"
            className="text-[12.5px] font-medium text-muted-foreground hover:text-foreground hover:underline"
          >
            AI Assistant (optional) →
          </Link>
          <Link
            href="/integrations"
            className="text-[12.5px] font-medium text-muted-foreground hover:text-foreground hover:underline"
          >
            Manage API integrations →
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "shrink-0 rounded-md px-3 py-1.5 text-left text-[13px] transition-colors",
                tab === t.key
                  ? "bg-muted font-medium text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="rounded-lg border border-border bg-card p-5">
          {tab === "profile" && (
            <div className="space-y-4">
              <h2 className="text-[15px] font-semibold text-foreground">
                Business profile
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="st-brand">Brand name</Label>
                  <Input
                    id="st-brand"
                    value={state.settings.businessName}
                    onChange={(e) => updateSettings({ businessName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-legal">Legal entity</Label>
                  <Input
                    id="st-legal"
                    value={state.settings.legalName}
                    onChange={(e) => updateSettings({ legalName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-web">Website</Label>
                  <Input
                    id="st-web"
                    value={state.settings.website}
                    onChange={(e) => updateSettings({ website: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-email">Support email</Label>
                  <Input
                    id="st-email"
                    value={state.settings.email}
                    onChange={(e) => updateSettings({ email: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-phone">Phone / WhatsApp</Label>
                  <Input
                    id="st-phone"
                    value={state.settings.phone}
                    onChange={(e) => updateSettings({ phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-hours">Support hours</Label>
                  <Input
                    id="st-hours"
                    value={state.settings.supportHours}
                    onChange={(e) => updateSettings({ supportHours: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="st-addr">Registered address</Label>
                <Textarea
                  id="st-addr"
                  rows={2}
                  value={state.settings.address}
                  onChange={(e) => updateSettings({ address: e.target.value })}
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => toast.success("Business profile saved in Demo Mode.")}
              >
                Save changes
              </Button>
            </div>
          )}

          {tab === "appearance" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Display mode
                </h2>
                <div className="mt-2.5 flex gap-2">
                  {(["light", "dark"] as const).map((m) => (
                    <Button
                      key={m}
                      type="button"
                      size="sm"
                      variant={mode === m ? "default" : "outline"}
                      onClick={() => setMode(m)}
                      className="capitalize"
                    >
                      {m} mode
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Accent palette
                </h2>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={cn(
                        "flex items-center gap-3 rounded-md border p-3 text-left transition-colors",
                        theme === t.id
                          ? "border-foreground bg-muted"
                          : "border-border hover:bg-muted/50",
                      )}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <div>
                        <p className="text-[13px] font-medium text-foreground">{t.name}</p>
                        <p className="text-[12px] text-muted-foreground">{t.tagline}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "automation" && (
            <div className="space-y-4">
              <h2 className="text-[15px] font-semibold text-foreground">
                Automation safeguards
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="st-qs">Quiet hours start (IST)</Label>
                  <Input
                    id="st-qs"
                    type="time"
                    value={state.settings.quietHoursStart}
                    onChange={(e) => updateSettings({ quietHoursStart: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-qe">Quiet hours end (IST)</Label>
                  <Input
                    id="st-qe"
                    type="time"
                    value={state.settings.quietHoursEnd}
                    onChange={(e) => updateSettings({ quietHoursEnd: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-cap">Daily marketing cap / customer</Label>
                  <Input
                    id="st-cap"
                    type="number"
                    min={1}
                    max={5}
                    value={state.settings.dailyMarketingCapPerCustomer}
                    onChange={(e) =>
                      updateSettings({
                        dailyMarketingCapPerCustomer: Number(e.target.value) || 1,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-opt">Opt-out keywords</Label>
                  <Input
                    id="st-opt"
                    value={state.settings.optOutKeywords}
                    onChange={(e) => updateSettings({ optOutKeywords: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === "notifications" && (
            <div className="space-y-2.5">
              <h2 className="mb-3 text-[15px] font-semibold text-foreground">
                Notification preferences
              </h2>
              {(
                [
                  ["notifyNewOrder", "New order alerts"],
                  ["notifyLowStock", "Low / out-of-stock alerts"],
                  ["notifyFailedMessage", "Failed WhatsApp message alerts"],
                  ["notifyAbandonedCartRecovered", "Recovered cart notifications"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-md border border-border px-3.5 py-2.5 text-[13px] text-foreground"
                >
                  <span>{label}</span>
                  <Switch
                    checked={state.settings[key]}
                    onCheckedChange={(v) => updateSettings({ [key]: v })}
                  />
                </label>
              ))}
            </div>
          )}

          {tab === "export" && (
            <div className="space-y-4">
              <h2 className="text-[15px] font-semibold text-foreground">
                Data export & reset
              </h2>
              <p className="text-[12.5px] text-muted-foreground">
                Download the current isolated demo snapshot as JSON or reset all sample data back to defaults.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={downloadJson}>
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmReset(true)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset demo data
                </Button>
              </div>
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-[12.5px] text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-status-good" />
                <div>
                  <p className="font-semibold">Security safeguards</p>
                  <p className="mt-0.5 text-emerald-900/80 dark:text-emerald-200/80">
                    AES-256-GCM credential encryption, HMAC-SHA256 webhook verification (Meta + WooCommerce), SSRF guards, Supabase RLS, and strict Demo Mode isolation from live APIs.
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[13px] font-semibold text-foreground">
                  Recent audit log
                </h3>
                <div className="divide-y divide-border rounded-md border border-border">
                  {state.auditLogs.slice(0, 12).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-[12px]"
                    >
                      <span className="truncate text-foreground">
                        <strong>{log.actor}</strong> · {log.action} ({log.resource})
                      </span>
                      <span className="shrink-0 tabular-nums text-[11px] text-muted-foreground">
                        {new Date(log.timestamp).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demo data?"
        description="All local edits made to orders, customers, carts, and settings will be cleared and restored to the default El Colonia dataset."
        confirmLabel="Reset demo data"
        destructive
        onConfirm={() => {
          resetDemo();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}

function SettingsDemoParams() {
  const searchParams = useSearchParams();
  const param = searchParams.get("tab") as TabKey | null;
  const initialTab: TabKey =
    param && TABS.some((t) => t.key === param) ? param : "profile";
  return <SettingsDemoInner key={initialTab} initialTab={initialTab} />;
}

export function SettingsDemoView() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <SettingsDemoParams />
    </Suspense>
  );
}
