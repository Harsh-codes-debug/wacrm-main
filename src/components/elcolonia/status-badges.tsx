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
  "inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium";

export function OrderStatusBadge({ status }: { status: EcOrderStatus }) {
  const map: Record<EcOrderStatus, { label: string; cls: string }> = {
    pending_payment: {
      label: "Pending payment",
      cls: "border-status-warning/30 bg-status-warning/10 text-status-warning",
    },
    confirmed: {
      label: "Confirmed",
      cls: "border-primary/30 bg-primary-soft text-primary",
    },
    processing: {
      label: "Processing",
      cls: "border-[#2554a5]/25 bg-[#2554a5]/10 text-[#2554a5] dark:text-[#7da7f0]",
    },
    shipped: {
      label: "Shipped",
      cls: "border-[#5b21b6]/25 bg-[#5b21b6]/10 text-[#5b21b6] dark:text-[#c4b5fd]",
    },
    delivered: {
      label: "Delivered",
      cls: "border-status-good/30 bg-status-good/10 text-status-good",
    },
    cancelled: {
      label: "Cancelled",
      cls: "border-border bg-muted text-muted-foreground",
    },
    refunded: {
      label: "Refunded",
      cls: "border-status-critical/30 bg-status-critical/10 text-status-critical",
    },
  };
  const info = map[status];
  return <span className={cn(BASE, info.cls)}>{info.label}</span>;
}

export function PaymentStatusBadge({ status }: { status: EcPaymentStatus }) {
  const map: Record<EcPaymentStatus, { label: string; cls: string }> = {
    paid: {
      label: "Paid",
      cls: "border-status-good/30 bg-status-good/10 text-status-good",
    },
    cod_pending: {
      label: "COD pending",
      cls: "border-status-warning/30 bg-status-warning/10 text-status-warning",
    },
    pending: {
      label: "Pending",
      cls: "border-status-warning/30 bg-status-warning/10 text-status-warning",
    },
    failed: {
      label: "Failed",
      cls: "border-status-critical/30 bg-status-critical/10 text-status-critical",
    },
    refunded: {
      label: "Refunded",
      cls: "border-border bg-muted text-muted-foreground",
    },
  };
  const info = map[status];
  return <span className={cn(BASE, info.cls)}>{info.label}</span>;
}

export function ConsentBadge({ status }: { status: EcConsentStatus }) {
  const map: Record<EcConsentStatus, { label: string; cls: string }> = {
    opted_in: {
      label: "Opted in",
      cls: "border-status-good/30 bg-status-good/10 text-status-good",
    },
    pending: {
      label: "Pending",
      cls: "border-status-warning/30 bg-status-warning/10 text-status-warning",
    },
    opted_out: {
      label: "Opted out",
      cls: "border-status-critical/30 bg-status-critical/10 text-status-critical",
    },
  };
  const info = map[status];
  return <span className={cn(BASE, info.cls)}>{info.label}</span>;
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
      cls: "border-status-good/30 bg-status-good/10 text-status-good",
    },
    low_stock: {
      label: `Low stock (${qty})`,
      cls: "border-status-warning/30 bg-status-warning/10 text-status-warning",
    },
    out_of_stock: {
      label: "Out of stock",
      cls: "border-status-critical/30 bg-status-critical/10 text-status-critical",
    },
  };
  const info = map[status];
  return <span className={cn(BASE, "tabular-nums", info.cls)}>{info.label}</span>;
}

export function CartStatusBadge({
  status,
}: {
  status: EcAbandonedCart["recoveryStatus"];
}) {
  const map: Record<EcAbandonedCart["recoveryStatus"], { label: string; cls: string }> = {
    abandoned: {
      label: "Abandoned",
      cls: "border-status-warning/30 bg-status-warning/10 text-status-warning",
    },
    reminded: {
      label: "Reminded",
      cls: "border-primary/30 bg-primary-soft text-primary",
    },
    recovered: {
      label: "Recovered",
      cls: "border-status-good/30 bg-status-good/10 text-status-good",
    },
    expired: {
      label: "Expired",
      cls: "border-border bg-muted text-muted-foreground",
    },
    opted_out: {
      label: "Opted out",
      cls: "border-status-critical/30 bg-status-critical/10 text-status-critical",
    },
  };
  const info = map[status];
  return <span className={cn(BASE, info.cls)}>{info.label}</span>;
}

export function TemplateStatusBadge({
  status,
}: {
  status: EcTemplate["status"];
}) {
  const map: Record<EcTemplate["status"], { label: string; cls: string }> = {
    Approved: {
      label: "Approved",
      cls: "border-status-good/30 bg-status-good/10 text-status-good",
    },
    Pending: {
      label: "Pending",
      cls: "border-status-warning/30 bg-status-warning/10 text-status-warning",
    },
    Draft: {
      label: "Draft",
      cls: "border-border bg-muted text-muted-foreground",
    },
    Rejected: {
      label: "Rejected",
      cls: "border-status-critical/30 bg-status-critical/10 text-status-critical",
    },
  };
  const info = map[status];
  return <span className={cn(BASE, info.cls)}>{info.label}</span>;
}

export function DemoDataTag() {
  return (
    <span className="inline-flex items-center rounded border border-primary/25 bg-primary-soft px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-primary uppercase">
      Demo data
    </span>
  );
}
