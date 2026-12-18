"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { CheckCircle2, Send, ShieldAlert } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import { CartStatusBadge, ConsentBadge, DemoDataTag } from "./status-badges";
import { Button } from "@/components/ui/button";

export function AbandonedCartsView() {
  const { state, sendCartReminder, markCartRecovered } = useDemo();

  const summary = useMemo(() => {
    const active = state.abandonedCarts.filter(
      (c) => c.recoveryStatus === "abandoned" || c.recoveryStatus === "reminded",
    );
    const recovered = state.abandonedCarts.filter(
      (c) => c.recoveryStatus === "recovered",
    );
    const valueAtRisk = active.reduce((s, c) => s + c.cartTotalInr, 0);
    const recoveredRevenue = recovered.reduce((s, c) => s + c.cartTotalInr, 0);
    const recoveryRate = state.abandonedCarts.length
      ? Math.round((recovered.length / state.abandonedCarts.length) * 100)
      : 0;
    return {
      activeCount: active.length,
      valueAtRisk,
      recoveredCount: recovered.length,
      recoveredRevenue,
      recoveryRate,
    };
  }, [state.abandonedCarts]);

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Abandoned Cart Recovery
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Consent-aware WhatsApp reminders ({state.settings.abandonedCartDelay1Hours}h →{" "}
            {state.settings.abandonedCartDelay2Hours}h →{" "}
            {state.settings.abandonedCartDelay3Hours}h). Opted-out customers are blocked automatically.
          </p>
        </div>
      </div>

      {/* Recovery KPI Bar */}
      <section className="grid grid-cols-2 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs text-muted-foreground">Active Abandoned Carts</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {summary.activeCount}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground">Revenue at Risk</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {formatInr(summary.valueAtRisk)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground">Recovered Carts</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-status-good">
            {summary.recoveredCount} ({summary.recoveryRate}%)
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground">Recovered Revenue</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {formatInr(summary.recoveredRevenue)}
          </p>
        </div>
      </section>

      {/* Carts Table */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-card-2 text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items in Bag</th>
                <th className="px-4 py-3">Cart Value</th>
                <th className="px-4 py-3">Consent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reminders</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.abandonedCarts.map((cart) => (
                <tr key={cart.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{cart.customerName}</p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {cart.customerPhone}
                    </p>
                  </td>
                  <td className="max-w-[260px] px-4 py-3 text-xs text-muted-foreground">
                    {cart.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    {cart.couponCode && (
                      <span className="ml-1.5 rounded bg-primary-soft px-1.5 py-0.5 text-[10px] font-medium text-primary">
                        {cart.couponCode}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-foreground">
                    {formatInr(cart.cartTotalInr)}
                  </td>
                  <td className="px-4 py-3">
                    <ConsentBadge status={cart.consentStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <CartStatusBadge status={cart.recoveryStatus} />
                    {cart.recoveredOrderNumber && (
                      <p className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">
                        {cart.recoveredOrderNumber}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                    {cart.reminderCount} sent
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {cart.consentStatus === "opted_out" ? (
                        <span className="inline-flex items-center gap-1 text-xs text-status-critical">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Blocked
                        </span>
                      ) : cart.recoveryStatus === "recovered" ? (
                        <span className="inline-flex items-center gap-1 text-xs text-status-good">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Done
                        </span>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const res = sendCartReminder(cart.id);
                              if (!res.ok) {
                                toast.error(res.reason || "Could not send reminder.");
                                return;
                              }
                              toast.info(
                                "Cart reminder simulated (Demo Mode — no real WhatsApp message sent).",
                              );
                            }}
                          >
                            <Send className="mr-1 h-3 w-3" />
                            Remind
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              markCartRecovered(cart.id);
                              toast.success("Marked cart as recovered (Demo Mode).");
                            }}
                          >
                            Mark Recovered
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
