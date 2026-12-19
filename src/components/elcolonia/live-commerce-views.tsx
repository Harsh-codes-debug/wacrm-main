"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Plug, RefreshCw, ShoppingBag, ShoppingCart, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatInr } from "@/lib/elcolonia/brand";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge, StockBadge, CartStatusBadge } from "./status-badges";
import type { EcAbandonedCart, EcOrderStatus, EcProduct } from "@/lib/demo/types";

interface LiveOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string | null;
  status: EcOrderStatus;
  payment_status: string;
  total_inr: number;
  ordered_at: string;
}

interface LiveProductRow {
  id: string;
  sku: string;
  name: string;
  category: string;
  price_inr: number;
  stock_qty: number;
  stock_status: EcProduct["stockStatus"];
}

interface LiveCartRow {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  cart_total_inr: number;
  recovery_status: EcAbandonedCart["recoveryStatus"];
  abandoned_at: string;
}

function LiveStateShell({
  title,
  loading,
  error,
  onRetry,
  children,
}: {
  title: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>
      {loading ? (
        <div className="flex h-48 items-center justify-center rounded-lg border border-border bg-card">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-[13px] text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <p className="font-medium">Could not load live data from Supabase.</p>
          <p className="mt-1 text-[12px]">{error}</p>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

export function OrdersLiveView() {
  const [rows, setRows] = useState<LiveOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    supabase
      .from("ec_orders")
      .select("id, order_number, customer_name, customer_phone, status, payment_status, total_inr, ordered_at")
      .order("ordered_at", { ascending: false })
      .limit(100)
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        else setRows((data ?? []) as LiveOrderRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    const id = requestAnimationFrame(load);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <LiveStateShell title="Orders" loading={loading} error={error} onRetry={load}>
      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card px-6 py-14 text-center">
          <ShoppingBag className="mx-auto h-7 w-7 text-muted-foreground" />
          <h2 className="mt-3 text-[15px] font-semibold text-foreground">No orders yet</h2>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-muted-foreground">
            Live accounts never show demo sample orders. Connect your storefront in Integrations to sync real orders automatically.
          </p>
          <Link href="/integrations" className="mt-4 inline-block">
            <Button size="sm">
              <Plug className="h-3.5 w-3.5" />
              Connect storefront
            </Button>
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
                <th className="px-4 py-2.5">Order</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-2.5 font-medium">{o.order_number}</td>
                  <td className="px-4 py-2.5">{o.customer_name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {new Date(o.ordered_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-2.5"><OrderStatusBadge status={o.status} /></td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                    {formatInr(Number(o.total_inr ?? 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </LiveStateShell>
  );
}

export function ProductsLiveView() {
  const [rows, setRows] = useState<LiveProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    supabase
      .from("ec_products")
      .select("id, sku, name, category, price_inr, stock_qty, stock_status")
      .order("updated_at", { ascending: false })
      .limit(100)
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        else setRows((data ?? []) as LiveProductRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    const id = requestAnimationFrame(load);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <LiveStateShell title="Products" loading={loading} error={error} onRetry={load}>
      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card px-6 py-14 text-center">
          <Package className="mx-auto h-7 w-7 text-muted-foreground" />
          <h2 className="mt-3 text-[15px] font-semibold text-foreground">No products synced yet</h2>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-muted-foreground">
            Connect WooCommerce or your custom commerce API to import SKUs, prices, and inventory counts.
          </p>
          <Link href="/integrations" className="mt-4 inline-block">
            <Button size="sm">Open integrations</Button>
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Stock</th>
                <th className="px-4 py-2.5 text-right">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-medium">{p.name}</td>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-muted-foreground">{p.sku}</td>
                  <td className="px-4 py-2.5">{p.category}</td>
                  <td className="px-4 py-2.5"><StockBadge status={p.stock_status} qty={p.stock_qty} /></td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                    {formatInr(Number(p.price_inr ?? 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </LiveStateShell>
  );
}

export function AbandonedCartsLiveView() {
  const [rows, setRows] = useState<LiveCartRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    supabase
      .from("ec_abandoned_carts")
      .select("id, customer_name, customer_phone, cart_total_inr, recovery_status, abandoned_at")
      .order("abandoned_at", { ascending: false })
      .limit(100)
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        else setRows((data ?? []) as LiveCartRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    const id = requestAnimationFrame(load);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <LiveStateShell title="Abandoned carts" loading={loading} error={error} onRetry={load}>
      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card px-6 py-14 text-center">
          <ShoppingCart className="mx-auto h-7 w-7 text-muted-foreground" />
          <h2 className="mt-3 text-[15px] font-semibold text-foreground">No abandoned carts recorded</h2>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-muted-foreground">
            Abandoned cart recovery triggers automatically once your storefront sends cart events and WhatsApp Cloud API is verified.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Abandoned</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-2.5 font-medium">{c.customer_name || c.customer_phone || "Guest"}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {new Date(c.abandoned_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-2.5"><CartStatusBadge status={c.recovery_status} /></td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                    {formatInr(Number(c.cart_total_inr ?? 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </LiveStateShell>
  );
}

export function AnalyticsLiveView() {
  const [orders, setOrders] = useState<Array<{ total_inr: number; status: string }>>([]);
  const [carts, setCarts] = useState<Array<{ cart_total_inr: number; recovery_status: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    Promise.all([
      supabase.from("ec_orders").select("total_inr, status"),
      supabase.from("ec_abandoned_carts").select("cart_total_inr, recovery_status"),
    ])
      .then(([ordRes, cartRes]) => {
        if (ordRes.error) setError(ordRes.error.message);
        else if (cartRes.error) setError(cartRes.error.message);
        else {
          setOrders((ordRes.data ?? []) as Array<{ total_inr: number; status: string }>);
          setCarts((cartRes.data ?? []) as Array<{ cart_total_inr: number; recovery_status: string }>);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const id = requestAnimationFrame(load);
    return () => cancelAnimationFrame(id);
  }, []);

  const stats = useMemo(() => {
    const billable = orders.filter((o) => o.status !== "cancelled" && o.status !== "refunded");
    const totalSales = billable.reduce((s, o) => s + Number(o.total_inr ?? 0), 0);
    const recovered = carts
      .filter((c) => c.recovery_status === "recovered")
      .reduce((s, c) => s + Number(c.cart_total_inr ?? 0), 0);
    return {
      totalSales,
      totalOrders: billable.length,
      aov: billable.length > 0 ? Math.round(totalSales / billable.length) : 0,
      recovered,
    };
  }, [orders, carts]);

  return (
    <LiveStateShell title="Analytics" loading={loading} error={error} onRetry={load}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Total sales</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums">{formatInr(stats.totalSales)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Total orders</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums">{stats.totalOrders}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Average order value</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums">{formatInr(stats.aov)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Recovered revenue</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-status-good">{formatInr(stats.recovered)}</p>
        </div>
      </div>
      {stats.totalOrders === 0 && stats.recovered === 0 && (
        <div className="rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center text-[13px] text-muted-foreground">
          All metrics show real database values (currently ₹0). Connect your storefront and WhatsApp Business API to start tracking live revenue.
        </div>
      )}
    </LiveStateShell>
  );
}
