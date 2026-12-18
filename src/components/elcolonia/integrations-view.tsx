"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Bot,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { DemoDataTag } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function IntegrationsView() {
  const {
    state,
    isDemo,
    updateSettings,
    runSimulatedWooSync,
    testSimulatedWooConnection,
  } = useDemo();
  const [storeUrl, setStoreUrl] = useState(state.settings.woocommerceStoreUrl);
  const [consumerKey, setConsumerKey] = useState("");
  const [consumerSecret, setConsumerSecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSaveWoo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo) {
      updateSettings({ woocommerceStoreUrl: storeUrl });
      toast.info(
        "Demo Mode: URL saved locally only. No API secrets are stored or sent to any server.",
      );
      setConsumerKey("");
      setConsumerSecret("");
      setWebhookSecret("");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/woocommerce/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeUrl,
          consumerKey,
          consumerSecret,
          webhookSecret,
          syncOptions: {
            customers: state.settings.woocommerceAutoSyncCustomers,
            products: state.settings.woocommerceAutoSyncProducts,
            orders: state.settings.woocommerceAutoSyncOrders,
            inventory: state.settings.woocommerceAutoSyncInventory,
          },
          isEnabled: true,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) throw new Error(data.error || "Could not save WooCommerce settings.");
      toast.success(data.message || "WooCommerce configuration encrypted and saved.");
      setConsumerKey("");
      setConsumerSecret("");
      setWebhookSecret("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleTestWoo = async () => {
    if (isDemo) {
      const result = testSimulatedWooConnection();
      toast.warning(result.message);
      return;
    }
    const res = await fetch("/api/woocommerce/test", { method: "POST" });
    const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
    if (res.ok && data.ok) toast.success(data.message || "Connection verified!");
    else toast.error(data.error || "Connection test failed.");
  };

  const handleSync = async (entity: "customers" | "products" | "orders" | "inventory") => {
    if (isDemo) {
      runSimulatedWooSync(entity);
      toast.info(`Simulated ${entity} sync recorded (Demo Mode).`);
      return;
    }
    const res = await fetch("/api/woocommerce/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity }),
    });
    const data = (await res.json()) as { ok?: boolean; count?: number; error?: string };
    if (res.ok && data.ok) toast.success(`Synced ${data.count ?? 0} ${entity} record(s).`);
    else toast.error(data.error || "Sync failed.");
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Integrations &amp; Webhooks
          </h2>
          {isDemo && <DemoDataTag />}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect the upcoming WordPress + WooCommerce storefront, Official Meta WhatsApp Cloud API, and optional AI provider.
        </p>
      </div>

      {/* Status Cards Strip */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShoppingBag className="h-4 w-4 text-primary" />
              WooCommerce REST v3
            </span>
            <span className="rounded-full border border-status-warning/30 bg-status-warning/10 px-2 py-0.5 text-[10px] font-medium text-status-warning">
              Not connected
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Prepared for the proposed WordPress + WooCommerce redesign. Live elcolonia.in is not modified.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
              <MessageSquare className="h-4 w-4 text-primary" />
              WhatsApp Cloud API
            </span>
            <span className="rounded-full border border-status-warning/30 bg-status-warning/10 px-2 py-0.5 text-[10px] font-medium text-status-warning">
              {isDemo ? "Demo / Disabled" : "Setup pending"}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Official Meta Business Platform integration only — HMAC-SHA256 verified webhooks.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
              <Bot className="h-4 w-4 text-primary" />
              AI Provider (Optional)
            </span>
            <span className="rounded-full border border-border bg-card-2 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {state.settings.aiProvider === "none" ? "Offline simulator" : state.settings.aiProvider}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Bring your own OpenAI, Anthropic, or compatible key — encrypted server-side with AES-256-GCM.
          </p>
        </div>
      </section>

      {/* WooCommerce Connection Form */}
      <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <form
          onSubmit={handleSaveWoo}
          className="space-y-4 rounded-lg border border-border bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                WooCommerce API Configuration
              </h3>
              <p className="text-xs text-muted-foreground">
                Credentials are encrypted at rest on the server and never exposed to the browser.
              </p>
            </div>
            <KeyRound className="h-4 w-4 text-muted-foreground" />
          </div>

          <div className="space-y-1.5">
            <Label>Store URL (HTTPS required)</Label>
            <Input
              value={storeUrl}
              onChange={(e) => setStoreUrl(e.target.value)}
              placeholder="https://elcolonia.in"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Consumer Key (ck_...)</Label>
              <Input
                type="password"
                value={consumerKey}
                onChange={(e) => setConsumerKey(e.target.value)}
                placeholder="ck_••••••••••••••••"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Consumer Secret (cs_...)</Label>
              <Input
                type="password"
                value={consumerSecret}
                onChange={(e) => setConsumerSecret(e.target.value)}
                placeholder="cs_••••••••••••••••"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Webhook Secret (X-WC-Webhook-Signature)</Label>
            <Input
              type="password"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              placeholder="Random HMAC signing secret"
            />
          </div>

          <div className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2">
            {(
              [
                ["woocommerceAutoSyncOrders", "Sync Orders & Statuses"],
                ["woocommerceAutoSyncProducts", "Sync Products"],
                ["woocommerceAutoSyncCustomers", "Sync Customers"],
                ["woocommerceAutoSyncInventory", "Sync Inventory"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs text-foreground"
              >
                <span>{label}</span>
                <Switch
                  checked={state.settings[key]}
                  onCheckedChange={(v) => updateSettings({ [key]: v })}
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : isDemo ? "Save Demo Preview" : "Save Encrypted Keys"}
            </Button>
            <Button type="button" variant="outline" onClick={handleTestWoo}>
              Test Connection
            </Button>
          </div>
        </form>

        {/* Sync Controls & Endpoints */}
        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground">
              Manual Sync Triggers
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {isDemo
                ? "Runs simulated log entries only in Demo Mode."
                : "Pulls up to 50 recent records from WooCommerce REST API v3."}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(["customers", "products", "orders", "inventory"] as const).map(
                (entity) => (
                  <Button
                    key={entity}
                    variant="outline"
                    size="sm"
                    onClick={() => handleSync(entity)}
                    className="justify-start capitalize"
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    Sync {entity}
                  </Button>
                ),
              )}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-5">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-status-good" />
              Webhook Receiver Endpoints
            </h3>
            <div className="mt-3 space-y-2 text-xs">
              <div>
                <p className="text-muted-foreground">WooCommerce Webhook URL</p>
                <code className="mt-0.5 block overflow-x-auto rounded border border-border bg-card-2 px-2 py-1.5 text-[11px]">
                  /api/woocommerce/webhook?accountId=&lt;YOUR_ACCOUNT_ID&gt;
                </code>
              </div>
              <div>
                <p className="text-muted-foreground">WhatsApp Cloud Webhook URL</p>
                <code className="mt-0.5 block overflow-x-auto rounded border border-border bg-card-2 px-2 py-1.5 text-[11px]">
                  /api/whatsapp/webhook
                </code>
              </div>
            </div>
          </section>
        </div>
      </section>

      {/* Logs Split */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border bg-card-2 px-4 py-3 text-sm font-semibold text-foreground">
            Synchronization Logs
          </div>
          <div className="divide-y divide-border">
            {state.syncLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <p className="font-medium capitalize text-foreground">
                    {log.entity} ({log.status}) · {log.recordsProcessed} records
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{log.message}</p>
                </div>
                <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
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
          <div className="border-b border-border bg-card-2 px-4 py-3 text-sm font-semibold text-foreground">
            Recent Webhook Events (Idempotency Protected)
          </div>
          <div className="divide-y divide-border">
            {state.webhookEvents.slice(0, 6).map((ev) => (
              <div key={ev.id} className="flex items-start justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <p className="flex items-center gap-1.5 font-medium text-foreground">
                    <CheckCircle2 className="h-3.5 w-3.5 text-status-good" />
                    <span className="font-mono">{ev.topic}</span>
                    {ev.duplicate && (
                      <span className="rounded bg-status-warning/15 px-1.5 py-0.5 text-[10px] text-status-warning">
                        Duplicate ignored
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{ev.summary}</p>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {ev.source}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
