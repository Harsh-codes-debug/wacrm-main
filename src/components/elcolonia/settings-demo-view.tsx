"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Download, RotateCcw, ShieldCheck } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { useTheme } from "@/hooks/use-theme";
import { THEMES } from "@/lib/themes";
import { DemoDataTag } from "./status-badges";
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
  { key: "profile", label: "Business Profile" },
  { key: "appearance", label: "Appearance" },
  { key: "automation", label: "Automation Rules" },
  { key: "notifications", label: "Notifications" },
  { key: "export", label: "Data Export" },
  { key: "security", label: "Security & Audit" },
];

export function SettingsDemoView() {
  const { state, updateSettings, resetDemo } = useDemo();
  const { theme, setTheme, mode, setMode } = useTheme();
  const [tab, setTab] = useState<TabKey>("profile");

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
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Settings
          </h2>
          <DemoDataTag />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage El Colonia profile, theme, automation guardrails, notifications, exports, and audit logs. For API credentials, visit{" "}
          <Link href="/integrations" className="text-primary underline">
            Integrations
          </Link>
          .
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "shrink-0 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors",
                tab === t.key
                  ? "bg-primary-soft text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="rounded-lg border border-border bg-card p-6">
          {tab === "profile" && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Business Profile</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Brand Name</Label>
                  <Input
                    value={state.settings.businessName}
                    onChange={(e) => updateSettings({ businessName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Legal Entity</Label>
                  <Input
                    value={state.settings.legalName}
                    onChange={(e) => updateSettings({ legalName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Website</Label>
                  <Input
                    value={state.settings.website}
                    onChange={(e) => updateSettings({ website: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Support Email</Label>
                  <Input
                    value={state.settings.email}
                    onChange={(e) => updateSettings({ email: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone / WhatsApp</Label>
                  <Input
                    value={state.settings.phone}
                    onChange={(e) => updateSettings({ phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Listed Support Hours</Label>
                  <Input
                    value={state.settings.supportHours}
                    onChange={(e) => updateSettings({ supportHours: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Registered / Store Address</Label>
                <Textarea
                  rows={2}
                  value={state.settings.address}
                  onChange={(e) => updateSettings({ address: e.target.value })}
                />
              </div>
              <Button size="sm" onClick={() => toast.success("Business profile saved in Demo Mode.")}>
                Save Changes
              </Button>
            </div>
          )}

          {tab === "appearance" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Display Mode</h3>
                <div className="mt-2.5 flex gap-2">
                  {(["light", "dark"] as const).map((m) => (
                    <Button
                      key={m}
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
                <h3 className="text-sm font-semibold text-foreground">Accent Palette</h3>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                        theme === t.id
                          ? "border-primary bg-primary-soft"
                          : "border-border hover:bg-muted/50",
                      )}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-black/10"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <div>
                        <p className="text-sm font-medium text-foreground">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.tagline}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "automation" && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Automation Safeguards</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Quiet Hours Start (IST)</Label>
                  <Input
                    type="time"
                    value={state.settings.quietHoursStart}
                    onChange={(e) => updateSettings({ quietHoursStart: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Quiet Hours End (IST)</Label>
                  <Input
                    type="time"
                    value={state.settings.quietHoursEnd}
                    onChange={(e) => updateSettings({ quietHoursEnd: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Daily Marketing Cap / Customer</Label>
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={state.settings.dailyMarketingCapPerCustomer}
                    onChange={(e) =>
                      updateSettings({ dailyMarketingCapPerCustomer: Number(e.target.value) || 1 })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Opt-Out Keywords</Label>
                  <Input
                    value={state.settings.optOutKeywords}
                    onChange={(e) => updateSettings({ optOutKeywords: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === "notifications" && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Notification Preferences</h3>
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
                  className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm text-foreground"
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
              <h3 className="text-sm font-semibold text-foreground">Data Export &amp; Reset</h3>
              <p className="text-xs text-muted-foreground">
                Export the complete isolated demo snapshot as JSON, or reset demo state back to the initial El Colonia presentation seed.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={downloadJson}>
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Export JSON Snapshot
                </Button>
                <Button size="sm" variant="outline" onClick={resetDemo}>
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Reset Demo Data
                </Button>
              </div>
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-md border border-status-good/25 bg-status-good/10 p-3.5 text-xs text-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-status-good" />
                <div>
                  <p className="font-semibold">Security Architecture Active</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Server-side AES-256-GCM encryption for API tokens, constant-time HMAC-SHA256 webhook verification (Meta + WooCommerce), SSRF URL blocking, Supabase Row-Level Security, and strict separation of Demo Mode from live APIs.
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-semibold text-foreground">Recent Audit Log</h4>
                <div className="divide-y divide-border rounded-md border border-border">
                  {state.auditLogs.slice(0, 12).map((log) => (
                    <div key={log.id} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                      <span className="truncate text-foreground">
                        <strong>{log.actor}</strong> · {log.action} ({log.resource})
                      </span>
                      <span className="shrink-0 tabular-nums text-[10px] text-muted-foreground">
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
    </div>
  );
}
