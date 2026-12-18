"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Plus, Search, Truck } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import type { EcOrder, EcOrderStatus } from "@/lib/demo/types";
import { DemoDataTag, OrderStatusBadge, PaymentStatusBadge } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const STATUS_TABS: Array<{ key: "all" | EcOrderStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "pending_payment", label: "Pending payment" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "refunded", label: "Refunded" },
];

export function OrdersView() {
  const { state, createOrder, updateOrderStatus, updateOrderTracking } = useDemo();
  const [statusTab, setStatusTab] = useState<"all" | EcOrderStatus>("all");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<EcOrder | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [courier, setCourier] = useState("");
  const [trackingNo, setTrackingNo] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [statusNote, setStatusNote] = useState("");

  const [newCustomerId, setNewCustomerId] = useState(state.customers[0]?.id ?? "");
  const [newProductId, setNewProductId] = useState(state.products[0]?.id ?? "");
  const [newQty, setNewQty] = useState(1);
  const [newCoupon, setNewCoupon] = useState("");
  const [newPayment, setNewPayment] = useState<EcOrder["paymentMethod"]>("UPI");
  const [newAddress, setNewAddress] = useState("New Delhi, Delhi 110041 (Demo Address)");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.orders.filter((o) => {
      if (statusTab !== "all" && o.status !== statusTab) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        (o.trackingNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [state.orders, statusTab, search]);

  const liveSelected = selectedOrder
    ? state.orders.find((o) => o.id === selectedOrder.id) ?? null
    : null;

  const openOrder = (ord: EcOrder) => {
    setSelectedOrder(ord);
    setCourier(ord.courierName ?? "");
    setTrackingNo(ord.trackingNumber ?? "");
    setTrackingUrl(ord.trackingUrl ?? "");
    setStatusNote("");
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const product = state.products.find((p) => p.id === newProductId);
    if (!product || !newCustomerId) return;
    const order = createOrder({
      customerId: newCustomerId,
      items: [
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          quantity: Math.max(1, newQty),
          unitPriceInr: product.priceInr,
        },
      ],
      couponCode: newCoupon.trim() || null,
      paymentMethod: newPayment,
      shippingAddress: newAddress.trim() || "Demo Address",
    });
    toast.success(`Created demo order ${order.orderNumber}.`);
    setCreateOpen(false);
    setNewCoupon("");
    setNewQty(1);
  };

  const handleExport = () => {
    const headers = [
      "order_number",
      "customer",
      "phone",
      "total_inr",
      "payment_status",
      "status",
      "courier",
      "tracking_number",
      "order_date",
    ];
    const rows = filtered.map((o) =>
      [
        o.orderNumber,
        o.customerName,
        o.customerPhone,
        o.totalInr,
        o.paymentStatus,
        o.status,
        o.courierName ?? "",
        o.trackingNumber ?? "",
        o.orderDate,
      ]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(","),
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "elcolonia-demo-orders.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported orders CSV.");
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Orders &amp; Fulfilment
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Track WooCommerce-ready order statuses, payments, coupons, and shipping updates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Create Order
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-md border border-border bg-card p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusTab(tab.key)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                statusTab === tab.key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[220px] flex-1 max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order ID, customer, tracking..."
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-card-2 text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Fulfilment</th>
                <th className="px-4 py-3">Tracking</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    No orders match this status or search filter.
                  </td>
                </tr>
              ) : (
                filtered.map((ord) => (
                  <tr
                    key={ord.id}
                    onClick={() => openOrder(ord)}
                    className="cursor-pointer transition-colors hover:bg-muted/40"
                  >
                    <td className="px-4 py-3 font-medium tabular-nums text-foreground">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{ord.customerName}</p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {ord.customerPhone}
                      </p>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-xs text-muted-foreground">
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-foreground">
                      {formatInr(ord.totalInr)}
                      {ord.couponCode && (
                        <span className="ml-1.5 rounded bg-primary-soft px-1 py-0.5 text-[10px] font-medium text-primary">
                          {ord.couponCode}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={ord.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={ord.status} />
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                      {ord.trackingNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                      {new Date(ord.orderDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Sheet */}
      <Sheet open={!!liveSelected} onOpenChange={(o) => !o && setSelectedOrder(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {liveSelected && (
            <div className="space-y-5 p-1">
              <SheetHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <SheetTitle className="tabular-nums">{liveSelected.orderNumber}</SheetTitle>
                  <OrderStatusBadge status={liveSelected.status} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {liveSelected.customerName} · {liveSelected.customerPhone}
                </p>
              </SheetHeader>

              <div className="rounded-md border border-border bg-card-2 p-3 text-xs">
                <p className="font-semibold text-foreground">Shipping Address</p>
                <p className="mt-1 text-muted-foreground">{liveSelected.shippingAddress}</p>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-foreground">Line Items</p>
                <div className="divide-y divide-border rounded-md border border-border">
                  {liveSelected.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between px-3 py-2 text-xs">
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-medium text-foreground">{item.name}</p>
                        <p className="text-muted-foreground">
                          SKU: {item.sku} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums text-foreground">
                        {formatInr(item.unitPriceInr * item.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="space-y-1 bg-card-2 px-3 py-2.5 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatInr(liveSelected.subtotalInr)}</span>
                    </div>
                    {liveSelected.discountInr > 0 && (
                      <div className="flex justify-between text-status-good">
                        <span>Discount ({liveSelected.couponCode})</span>
                        <span className="tabular-nums">−{formatInr(liveSelected.discountInr)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-semibold text-foreground">
                      <span>Total ({liveSelected.paymentMethod})</span>
                      <span className="tabular-nums">{formatInr(liveSelected.totalInr)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Update */}
              <div className="space-y-2 rounded-md border border-border p-3">
                <p className="text-xs font-semibold text-foreground">Update Order Status</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <select
                    aria-label="New order status"
                    defaultValue={liveSelected.status}
                    id="order-status-select"
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  >
                    {STATUS_TABS.filter((t) => t.key !== "all").map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <Input
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Optional note..."
                    className="h-8 text-xs"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const el = document.getElementById(
                      "order-status-select",
                    ) as HTMLSelectElement | null;
                    if (!el) return;
                    updateOrderStatus(
                      liveSelected.id,
                      el.value as EcOrderStatus,
                      statusNote,
                    );
                    setStatusNote("");
                    toast.success("Order status updated (Demo Mode).");
                  }}
                >
                  Save Status
                </Button>
              </div>

              {/* Tracking Update */}
              <div className="space-y-2 rounded-md border border-border p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Truck className="h-3.5 w-3.5 text-primary" />
                  Shipping &amp; Tracking
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    value={courier}
                    onChange={(e) => setCourier(e.target.value)}
                    placeholder="Courier name"
                    className="h-8 text-xs"
                  />
                  <Input
                    value={trackingNo}
                    onChange={(e) => setTrackingNo(e.target.value)}
                    placeholder="Tracking ID"
                    className="h-8 text-xs"
                  />
                </div>
                <Input
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  placeholder="https://tracking.example.com/..."
                  className="h-8 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!courier.trim() || !trackingNo.trim()) {
                      toast.error("Enter both courier name and tracking number.");
                      return;
                    }
                    updateOrderTracking(
                      liveSelected.id,
                      courier.trim(),
                      trackingNo.trim(),
                      trackingUrl.trim(),
                    );
                    toast.success("Tracking saved & shipment update simulated.");
                  }}
                >
                  Save Tracking
                </Button>
              </div>

              {/* Status Timeline */}
              <div>
                <p className="mb-2 text-xs font-semibold text-foreground">Order History</p>
                <ol className="space-y-2 border-l border-border pl-4">
                  {liveSelected.statusHistory.map((h, i) => (
                    <li key={i} className="relative text-xs">
                      <span className="absolute top-1 -left-[21px] h-2 w-2 rounded-full bg-primary" />
                      <p className="font-medium capitalize text-foreground">
                        {h.status.replaceAll("_", " ")} ·{" "}
                        <span className="font-normal text-muted-foreground">{h.actor}</span>
                      </p>
                      <p className="text-muted-foreground">{h.note}</p>
                      <p className="text-[10px] tabular-nums text-muted-foreground">
                        {new Date(h.timestamp).toLocaleString("en-IN")}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Create Demo Order Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Demo Order</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <Label>Customer</Label>
              <select
                value={newCustomerId}
                onChange={(e) => setNewCustomerId(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_90px]">
              <div className="space-y-1">
                <Label>Product</Label>
                <select
                  value={newProductId}
                  onChange={(e) => setNewProductId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {state.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatInr(p.priceInr)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Qty</Label>
                <Input
                  type="number"
                  min={1}
                  value={newQty}
                  onChange={(e) => setNewQty(Number(e.target.value) || 1)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Coupon (try BUMPER10 or SUPER15)</Label>
                <Input
                  value={newCoupon}
                  onChange={(e) => setNewCoupon(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1">
                <Label>Payment Method</Label>
                <select
                  value={newPayment}
                  onChange={(e) =>
                    setNewPayment(e.target.value as EcOrder["paymentMethod"])
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="NetBanking">NetBanking</option>
                  <option value="COD">COD</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Shipping Address</Label>
              <Input
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Order</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
