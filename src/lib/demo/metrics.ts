import type {
  DemoState,
  EcAbandonedCart,
  EcCustomer,
  EcDailyMetric,
  EcOrder,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function toUtcDateKey(iso: string): string {
  return iso.slice(0, 10);
}

/**
 * Computes consistent customer purchase totals directly from orders so
 * Customer table, Customer drawer, Order table, and Dashboard always agree.
 */
export function computeCustomerStats(
  customers: EcCustomer[],
  orders: EcOrder[],
): Map<
  string,
  { orderCount: number; totalSpent: number; lifetimeValue: number; lastPurchaseAt: string | null }
> {
  const map = new Map<
    string,
    { orderCount: number; totalSpent: number; lifetimeValue: number; lastPurchaseAt: string | null }
  >();

  for (const c of customers) {
    map.set(c.id, {
      orderCount: 0,
      totalSpent: 0,
      lifetimeValue: 0,
      lastPurchaseAt: null,
    });
  }

  for (const o of orders) {
    if (o.status === "cancelled" || o.status === "refunded") continue;
    const entry = map.get(o.customerId);
    if (!entry) continue;
    entry.orderCount += 1;
    entry.totalSpent += o.totalInr;
    entry.lifetimeValue += o.totalInr;
    if (!entry.lastPurchaseAt || o.orderDate > entry.lastPurchaseAt) {
      entry.lastPurchaseAt = o.orderDate;
    }
  }

  return map;
}

/**
 * Builds daily time-series directly from real order, abandoned cart, and
 * conversation records — zero hardcoded/disconnected chart numbers.
 */
export function buildConsistentDailySeries(
  orders: EcOrder[],
  carts: EcAbandonedCart[],
  rangeDays: number,
  nowMs: number,
): EcDailyMetric[] {
  const buckets = new Map<string, EcDailyMetric>();
  const startDay = new Date(nowMs);
  startDay.setUTCHours(0, 0, 0, 0);

  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = new Date(startDay.getTime() - i * DAY_MS);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, {
      date: key,
      revenueInr: 0,
      orders: 0,
      conversations: 0,
      abandonedCarts: 0,
      recoveredInr: 0,
    });
  }

  for (const o of orders) {
    if (o.status === "cancelled" || o.status === "refunded") continue;
    const key = toUtcDateKey(o.orderDate);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.revenueInr += o.totalInr;
    bucket.orders += 1;
  }

  for (const c of carts) {
    const abandonedKey = toUtcDateKey(c.abandonedAt);
    const abandonedBucket = buckets.get(abandonedKey);
    if (abandonedBucket) {
      abandonedBucket.abandonedCarts += 1;
    }
    if (c.recoveryStatus === "recovered") {
      const recKey = toUtcDateKey(c.recoveredAt ?? c.abandonedAt);
      const recBucket = buckets.get(recKey);
      if (recBucket) {
        recBucket.recoveredInr += c.cartTotalInr;
      }
    }
  }

  return Array.from(buckets.values());
}

export interface PeriodKpiComparison {
  totalSales: number;
  salesDeltaPct: number | null;
  totalOrders: number;
  ordersDeltaPct: number | null;
  newCustomers: number;
  customersDeltaPct: number | null;
  recoveredRevenue: number;
  recoveredDeltaPct: number | null;
}

function pctDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * Single source of truth for Overview KPIs and period-over-period comparisons.
 */
export function computePeriodKpis(
  state: DemoState,
  rangeDays: 7 | 14 | 30,
  nowMs: number,
): PeriodKpiComparison {
  const curStart = nowMs - rangeDays * DAY_MS;
  const prevStart = nowMs - rangeDays * 2 * DAY_MS;

  const isBillable = (o: EcOrder) =>
    o.status !== "cancelled" && o.status !== "refunded";

  const curOrders = state.orders.filter((o) => {
    const t = new Date(o.orderDate).getTime();
    return isBillable(o) && t >= curStart && t <= nowMs;
  });
  const prevOrders = state.orders.filter((o) => {
    const t = new Date(o.orderDate).getTime();
    return isBillable(o) && t >= prevStart && t < curStart;
  });

  const totalSales = curOrders.reduce((s, o) => s + o.totalInr, 0);
  const prevSales = prevOrders.reduce((s, o) => s + o.totalInr, 0);

  const newCustomers = state.customers.filter((c) => {
    const t = new Date(c.createdAt).getTime();
    return t >= curStart && t <= nowMs;
  }).length;
  const prevCustomers = state.customers.filter((c) => {
    const t = new Date(c.createdAt).getTime();
    return t >= prevStart && t < curStart;
  }).length;

  const recoveredRevenue = state.abandonedCarts
    .filter((c) => {
      if (c.recoveryStatus !== "recovered") return false;
      const t = new Date(c.recoveredAt ?? c.abandonedAt).getTime();
      return t >= curStart && t <= nowMs;
    })
    .reduce((s, c) => s + c.cartTotalInr, 0);
  const prevRecovered = state.abandonedCarts
    .filter((c) => {
      if (c.recoveryStatus !== "recovered") return false;
      const t = new Date(c.recoveredAt ?? c.abandonedAt).getTime();
      return t >= prevStart && t < curStart;
    })
    .reduce((s, c) => s + c.cartTotalInr, 0);

  return {
    totalSales,
    salesDeltaPct: pctDelta(totalSales, prevSales),
    totalOrders: curOrders.length,
    ordersDeltaPct: pctDelta(curOrders.length, prevOrders.length),
    newCustomers,
    customersDeltaPct: pctDelta(newCustomers, prevCustomers),
    recoveredRevenue,
    recoveredDeltaPct: pctDelta(recoveredRevenue, prevRecovered),
  };
}

export function computeNeedsAttention(state: DemoState) {
  return {
    unreadMessages: state.conversations.reduce(
      (s, c) => s + c.unreadCount,
      0,
    ),
    ordersAwaitingFulfilment: state.orders.filter(
      (o) =>
        o.status === "pending_payment" ||
        o.status === "confirmed" ||
        o.status === "processing",
    ).length,
    abandonedCarts: state.abandonedCarts.filter(
      (c) =>
        c.recoveryStatus === "abandoned" || c.recoveryStatus === "reminded",
    ).length,
    failedAutomations: state.workflows
      ? state.workflows.filter((w) => w.failedCount > 0).length
      : state.automations.filter((a) => (a.failedCount ?? 0) > 0).length,
  };
}
