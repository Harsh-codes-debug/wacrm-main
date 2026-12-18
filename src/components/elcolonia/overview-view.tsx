"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Clock,
  MessageSquare,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Users,
} from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import { DemoDataTag, OrderStatusBadge } from "./status-badges";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type RangeOption = 7 | 14 | 30;

export function OverviewView() {
  const { state, isDemo } = useDemo();
  const [range, setRange] = useState<RangeOption>(30);
  const [now] = useState(() => Date.now());

  const metricsSlice = useMemo(
    () => state.dailyMetrics.slice(-range),
    [state.dailyMetrics, range],
  );

  const chartData = useMemo(
    () =>
      metricsSlice.map((d) => ({
        label: d.date.slice(5),
        revenue: d.revenueInr,
        recovered: d.recoveredInr,
        orders: d.orders,
      })),
    [metricsSlice],
  );

  const kpis = useMemo(() => {
    const totalRevenue = metricsSlice.reduce((s, d) => s + d.revenueInr, 0);
    const totalOrders = metricsSlice.reduce((s, d) => s + d.orders, 0);
    const recoveredRevenue = metricsSlice.reduce((s, d) => s + d.recoveredInr, 0);
    const totalConversations = metricsSlice.reduce(
      (s, d) => s + d.conversations,
      0,
    );
    const pendingOrders = state.orders.filter(
      (o) =>
        o.status === "pending_payment" ||
        o.status === "confirmed" ||
        o.status === "processing",
    ).length;
    const completedOrders = state.orders.filter(
      (o) => o.status === "delivered",
    ).length;
    const activeCarts = state.abandonedCarts.filter(
      (c) => c.recoveryStatus === "abandoned" || c.recoveryStatus === "reminded",
    ).length;
    const sentCampaigns = state.campaigns.reduce((s, c) => s + c.sentCount, 0);
    const readCampaigns = state.campaigns.reduce((s, c) => s + c.readCount, 0);
    const readRate =
      sentCampaigns > 0 ? Math.round((readCampaigns / sentCampaigns) * 100) : 0;
    const newCustomers = state.customers.filter((c) => {
      const days =
        (now - new Date(c.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      return days <= range;
    }).length;

    return {
      totalCustomers: state.customers.length,
      newCustomers,
      totalOrders,
      pendingOrders,
      completedOrders,
      totalRevenue,
      totalConversations,
      activeCarts,
      recoveredRevenue,
      readRate,
      responseRate: 92,
    };
  }, [metricsSlice, state.abandonedCarts, state.campaigns, state.customers, state.orders, range, now]);

  const orderStatusBreakdown = useMemo(() => {
    const counts: Record<string, number> = {
      Pending: 0,
      Confirmed: 0,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
      Refunded: 0,
    };
    for (const o of state.orders) {
      if (o.status === "pending_payment") counts.Pending++;
      else if (o.status === "confirmed") counts.Confirmed++;
      else if (o.status === "processing") counts.Processing++;
      else if (o.status === "shipped") counts.Shipped++;
      else if (o.status === "delivered") counts.Delivered++;
      else if (o.status === "refunded" || o.status === "cancelled") counts.Refunded++;
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [state.orders]);

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      {/* Header & Date Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Store &amp; Messaging Snapshot
            </h2>
            {isDemo && <DemoDataTag />}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Consolidated view of orders, WhatsApp engagement, and cart recovery for El Colonia.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            {([7, 14, 30] as RangeOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRange(opt)}
                className={cn(
                  "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                  range === opt
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {opt} days
              </button>
            ))}
          </div>
          <Link href="/orders">
            <Button size="sm" variant="outline">
              View Orders
              <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Primary KPI Strip (single unified hairline grid — no boxed card soup) */}
      <section className="grid grid-cols-2 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0 lg:divide-x">
        <KpiCell
          label="Total Revenue"
          value={formatInr(kpis.totalRevenue)}
          sub={`Last ${range}d (demo)`}
          icon={TrendingUp}
        />
        <KpiCell
          label="Total Orders"
          value={String(kpis.totalOrders)}
          sub={`${kpis.pendingOrders} active · ${kpis.completedOrders} delivered`}
          icon={ShoppingBag}
        />
        <KpiCell
          label="Total Customers"
          value={String(kpis.totalCustomers)}
          sub={`+${kpis.newCustomers} in ${range}d`}
          icon={Users}
        />
        <KpiCell
          label="WhatsApp Chats"
          value={String(kpis.totalConversations)}
          sub={`${kpis.responseRate}% response rate`}
          icon={MessageSquare}
        />
        <KpiCell
          label="Abandoned Carts"
          value={String(kpis.activeCarts)}
          sub="Awaiting recovery"
          icon={ShoppingCart}
        />
        <KpiCell
          label="Recovered Revenue"
          value={formatInr(kpis.recoveredRevenue)}
          sub={`${kpis.readRate}% campaign read`}
          icon={Clock}
        />
      </section>

      {/* Main Analytics Grid */}
      <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        {/* Revenue Trend */}
        <section className="rounded-lg border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Sales &amp; Cart Recovery Trend
              </h3>
              <p className="text-xs text-muted-foreground">
                Daily revenue vs. recovered abandoned cart value (INR)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#2f5e4e]" />
                Recovered
              </span>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="elcRevFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a67c2e" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#a67c2e" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "var(--popover-foreground)",
                  }}
                  formatter={(value) => formatInr(Number(value ?? 0))}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#a67c2e"
                  strokeWidth={2}
                  fill="url(#elcRevFill)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="recovered"
                  name="Recovered"
                  stroke="#2f5e4e"
                  strokeWidth={1.75}
                  fill="transparent"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Order Status Breakdown */}
        <section className="rounded-lg border border-border bg-card p-5">
          <div className="pb-4">
            <h3 className="text-sm font-semibold text-foreground">
              Orders by Fulfillment Stage
            </h3>
            <p className="text-xs text-muted-foreground">
              Current snapshot across {state.orders.length} sample orders
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orderStatusBreakdown} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "var(--popover-foreground)",
                  }}
                />
                <Bar dataKey="count" name="Orders" fill="var(--primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Bottom Operational Split: Recent Orders + Campaign & Activity */}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Recent Orders Table */}
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h3 className="text-sm font-semibold text-foreground">
              Recent Orders
            </h3>
            <Link
              href="/orders"
              className="text-xs font-medium text-primary hover:underline"
            >
              Manage all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-card-2 text-xs font-medium text-muted-foreground">
                  <th className="px-5 py-2.5">Order</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {state.orders.slice(0, 5).map((ord) => (
                  <tr key={ord.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-5 py-3 font-medium tabular-nums text-foreground">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {ord.customerName}
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums text-foreground">
                      {formatInr(ord.totalInr)}
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={ord.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Campaign Performance & Activity */}
        <section className="flex flex-col rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h3 className="text-sm font-semibold text-foreground">
              Recent Activity &amp; Campaigns
            </h3>
            <Link
              href="/campaigns"
              className="text-xs font-medium text-primary hover:underline"
            >
              Campaigns
            </Link>
          </div>
          <div className="divide-y divide-border">
            {state.campaigns.slice(0, 2).map((cmp) => {
              const readPct = cmp.sentCount
                ? Math.round((cmp.readCount / cmp.sentCount) * 100)
                : 0;
              return (
                <div key={cmp.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {cmp.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {cmp.audienceSegment}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-xs font-semibold text-foreground">
                      {cmp.status === "scheduled" ? "Scheduled" : `${readPct}% read`}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {cmp.attributedRevenueInr > 0
                        ? formatInr(cmp.attributedRevenueInr)
                        : `${cmp.totalRecipients} queued`}
                    </p>
                  </div>
                </div>
              );
            })}
            {state.auditLogs.slice(0, 3).map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-xs">
                <div className="min-w-0">
                  <span className="font-medium text-foreground">{log.actor}</span>{" "}
                  <span className="text-muted-foreground">
                    · {log.action.replaceAll("_", " ").toLowerCase()} ({log.resource})
                  </span>
                </div>
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                  {new Date(log.timestamp).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function KpiCell({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub: string;
  icon: typeof TrendingUp;
}) {
  return (
    <div className="flex flex-col gap-1 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Icon className="h-3.5 w-3.5 text-primary/80" />
      </div>
      <p className="text-xl font-semibold tracking-tight tabular-nums text-foreground">
        {value}
      </p>
      <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
    </div>
  );
}
