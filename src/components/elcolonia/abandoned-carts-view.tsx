"use client";

import { useMemo } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import { CartStatusBadge, ConsentBadge } from "./status-badges";
import { Button } from "@/components/ui/button";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AbandonedCartsView() {
  const { state, sendCartReminder, markCartRecovered } = useDemo();

  const summary = useMemo(() => {
    const active = state.abandonedCarts.filter(
      (c) => c.recoveryStatus === "abandoned" || c.recoveryStatus === "reminded",
    );
    const recovered = state.abandonedCarts.filter(
      (c) => c.recoveryStatus === "recovered",
    );
    return {
      activeCount: active.length,
      recoverableInr: active.reduce((s, c) => s + c.cartTotalInr, 0),
      recoveredCount: recovered.length,
      recoveredInr: recovered.reduce((s, c) => s + c.cartTotalInr, 0),
    };
  }, [state.abandonedCarts]);

  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
        Abandoned carts
      </h1>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Active abandoned carts</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-foreground">
            {summary.activeCount}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Recoverable value</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-foreground">
            {formatInr(summary.recoverableInr)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">
            Recovered ({summary.recoveredCount} carts)
          </p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-status-good">
            {formatInr(summary.recoveredInr)}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Items</th>
                <th className="px-4 py-2.5">Abandoned</th>
                <th className="px-4 py-2.5">Consent</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Value</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.abandonedCarts.map((c) => (
                <tr key={c.id} className="hover:bg-muted/40">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-foreground">{c.customerName}</p>
                    <p className="text-[11.5px] text-muted-foreground">{c.customerPhone}</p>
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-2.5 text-muted-foreground">
                    {c.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">
                    {formatDate(c.abandonedAt)}
                  </td>
                  <td className="px-4 py-2.5">
                    <ConsentBadge status={c.consentStatus} />
                  </td>
                  <td className="px-4 py-2.5">
                    <CartStatusBadge status={c.recoveryStatus} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium tabular-nums text-foreground">
                    {formatInr(c.cartTotalInr)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {c.recoveryStatus !== "recovered" && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 text-[12px]"
                            disabled={c.consentStatus === "opted_out"}
                            onClick={() => {
                              const res = sendCartReminder(c.id);
                              if (!res.ok) toast.error(res.reason ?? "Blocked");
                              else toast.info("Reminder simulated in Demo Mode (0 live messages sent).");
                            }}
                          >
                            <Send className="h-3 w-3" />
                            Remind
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 text-[12px]"
                            onClick={() => {
                              markCartRecovered(c.id);
                              toast.success("Cart marked recovered.");
                            }}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Recover
                          </Button>
                        </>
                      )}
                      {c.recoveryStatus === "recovered" && (
                        <span className="text-[12px] text-muted-foreground">
                          {c.recoveredOrderNumber}
                        </span>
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
