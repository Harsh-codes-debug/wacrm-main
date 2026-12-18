"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  MessageSquare,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import {
  buildConsistentDailySeries,
  computeNeedsAttention,
  computePeriodKpis,
} from "@/lib/demo/metrics";
import { formatInr } from "@/lib/elcolonia/brand";
import type { EcOrderStatus } from "@/lib/demo/types";
import { OrderStatusBadge } from "./status-badges";
import { cn } from "@/lib/utils";

type RangeOption = 7 | 14 | 30;

const ORDER_STATUS_ORDER: Array<{ status: EcOrderStatus; label: string; bar: string }> = [
  { status: "pending_payment", label: "Pending payment", bar: "bg-status-warning" },
  { status: "confirmed", label: "Confirmed", bar: "bg-zinc-600 dark:bg-zinc-300" },
  { status: "processing", label: "Processing", bar: "bg-zinc-500" },
  { status: "shipped", label: "Shipped", bar: "bg-zinc-900 dark:bg-zinc-100" },
  { status: "delivered", label: "Delivered", bar: "bg-status-good" },
  { status: "cancelled", label: "Cancelled", bar: "bg-zinc-300 dark:bg-zinc-600" },
  { status: "refunded", label: "Refunded", bar: "bg-status-critical" },
];

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatAxisDate(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

function formatRelative(iso: string, nowMs: number): string {
  const mins = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function DeltaLabel({ pct, range }: { pct: number | null; range: RangeOption }) {
  if (pct === null) {
    return (
      <span className="text-[12px] text-muted-foreground">
        No prior {range}d data
      </span>
    );
  }
  const positive = pct >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-0.5 text-[12px] tabular-nums">
      <Icon
        className={cn(
          "h-3.5 w-3.5",
          positive ? "text-status-good" : "text-status-critical",
        )}
      />
      <span className={positive ? "font-medium text-status-good" : "font-medium text-status-critical"}>
        {positive ? "+" : ""}
        {pct}%
      </span>
      <span className="text-muted-foreground">vs prior {range}d</span>
    </span>
  );
}

export function OverviewView() {
  const { state } = useDemo();
  const [range, setRange] = useState<RangeOption>(30);
  const [now] = useState(() => Date.now());

  const kpis = useMemo(
    () => computePeriodKpis(state, range, now),
    [state, range, now],
  );

  const attention = useMemo(() => computeNeedsAttention(state), [state]);

  const series = useMemo(
    () => buildConsistentDailySeries(state.orders, state.abandonedCarts, range, now),
    [state.orders, state.abandonedCarts, range, now],
  );

  const chartData = useMemo(
    () =>
      series.map((d) => ({
        date: d.date,
        label: formatAxisDate(d.date),
        sales: d.revenueInr,
        recovered: d.recoveredInr,
        orders: d.orders,
      })),
    [series],
  );

  const statusCounts = useMemo(() => {
    const counts = new Map<EcOrderStatus, number>();
    for (const o of state.orders) {
      counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
    }
    return counts;
  }, [state.orders]);

  const totalOrderCount = Math.max(1, state.orders.length);

  const recentOrders = useMemo(
    () =>
      [...state.orders]
        .sort((a, b) => (a.orderDate < b.orderDate ? 1 : -1))
        .slice(0, 6),
    [state.orders],
  );

  const recentConversations = useMemo(
    () =>
      [...state.conversations]
        .sort((a, b) => (a.lastMessageAt < b.lastMessageAt ? 1 : -1))
        .slice(0, 5),
    [state.conversations],
  );

  const attentionItems = [
    {
      label: "Unread messages",
      count: attention.unreadMessages,
      href: "/inbox?filter=unread",
      icon: MessageSquare,
      accent: attention.unreadMessages > 0 ? "text-whatsapp" : "text-muted-foreground",
    },
    {
      label: "Orders awaiting fulfilment",
      count: attention.ordersAwaitingFulfilment,
      href: "/orders?status=awaiting",
      icon: ShoppingBag,
      accent: attention.ordersAwaitingFulfilment > 0 ? "text-status-warning" : "text-muted-foreground",
    },
    {
      label: "Abandoned carts",
      count: attention.abandonedCarts,
      href: "/abandoned-carts",
      icon: ShoppingCart,
      accent: attention.abandonedCarts > 0 ? "text-foreground" : "text-muted-foreground",
    },
    {
      label: "Failed automations",
      count: attention.failedAutomations,
      href: "/automations?filter=failed",
      icon: AlertTriangle,
      accent: attention.failedAutomations > 0 ? "text-status-critical" : "text-muted-foreground",
    },
  ];

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      {/* Header + Date filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Overview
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

      {/* 4 Primary KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Total sales</p>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-foreground">
            {formatInr(kpis.totalSales)}
          </p>
          <div className="mt-1">
            <DeltaLabel pct={kpis.salesDeltaPct} range={range} />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Total orders</p>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-foreground">
            {kpis.totalOrders}
          </p>
          <div className="mt-1">
            <DeltaLabel pct={kpis.ordersDeltaPct} range={range} />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">New customers</p>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-foreground">
            {kpis.newCustomers}
          </p>
          <div className="mt-1">
            <DeltaLabel pct={kpis.customersDeltaPct} range={range} />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Recovered revenue</p>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-foreground">
            {formatInr(kpis.recoveredRevenue)}
          </p>
          <div className="mt-1">
            <DeltaLabel pct={kpis.recoveredDeltaPct} range={range} />
          </div>
        </div>
      </div>

      {/* Needs attention */}
      <section aria-labelledby="needs-attention-heading" className="rounded-lg border border-border bg-card">
        <div className="border-b border-border px-4 py-2.5">
          <h2 id="needs-attention-heading" className="text-[13px] font-semibold text-foreground">
            Needs attention
          </h2>
        </div>
        <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {attentionItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon className={cn("h-4 w-4 shrink-0", item.accent)} />
                  <span className="truncate text-[13px] text-foreground">
                    {item.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-[14px] font-semibold tabular-nums text-foreground">
                    {item.count}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Chart + Order status summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-lg border border-border bg-card p-4 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-foreground">
              Sales performance
            </h2>
            <div className="flex items-center gap-4 text-[12px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-foreground" />
                Sales ({range}d)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-status-good" />
                Recovered carts
              </span>
            </div>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tickFormatter={(v: number) =>
                    v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `₹${v}`
                  }
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: "var(--popover-foreground)",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                  }}
                  formatter={(value, name) => [
                    formatInr(Number(value ?? 0)),
                    name === "sales" ? "Sales" : "Recovered",
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--foreground)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3.5 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="recovered"
                  stroke="var(--status-good)"
                  strokeWidth={1.75}
                  dot={false}
                  activeDot={{ r: 3.5 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-foreground">
              Order status summary
            </h2>
            <Link
              href="/orders"
              className="text-[12px] text-muted-foreground hover:text-foreground hover:underline"
            >
              All ({state.orders.length})
            </Link>
          </div>
          <div className="space-y-2.5">
            {ORDER_STATUS_ORDER.map((item) => {
              const count = statusCounts.get(item.status) ?? 0;
              const pct = Math.round((count / totalOrderCount) * 100);
              return (
                <Link
                  key={item.status}
                  href={`/orders?status=${item.status}`}
                  className="block group"
                >
                  <div className="mb-1 flex items-center justify-between text-[12.5px]">
                    <span className="text-foreground group-hover:underline">
                      {item.label}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {count} <span className="text-[11px]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full transition-all", item.bar)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent orders + Recent conversations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="overflow-hidden rounded-lg border border-border bg-card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-[15px] font-semibold text-foreground">
              Recent orders
            </h2>
            <Link
              href="/orders"
              className="text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                  <th className="px-4 py-2">Order</th>
                  <th className="px-4 py-2">Customer</th>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-medium">
                      <Link
                        href={`/orders?q=${encodeURIComponent(order.orderNumber)}`}
                        className="text-foreground hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-foreground">
                      {order.customerName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">
                      {formatShortDate(order.orderDate)}
                    </td>
                    <td className="px-4 py-2.5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium tabular-nums text-foreground">
                      {formatInr(order.totalInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-[15px] font-semibold text-foreground">
              Recent conversations
            </h2>
            <Link
              href="/inbox"
              className="text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              Open inbox
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentConversations.map((conv) => (
              <Link
                key={conv.id}
                href={`/inbox?c=${encodeURIComponent(conv.id)}`}
                className="block px-4 py-2.5 transition-colors hover:bg-muted/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {conv.unreadCount > 0 && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-whatsapp" />
                    )}
                    <span
                      className={cn(
                        "truncate text-[13px]",
                        conv.unreadCount > 0
                          ? "font-semibold text-foreground"
                          : "font-medium text-foreground",
                      )}
                    >
                      {conv.customerName}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11.5px] text-muted-foreground tabular-nums">
                    {formatRelative(conv.lastMessageAt, now)}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                  {conv.lastMessageText}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
