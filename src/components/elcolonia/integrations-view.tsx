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
    <div className="mx-auto max-w-[1360px] space-y-5">
      <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
        Integrations
      </h1>

      <section className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
              WooCommerce REST v3
            </span>
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
              Not connected
            </span>
          </div>
          <p className="mt-2 text-[12.5px] text-muted-foreground">
            Ready for the upcoming WordPress + WooCommerce storefront. Live elcolonia.in is untouched.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              WhatsApp Cloud API
            </span>
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
              {isDemo ? "Disabled in demo" : "Setup pending"}
            </span>
          </div>
          <p className="mt-2 text-[12.5px] text-muted-foreground">
            Official Meta Business Platform API with HMAC-SHA256 webhook verification.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
              <Bot className="h-4 w-4 text-muted-foreground" />
              AI Provider
            </span>
            <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {state.settings.aiProvider === "none" ? "Offline simulator" : state.settings.aiProvider}
            </span>
          </div>
          <p className="mt-2 text-[12.5px] text-muted-foreground">
            Optional OpenAI, Anthropic, or compatible key encrypted server-side with AES-256-GCM.
          </p>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <form
          onSubmit={handleSaveWoo}
          className="space-y-4 rounded-lg border border-border bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-foreground">
                WooCommerce API configuration
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Keys are encrypted server-side and never exposed to client code.
              </p>
            </div>
            <KeyRound className="h-4 w-4 text-muted-foreground" />
          </div>

          <div className="space-y-1">
            <Label htmlFor="woo-url">Store URL (HTTPS)</Label>
            <Input
              id="woo-url"
              value={storeUrl}
              onChange={(e) => setStoreUrl(e.target.value)}
              placeholder="https://elcolonia.in"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="woo-ck">Consumer key</Label>
              <Input
                id="woo-ck"
                type="password"
                value={consumerKey}
                onChange={(e) => setConsumerKey(e.target.value)}
                placeholder="ck_••••••••••••••••"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="woo-cs">Consumer secret</Label>
              <Input
                id="woo-cs"
                type="password"
                value={consumerSecret}
                onChange={(e) => setConsumerSecret(e.target.value)}
                placeholder="cs_••••••••••••••••"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="woo-wh">Webhook secret</Label>
            <Input
              id="woo-wh"
              type="password"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              placeholder="HMAC signing secret"
            />
          </div>

          <div className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2">
            {(
              [
                ["woocommerceAutoSyncOrders", "Sync orders & statuses"],
                ["woocommerceAutoSyncProducts", "Sync products"],
                ["woocommerceAutoSyncCustomers", "Sync customers"],
                ["woocommerceAutoSyncInventory", "Sync inventory"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-[12.5px] text-foreground"
              >
                <span>{label}</span>
                <Switch
                  checked={state.settings[key]}
                  onCheckedChange={(v) => updateSettings({ [key]: v })}
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Saving…" : isDemo ? "Save preview" : "Save encrypted keys"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleTestWoo}>
              Test connection
            </Button>
          </div>
        </form>

        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="text-[14px] font-semibold text-foreground">
              Manual sync triggers
            </h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {isDemo
                ? "Creates simulated log entries only in Demo Mode."
                : "Fetches up to 50 recent records from WooCommerce REST API v3."}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(["customers", "products", "orders", "inventory"] as const).map(
                (entity) => (
                  <Button
                    key={entity}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSync(entity)}
                    className="justify-start capitalize"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {entity}
                  </Button>
                ),
              )}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-status-good" />
              Webhook endpoints
            </h2>
            <div className="mt-3 space-y-2.5 text-[12px]">
              <div>
                <p className="text-muted-foreground">WooCommerce webhook URL</p>
                <code className="mt-1 block overflow-x-auto rounded border border-border bg-muted/60 px-2.5 py-1.5 font-mono text-[11.5px]">
                  /api/woocommerce/webhook?accountId=&lt;YOUR_ACCOUNT_ID&gt;
                </code>
              </div>
              <div>
                <p className="text-muted-foreground">WhatsApp Cloud webhook URL</p>
                <code className="mt-1 block overflow-x-auto rounded border border-border bg-muted/60 px-2.5 py-1.5 font-mono text-[11.5px]">
                  /api/whatsapp/webhook
                </code>
              </div>
            </div>
          </section>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-[13px] font-semibold text-foreground">
            Synchronization logs
          </div>
          <div className="divide-y divide-border">
            {state.syncLogs.slice(0, 6).map((log) => (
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
            {state.webhookEvents.slice(0, 6).map((ev) => (
              <div key={ev.id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                <div>
                  <p className="flex items-center gap-1.5 font-medium text-foreground">
                    <CheckCircle2 className="h-3.5 w-3.5 text-status-good" />
                    <span className="font-mono text-[12px]">{ev.topic}</span>
                    {ev.duplicate && (
                      <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10.5px] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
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
    </div>
  );
}
