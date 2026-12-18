"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDemo } from "@/lib/demo/demo-store";
import { buildConsistentDailySeries, computePeriodKpis } from "@/lib/demo/metrics";
import { formatInr } from "@/lib/elcolonia/brand";
import { cn } from "@/lib/utils";

type RangeOption = 7 | 14 | 30;

export function AnalyticsView() {
  const { state } = useDemo();
  const [range, setRange] = useState<RangeOption>(30);
  const [now] = useState(() => Date.now());

  const series = useMemo(
    () => buildConsistentDailySeries(state.orders, state.abandonedCarts, range, now),
    [state.orders, state.abandonedCarts, range, now],
  );
  const kpis = useMemo(
    () => computePeriodKpis(state, range, now),
    [state, range, now],
  );

  const chartData = useMemo(
    () =>
      series.map((d) => ({
        label: new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        }),
        sales: d.revenueInr,
        recovered: d.recoveredInr,
        orders: d.orders,
      })),
    [series],
  );

  const aov = kpis.totalOrders > 0 ? Math.round(kpis.totalSales / kpis.totalOrders) : 0;

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Analytics
        </h1>
        <div
          role="group"
          aria-label="Date range"
          className="inline-flex rounded-md border border-border bg-card p-0.5"
        >
          {([7, 14, 30] as RangeOption[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setRange(opt)}
              className={cn(
                "rounded px-2.5 py-1 text-[12.5px] font-medium transition-colors",
                range === opt
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {opt}d
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Sales ({range}d)</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-foreground">
            {formatInr(kpis.totalSales)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Orders ({range}d)</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-foreground">
            {kpis.totalOrders}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Average order value</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-foreground">
            {formatInr(aov)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Recovered carts ({range}d)</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-status-good">
            {formatInr(kpis.recoveredRevenue)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="mb-3 text-[15px] font-semibold text-foreground">
            Sales vs recovered cart revenue
          </h2>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={22} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tickFormatter={(v: number) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                  formatter={(v, name) => [formatInr(Number(v ?? 0)), name === "sales" ? "Sales" : "Recovered"]}
                />
                <Line type="monotone" dataKey="sales" stroke="var(--foreground)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="recovered" stroke="var(--status-good)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="mb-3 text-[15px] font-semibold text-foreground">
            Orders per day
          </h2>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} allowDecimals={false} width={32} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="orders" fill="var(--foreground)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
