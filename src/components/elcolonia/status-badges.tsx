import { cn } from "@/lib/utils";
import type {
  EcAbandonedCart,
  EcConsentStatus,
  EcOrderStatus,
  EcPaymentStatus,
  EcProduct,
  EcTemplate,
} from "@/lib/demo/types";

const BASE =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11.5px] font-medium leading-4";

function Dot({ className }: { className: string }) {
  return <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", className)} />;
}

export function OrderStatusBadge({ status }: { status: EcOrderStatus }) {
  const map: Record<EcOrderStatus, { label: string; dot: string; cls: string }> = {
    pending_payment: {
      label: "Pending payment",
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    confirmed: {
      label: "Confirmed",
      dot: "bg-zinc-600 dark:bg-zinc-300",
      cls: "border-border bg-card text-foreground",
    },
    processing: {
      label: "Processing",
      dot: "bg-status-warning",
      cls: "border-border bg-muted/60 text-foreground",
    },
    shipped: {
      label: "Shipped",
      dot: "bg-zinc-900 dark:bg-zinc-100",
      cls: "border-border bg-muted text-foreground",
    },
    delivered: {
      label: "Delivered",
      dot: "bg-status-good",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    cancelled: {
      label: "Cancelled",
      dot: "bg-zinc-400",
      cls: "border-border bg-muted text-muted-foreground",
    },
    refunded: {
      label: "Refunded",
      dot: "bg-status-critical",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    },
  };
  const info = map[status];
  return (
    <span className={cn(BASE, info.cls)}>
      <Dot className={info.dot} />
      {info.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: EcPaymentStatus }) {
  const map: Record<EcPaymentStatus, { label: string; dot: string; cls: string }> = {
    paid: {
      label: "Paid",
      dot: "bg-status-good",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    cod_pending: {
      label: "COD pending",
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    pending: {
      label: "Pending",
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    failed: {
      label: "Failed",
      dot: "bg-status-critical",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    },
    refunded: {
      label: "Refunded",
      dot: "bg-zinc-400",
      cls: "border-border bg-muted text-muted-foreground",
    },
  };
  const info = map[status];
  return (
    <span className={cn(BASE, info.cls)}>
      <Dot className={info.dot} />
      {info.label}
    </span>
  );
}

export function ConsentBadge({ status }: { status: EcConsentStatus }) {
  const map: Record<EcConsentStatus, { label: string; dot: string; cls: string }> = {
    opted_in: {
      label: "Opted in",
      dot: "bg-status-good",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    pending: {
      label: "Pending",
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    opted_out: {
      label: "Opted out",
      dot: "bg-status-critical",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    },
  };
  const info = map[status];
  return (
    <span className={cn(BASE, info.cls)}>
      <Dot className={info.dot} />
      {info.label}
    </span>
  );
}

export function StockBadge({
  status,
  qty,
}: {
  status: EcProduct["stockStatus"];
  qty: number;
}) {
  const map = {
    in_stock: {
      label: `In stock (${qty})`,
      dot: "bg-status-good",
      cls: "border-border bg-card text-foreground",
    },
    low_stock: {
      label: `Low stock (${qty})`,
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    out_of_stock: {
      label: "Out of stock",
      dot: "bg-status-critical",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    },
  };
  const info = map[status];
  return (
    <span className={cn(BASE, "tabular-nums", info.cls)}>
      <Dot className={info.dot} />
      {info.label}
    </span>
  );
}

export function CartStatusBadge({
  status,
}: {
  status: EcAbandonedCart["recoveryStatus"];
}) {
  const map: Record<
    EcAbandonedCart["recoveryStatus"],
    { label: string; dot: string; cls: string }
  > = {
    abandoned: {
      label: "Abandoned",
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    reminded: {
      label: "Reminded",
      dot: "bg-zinc-600 dark:bg-zinc-300",
      cls: "border-border bg-muted text-foreground",
    },
    recovered: {
      label: "Recovered",
      dot: "bg-status-good",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    expired: {
      label: "Expired",
      dot: "bg-zinc-400",
      cls: "border-border bg-muted text-muted-foreground",
    },
    opted_out: {
      label: "Opted out",
      dot: "bg-status-critical",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    },
  };
  const info = map[status];
  return (
    <span className={cn(BASE, info.cls)}>
      <Dot className={info.dot} />
      {info.label}
    </span>
  );
}

export function TemplateStatusBadge({
  status,
}: {
  status: EcTemplate["status"];
}) {
  const map: Record<EcTemplate["status"], { label: string; dot: string; cls: string }> = {
    Approved: {
      label: "Approved",
      dot: "bg-status-good",
      cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    Pending: {
      label: "Pending",
      dot: "bg-status-warning",
      cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    },
    Draft: {
      label: "Draft",
      dot: "bg-zinc-400",
      cls: "border-border bg-muted text-muted-foreground",
    },
    Rejected: {
      label: "Rejected",
      dot: "bg-status-critical",
      cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    },
  };
  const info = map[status];
  return (
    <span className={cn(BASE, info.cls)}>
      <Dot className={info.dot} />
      {info.label}
    </span>
  );
}

/**
 * Deprecated subtle indicator kept only for compatibility with untouched views.
 * Prefer the single slim demo bar in DashboardShell instead of repeating tags.
 */
export function DemoDataTag() {
  return (
    <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
      Demo
    </span>
  );
}
