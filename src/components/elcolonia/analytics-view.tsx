"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import { DemoDataTag } from "./status-badges";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AnalyticsView() {
  const { state } = useDemo();
  const [range, setRange] = useState<7 | 14 | 30>(30);

  const slice = useMemo(() => state.dailyMetrics.slice(-range), [state.dailyMetrics, range]);

  const categoryRevenue = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of state.orders) {
      if (o.status === "cancelled" || o.status === "refunded") continue;
      for (const item of o.items) {
        const prod = state.products.find((p) => p.id === item.productId);
        const cat = prod?.category ?? "Other";
        map.set(cat, (map.get(cat) ?? 0) + item.unitPriceInr * item.quantity);
      }
    }
    return Array.from(map.entries())
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [state.orders, state.products]);

  const totals = useMemo(() => {
    const rev = slice.reduce((s, d) => s + d.revenueInr, 0);
    const ord = slice.reduce((s, d) => s + d.orders, 0);
    const rec = slice.reduce((s, d) => s + d.recoveredInr, 0);
    const conv = slice.reduce((s, d) => s + d.conversations, 0);
    return {
      revenue: rev,
      orders: ord,
      aov: ord ? Math.round(rev / ord) : 0,
      recovered: rec,
      conversations: conv,
    };
  }, [slice]);

  const exportCsv = () => {
    const lines = [
      "date,revenue_inr,orders,conversations,abandoned_carts,recovered_inr",
      ...slice.map((d) =>
        [d.date, d.revenueInr, d.orders, d.conversations, d.abandonedCarts, d.recoveredInr].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `elcolonia-demo-analytics-${range}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported analytics CSV.");
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Commerce &amp; WhatsApp Analytics
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Sales trends, category contribution, campaign engagement, and cart recovery.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            {([7, 14, 30] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRange(opt)}
                className={cn(
                  "rounded px-3 py-1.5 text-xs font-medium",
                  range === opt ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {opt}d
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      <section className="grid grid-cols-2 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs text-muted-foreground">Revenue ({range}d)</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {formatInr(totals.revenue)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground">Average Order Value</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {formatInr(totals.aov)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground">Recovered Carts ({range}d)</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-status-good">
            {formatInr(totals.recovered)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground">WhatsApp Volume</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {totals.conversations}
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground">Revenue by Category (Orders Sample)</h3>
          <div className="mt-4 h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryRevenue} layout="vertical" margin={{ left: 20, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickFormatter={(v) => `₹${v}`}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={110}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <Tooltip formatter={(v) => formatInr(Number(v ?? 0))} />
                <Bar dataKey="revenue" fill="var(--primary)" radius={[0, 4, 4, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground">Campaign Funnel Summary</h3>
          <div className="mt-4 space-y-4">
            {state.campaigns.map((cmp) => {
              const deliv = cmp.sentCount ? Math.round((cmp.deliveredCount / cmp.sentCount) * 100) : 0;
              const read = cmp.sentCount ? Math.round((cmp.readCount / cmp.sentCount) * 100) : 0;
              const reply = cmp.sentCount ? Math.round((cmp.repliedCount / cmp.sentCount) * 100) : 0;
              return (
                <div key={cmp.id} className="space-y-1.5 border-b border-border pb-3 last:border-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{cmp.name}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {cmp.attributedRevenueInr ? formatInr(cmp.attributedRevenueInr) : cmp.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] tabular-nums text-muted-foreground">
                    <span>Delivered: {deliv}%</span>
                    <span>Read: {read}%</span>
                    <span>Replied: {reply}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-primary" style={{ width: `${read}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
