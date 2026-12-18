"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Plus,
  Search,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import type { EcOrder, EcOrderStatus } from "@/lib/demo/types";
import { OrderStatusBadge, PaymentStatusBadge } from "./status-badges";
import { ConfirmDialog } from "./confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "awaiting" | EcOrderStatus;
type SortKey = "date" | "amount" | "orderNumber" | "customer";
type ColumnKey = "customer" | "items" | "date" | "payment" | "status" | "amount";

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "awaiting", label: "Awaiting fulfilment" },
  { value: "pending_payment", label: "Pending payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const ALL_ORDER_STATUSES: EcOrderStatus[] = [
  "pending_payment",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const PAGE_SIZE = 10;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function exportOrdersCsv(rows: EcOrder[]) {
  const header = [
    "Order ID",
    "Customer",
    "Phone",
    "Items",
    "Subtotal",
    "Discount",
    "Total INR",
    "Payment Status",
    "Order Status",
    "Courier",
    "Tracking",
    "Order Date",
  ];
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    header.map(escape).join(","),
    ...rows.map((o) =>
      [
        o.orderNumber,
        o.customerName,
        o.customerPhone,
        o.items.map((i) => `${i.name} x${i.quantity}`).join("; "),
        o.subtotalInr,
        o.discountInr,
        o.totalInr,
        o.paymentStatus,
        o.status,
        o.courierName ?? "",
        o.trackingNumber ?? "",
        o.orderDate.slice(0, 10),
      ]
        .map(escape)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "el-colonia-orders.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function OrdersViewInner({
  initialQuery,
  initialStatus,
  defaultCreateOpen,
}: {
  initialQuery: string;
  initialStatus: StatusFilter;
  defaultCreateOpen: boolean;
}) {
  const {
    state,
    createOrder,
    updateOrderStatus,
    bulkUpdateOrderStatus,
    updateOrderTracking,
  } = useDemo();

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatus);
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>({
    customer: true,
    items: true,
    date: true,
    payment: true,
    status: true,
    amount: true,
  });

  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [courierDraft, setCourierDraft] = useState("");
  const [trackingDraft, setTrackingDraft] = useState("");

  const [createOpen, setCreateOpen] = useState(defaultCreateOpen);
  const [newCustomerId, setNewCustomerId] = useState(state.customers[0]?.id ?? "");
  const [newProductId, setNewProductId] = useState(state.products[0]?.id ?? "");
  const [newQty, setNewQty] = useState(1);
  const [newMethod, setNewMethod] = useState<EcOrder["paymentMethod"]>("UPI");
  const [newCoupon, setNewCoupon] = useState("");
  const [newAddress, setNewAddress] = useState("");

  const [confirmCancel, setConfirmCancel] = useState<{
    open: boolean;
    ids: string[];
    status: EcOrderStatus;
  }>({ open: false, ids: [], status: "cancelled" });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.orders.filter((o) => {
      if (statusFilter === "awaiting") {
        if (
          o.status !== "pending_payment" &&
          o.status !== "confirmed" &&
          o.status !== "processing"
        ) {
          return false;
        }
      } else if (statusFilter !== "all" && o.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "date") cmp = a.orderDate.localeCompare(b.orderDate);
      else if (sortKey === "amount") cmp = a.totalInr - b.totalInr;
      else if (sortKey === "orderNumber") cmp = a.orderNumber.localeCompare(b.orderNumber);
      else cmp = a.customerName.localeCompare(b.customerName);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [state.orders, query, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const activeOrder = state.orders.find((o) => o.id === activeOrderId) ?? null;

  const openOrder = (o: EcOrder) => {
    setActiveOrderId(o.id);
    setCourierDraft(o.courierName ?? "");
    setTrackingDraft(o.trackingNumber ?? "");
    setStatusNote("");
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir(key === "amount" || key === "date" ? "desc" : "asc");
    }
  };

  const allOnPageSelected =
    pageRows.length > 0 && pageRows.every((o) => selectedIds.has(o.id));

  const toggleAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) pageRows.forEach((o) => next.delete(o.id));
      else pageRows.forEach((o) => next.add(o.id));
      return next;
    });
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkStatus = (status: EcOrderStatus) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (status === "cancelled" || status === "refunded") {
      setConfirmCancel({ open: true, ids, status });
      return;
    }
    bulkUpdateOrderStatus(ids, status);
    toast.success(`Updated ${ids.length} order(s) to ${status}.`);
    setSelectedIds(new Set());
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const product = state.products.find((p) => p.id === newProductId);
    const customer = state.customers.find((c) => c.id === newCustomerId);
    if (!product || !customer) return;
    const ord = createOrder({
      customerId: customer.id,
      items: [
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          quantity: Math.max(1, newQty),
          unitPriceInr: product.priceInr,
        },
      ],
      couponCode: newCoupon || null,
      paymentMethod: newMethod,
      shippingAddress:
        newAddress.trim() || `${customer.city}, ${customer.state}`,
    });
    toast.success(`Order ${ord.orderNumber} created in Demo Mode.`);
    setCreateOpen(false);
    setNewCoupon("");
    setNewAddress("");
    setNewQty(1);
    openOrder(ord);
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Orders
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const target =
                selectedIds.size > 0
                  ? filtered.filter((o) => selectedIds.has(o.id))
                  : filtered;
              exportOrdersCsv(target);
              toast.success(`Exported ${target.length} order(s) to CSV.`);
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
          <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New order
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search order ID, customer, item…"
              className="h-8 pl-8 text-[13px]"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v as StatusFilter);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-[180px] text-[12.5px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Popover>
          <PopoverTrigger className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-[12.5px] font-medium text-foreground hover:bg-muted">
            <Columns3 className="h-3.5 w-3.5 text-muted-foreground" />
            Columns
          </PopoverTrigger>
          <PopoverContent align="end" className="w-44 space-y-2 p-3 text-[13px]">
            {(
              [
                ["customer", "Customer"],
                ["items", "Items"],
                ["date", "Date"],
                ["payment", "Payment"],
                ["status", "Status"],
                ["amount", "Amount"],
              ] as Array<[ColumnKey, string]>
            ).map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={visibleCols[key]}
                  onCheckedChange={(checked) =>
                    setVisibleCols((prev) => ({
                      ...prev,
                      [key]: Boolean(checked),
                    }))
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </PopoverContent>
        </Popover>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/60 px-3.5 py-2 text-[13px]">
          <span className="font-medium text-foreground">
            {selectedIds.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[12px]"
              onClick={() => handleBulkStatus("processing")}
            >
              Mark processing
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[12px]"
              onClick={() => handleBulkStatus("shipped")}
            >
              Mark shipped
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[12px]"
              onClick={() => handleBulkStatus("delivered")}
            >
              Mark delivered
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[12px] text-status-critical hover:text-status-critical"
              onClick={() => handleBulkStatus("cancelled")}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 text-[12px]"
              onClick={() => setSelectedIds(new Set())}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                <th className="w-10 px-3 py-2.5">
                  <Checkbox
                    checked={allOnPageSelected}
                    onCheckedChange={toggleAllOnPage}
                    aria-label="Select all orders on page"
                  />
                </th>
                <th className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("orderNumber")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Order <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                {visibleCols.customer && (
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort("customer")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Customer <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                )}
                {visibleCols.items && <th className="px-3 py-2.5">Items</th>}
                {visibleCols.date && (
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort("date")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                )}
                {visibleCols.payment && <th className="px-3 py-2.5">Payment</th>}
                {visibleCols.status && <th className="px-3 py-2.5">Status</th>}
                {visibleCols.amount && (
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("amount")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Total <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-[13px] text-muted-foreground"
                  >
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => openOrder(o)}
                    className={cn(
                      "cursor-pointer transition-colors hover:bg-muted/40",
                      selectedIds.has(o.id) && "bg-muted/30",
                    )}
                  >
                    <td
                      className="px-3 py-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={selectedIds.has(o.id)}
                        onCheckedChange={() => toggleRow(o.id)}
                        aria-label={`Select order ${o.orderNumber}`}
                      />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium text-foreground">
                      {o.orderNumber}
                    </td>
                    {visibleCols.customer && (
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-foreground">{o.customerName}</p>
                        <p className="text-[11.5px] text-muted-foreground">
                          {o.customerPhone}
                        </p>
                      </td>
                    )}
                    {visibleCols.items && (
                      <td className="max-w-[220px] truncate px-3 py-2.5 text-muted-foreground">
                        {o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                      </td>
                    )}
                    {visibleCols.date && (
                      <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">
                        {formatDate(o.orderDate)}
                      </td>
                    )}
                    {visibleCols.payment && (
                      <td className="px-3 py-2.5">
                        <PaymentStatusBadge status={o.paymentStatus} />
                      </td>
                    )}
                    {visibleCols.status && (
                      <td className="px-3 py-2.5">
                        <OrderStatusBadge status={o.status} />
                      </td>
                    )}
                    {visibleCols.amount && (
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums text-foreground">
                        {formatInr(o.totalInr)}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[12.5px] text-muted-foreground">
          <span>
            Showing{" "}
            <strong className="font-medium text-foreground">
              {filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length)}
            </strong>{" "}
            of <strong className="font-medium text-foreground">{filtered.length}</strong>
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-7 w-7"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="px-2 tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-7 w-7"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Order Detail Drawer */}
      <Sheet
        open={Boolean(activeOrder)}
        onOpenChange={(open) => !open && setActiveOrderId(null)}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {activeOrder && (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle className="flex items-center gap-2 text-[17px] font-semibold">
                  <span>{activeOrder.orderNumber}</span>
                  <OrderStatusBadge status={activeOrder.status} />
                </SheetTitle>
                <p className="text-[12.5px] text-muted-foreground">
                  Placed {formatDate(activeOrder.orderDate)} · {activeOrder.paymentMethod}
                </p>
              </SheetHeader>

              <div className="mt-5 space-y-5 text-[13px]">
                <div>
                  <p className="text-[12px] font-semibold text-muted-foreground">Customer</p>
                  <p className="mt-1 font-medium text-foreground">{activeOrder.customerName}</p>
                  <p className="text-muted-foreground">{activeOrder.customerPhone}</p>
                  {activeOrder.customerEmail && (
                    <p className="text-muted-foreground">{activeOrder.customerEmail}</p>
                  )}
                  <p className="mt-1 text-muted-foreground">{activeOrder.shippingAddress}</p>
                </div>

                <div className="rounded-md border border-border">
                  <div className="border-b border-border px-3 py-2 text-[12px] font-semibold text-foreground">
                    Items
                  </div>
                  <div className="divide-y divide-border">
                    {activeOrder.items.map((item) => (
                      <div key={item.sku} className="flex items-center justify-between px-3 py-2">
                        <div>
                          <p className="font-medium text-foreground">{item.name}</p>
                          <p className="text-[11.5px] text-muted-foreground">
                            {item.sku} · Qty {item.quantity}
                          </p>
                        </div>
                        <span className="tabular-nums font-medium text-foreground">
                          {formatInr(item.quantity * item.unitPriceInr)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 border-t border-border bg-muted/30 px-3 py-2.5 text-[12.5px]">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatInr(activeOrder.subtotalInr)}</span>
                    </div>
                    {activeOrder.discountInr > 0 && (
                      <div className="flex justify-between text-status-good">
                        <span>Discount ({activeOrder.couponCode})</span>
                        <span className="tabular-nums">-{formatInr(activeOrder.discountInr)}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1 font-semibold text-foreground">
                      <span>Total</span>
                      <span className="tabular-nums">{formatInr(activeOrder.totalInr)}</span>
                    </div>
                  </div>
                </div>

                {/* Update status */}
                <div className="space-y-2">
                  <p className="text-[12px] font-semibold text-foreground">Update status</p>
                  <div className="flex gap-2">
                    <Input
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional note…"
                      className="h-8 text-[12.5px]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_ORDER_STATUSES.map((st) => (
                      <Button
                        key={st}
                        type="button"
                        size="sm"
                        variant={activeOrder.status === st ? "default" : "outline"}
                        className="h-7 text-[11.5px] capitalize"
                        onClick={() => {
                          if (st === "cancelled" || st === "refunded") {
                            setConfirmCancel({
                              open: true,
                              ids: [activeOrder.id],
                              status: st,
                            });
                            return;
                          }
                          updateOrderStatus(activeOrder.id, st, statusNote);
                          setStatusNote("");
                          toast.success(`Order updated to ${st.replace("_", " ")}.`);
                        }}
                      >
                        {st.replace("_", " ")}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Tracking */}
                <form
                  className="space-y-2 rounded-md border border-border p-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!courierDraft.trim() || !trackingDraft.trim()) return;
                    updateOrderTracking(
                      activeOrder.id,
                      courierDraft.trim(),
                      trackingDraft.trim(),
                    );
                    toast.success("Tracking saved.");
                  }}
                >
                  <p className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                    <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                    Shipping & tracking
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={courierDraft}
                      onChange={(e) => setCourierDraft(e.target.value)}
                      placeholder="Courier (e.g. Delhivery)"
                      className="h-8 text-[12.5px]"
                    />
                    <Input
                      value={trackingDraft}
                      onChange={(e) => setTrackingDraft(e.target.value)}
                      placeholder="AWB / Tracking ID"
                      className="h-8 text-[12.5px]"
                    />
                  </div>
                  <Button type="submit" variant="outline" size="sm" className="h-7 text-[12px]">
                    Save tracking
                  </Button>
                </form>

                {/* History */}
                <div>
                  <p className="mb-2 text-[12px] font-semibold text-foreground">
                    Order timeline
                  </p>
                  <ol className="space-y-2.5 border-l border-border pl-3">
                    {activeOrder.statusHistory.map((h, i) => (
                      <li key={`${h.timestamp}-${i}`} className="text-[12px]">
                        <p className="font-medium capitalize text-foreground">
                          {h.status.replace("_", " ")}
                        </p>
                        <p className="text-muted-foreground">{h.note}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {h.actor} · {formatDate(h.timestamp)}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Create Order Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">New order</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateOrder} className="space-y-3 text-[13px]">
            <div className="space-y-1">
              <Label htmlFor="ord-cust">Customer</Label>
              <Select value={newCustomerId} onValueChange={(v) => v && setNewCustomerId(v)}>
                <SelectTrigger id="ord-cust">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {state.customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 space-y-1">
                <Label htmlFor="ord-prod">Product</Label>
                <Select value={newProductId} onValueChange={(v) => v && setNewProductId(v)}>
                  <SelectTrigger id="ord-prod">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({formatInr(p.priceInr)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="ord-qty">Qty</Label>
                <Input
                  id="ord-qty"
                  type="number"
                  min={1}
                  value={newQty}
                  onChange={(e) => setNewQty(Number(e.target.value) || 1)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="ord-method">Payment</Label>
                <Select
                  value={newMethod}
                  onValueChange={(v) => setNewMethod(v as EcOrder["paymentMethod"])}
                >
                  <SelectTrigger id="ord-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="Card">Card</SelectItem>
                    <SelectItem value="NetBanking">NetBanking</SelectItem>
                    <SelectItem value="COD">COD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="ord-coupon">Coupon (optional)</Label>
                <Input
                  id="ord-coupon"
                  value={newCoupon}
                  onChange={(e) => setNewCoupon(e.target.value)}
                  placeholder="BUMPER10 / SUPER15"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="ord-addr">Shipping address</Label>
              <Input
                id="ord-addr"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="Street, city, PIN"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">Create order</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmCancel.open}
        onOpenChange={(open) => setConfirmCancel((prev) => ({ ...prev, open }))}
        title={
          confirmCancel.status === "refunded"
            ? "Mark order refunded?"
            : `Cancel ${confirmCancel.ids.length} order(s)?`
        }
        description="This updates order status in Demo Mode. No real payment refund or WooCommerce update will be issued."
        confirmLabel={confirmCancel.status === "refunded" ? "Mark refunded" : "Cancel order(s)"}
        destructive
        onConfirm={() => {
          if (confirmCancel.ids.length === 1) {
            updateOrderStatus(confirmCancel.ids[0], confirmCancel.status, statusNote);
          } else {
            bulkUpdateOrderStatus(confirmCancel.ids, confirmCancel.status);
          }
          setSelectedIds(new Set());
          setConfirmCancel({ open: false, ids: [], status: "cancelled" });
          toast.success(`Updated to ${confirmCancel.status}.`);
        }}
      />
    </div>
  );
}

function OrdersViewParams() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const rawStatus = searchParams.get("status");
  const initialStatus: StatusFilter =
    rawStatus && STATUS_OPTIONS.some((opt) => opt.value === rawStatus)
      ? (rawStatus as StatusFilter)
      : "all";
  const defaultCreateOpen = searchParams.get("new") === "1";
  return (
    <OrdersViewInner
      key={`${initialQuery}|${initialStatus}|${defaultCreateOpen ? "new" : "list"}`}
      initialQuery={initialQuery}
      initialStatus={initialStatus}
      defaultCreateOpen={defaultCreateOpen}
    />
  );
}

export function OrdersView() {
  return (
    <Suspense
      fallback={
        <div className="h-[480px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <OrdersViewParams />
    </Suspense>
  );
}
