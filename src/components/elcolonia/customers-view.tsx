"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  MessageSquare,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { computeCustomerStats } from "@/lib/demo/metrics";
import { formatInr } from "@/lib/elcolonia/brand";
import type { EcConsentStatus, EcCustomer } from "@/lib/demo/types";
import { ConsentBadge, OrderStatusBadge } from "./status-badges";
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

type SortKey = "name" | "orders" | "spent" | "lastPurchase";
type ColumnKey = "contact" | "city" | "orders" | "spent" | "consent" | "tags";

const PAGE_SIZE = 10;

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function exportCustomersCsv(
  rows: EcCustomer[],
  stats: ReturnType<typeof computeCustomerStats>,
) {
  const header = [
    "Name",
    "Phone",
    "Email",
    "City",
    "State",
    "Orders",
    "Total Spent INR",
    "Consent",
    "Source",
    "Tags",
  ];
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    header.map(escape).join(","),
    ...rows.map((c) => {
      const s = stats.get(c.id);
      return [
        c.name,
        c.phone,
        c.email,
        c.city,
        c.state,
        s?.orderCount ?? c.orderCount,
        s?.totalSpent ?? c.totalSpent,
        c.consentStatus,
        c.source,
        c.tags.join("; "),
      ]
        .map(escape)
        .join(",");
    }),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "el-colonia-customers.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function CustomersViewInner({
  initialQuery,
  defaultAddOpen,
}: {
  initialQuery: string;
  defaultAddOpen: boolean;
}) {
  const {
    state,
    addCustomer,
    updateCustomer,
    addCustomerNote,
    setCustomerConsent,
    importCustomers,
    deleteCustomers,
    bulkTagCustomers,
  } = useDemo();

  const statsMap = useMemo(
    () => computeCustomerStats(state.customers, state.orders),
    [state.customers, state.orders],
  );

  const [query, setQuery] = useState(initialQuery);
  const [consentFilter, setConsentFilter] = useState<"all" | EcConsentStatus>("all");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("spent");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>({
    contact: true,
    city: true,
    orders: true,
    spent: true,
    consent: true,
    tags: true,
  });

  const [activeId, setActiveId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const [bulkTagDraft, setBulkTagDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string[] | null>(null);

  const [addOpen, setAddOpen] = useState(defaultAddOpen);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("New Delhi");
  const [consent, setConsent] = useState<EcConsentStatus>("opted_in");
  const [newTags, setNewTags] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    state.customers.forEach((c) => c.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [state.customers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.customers.filter((c) => {
      if (consentFilter !== "all" && c.consentStatus !== consentFilter) return false;
      if (tagFilter !== "all" && !c.tags.includes(tagFilter)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
      );
    });
    list.sort((a, b) => {
      const sa = statsMap.get(a.id);
      const sb = statsMap.get(b.id);
      let cmp = 0;
      if (sortKey === "name") cmp = a.name.localeCompare(b.name);
      else if (sortKey === "orders") cmp = (sa?.orderCount ?? 0) - (sb?.orderCount ?? 0);
      else if (sortKey === "spent") cmp = (sa?.totalSpent ?? 0) - (sb?.totalSpent ?? 0);
      else cmp = (sa?.lastPurchaseAt ?? "").localeCompare(sb?.lastPurchaseAt ?? "");
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [state.customers, statsMap, query, consentFilter, tagFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const activeCustomer = state.customers.find((c) => c.id === activeId) ?? null;
  const activeStats = activeCustomer ? statsMap.get(activeCustomer.id) : null;
  const activeOrders = useMemo(
    () =>
      activeId
        ? state.orders
            .filter((o) => o.customerId === activeId)
            .sort((a, b) => (a.orderDate < b.orderDate ? 1 : -1))
        : [],
    [state.orders, activeId],
  );
  const activeConversation = activeCustomer
    ? state.conversations.find((c) => c.customerId === activeCustomer.id) ?? null
    : null;

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  };

  const allOnPageSelected =
    pageRows.length > 0 && pageRows.every((c) => selectedIds.has(c.id));

  const toggleAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) pageRows.forEach((c) => next.delete(c.id));
      else pageRows.forEach((c) => next.add(c.id));
      return next;
    });
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const lines = text.split(/\r?\n/).filter(Boolean);
      const rows = lines.slice(1).map((line) => {
        const parts = line.split(",").map((s) => s.replace(/^"|"$/g, "").trim());
        return {
          name: parts[0] || "Imported Customer",
          phone: parts[1] || "",
          email: parts[2] || "",
          city: parts[3] || "Delhi",
        };
      });
      const result = importCustomers(rows);
      toast.success(
        `Imported ${result.imported} customer(s). Skipped ${result.skippedDuplicates} duplicate(s).`,
      );
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      toast.error("Name and WhatsApp number are required.");
      return;
    }
    const created = addCustomer({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim() || "New Delhi",
      state: "India",
      tags: newTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      consentStatus: consent,
      source: "Manual",
    });
    toast.success(`Added ${created.name}.`);
    setAddOpen(false);
    setName("");
    setPhone("");
    setEmail("");
    setNewTags("");
    setActiveId(created.id);
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Customers
        </h1>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleCsvUpload}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const target =
                selectedIds.size > 0
                  ? filtered.filter((c) => selectedIds.has(c.id))
                  : filtered;
              exportCustomersCsv(target, statsMap);
              toast.success(`Exported ${target.length} customer(s) to CSV.`);
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
          <Button type="button" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add customer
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
              placeholder="Search name, phone, email, city…"
              className="h-8 pl-8 text-[13px]"
            />
          </div>
          <Select
            value={consentFilter}
            onValueChange={(v) => {
              setConsentFilter(v as "all" | EcConsentStatus);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-[145px] text-[12.5px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All consent</SelectItem>
              <SelectItem value="opted_in">Opted in</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="opted_out">Opted out</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={tagFilter}
            onValueChange={(v) => {
              setTagFilter(v ?? "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-[150px] text-[12.5px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tags</SelectItem>
              {allTags.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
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
                ["contact", "Contact"],
                ["city", "City"],
                ["orders", "Orders"],
                ["spent", "Total spent"],
                ["consent", "Consent"],
                ["tags", "Tags"],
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

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/60 px-3.5 py-2 text-[13px]">
          <span className="font-medium text-foreground">{selectedIds.size} selected</span>
          <div className="flex flex-wrap items-center gap-2">
            <form
              className="flex items-center gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!bulkTagDraft.trim()) return;
                bulkTagCustomers(Array.from(selectedIds), bulkTagDraft.trim());
                toast.success(`Tagged ${selectedIds.size} customer(s).`);
                setBulkTagDraft("");
              }}
            >
              <Input
                value={bulkTagDraft}
                onChange={(e) => setBulkTagDraft(e.target.value)}
                placeholder="Add tag…"
                className="h-7 w-32 text-[12px]"
              />
              <Button type="submit" variant="outline" size="sm" className="h-7 text-[12px]">
                <Tag className="h-3 w-3" />
                Apply
              </Button>
            </form>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[12px] text-status-critical hover:text-status-critical"
              onClick={() => setConfirmDelete(Array.from(selectedIds))}
            >
              <Trash2 className="h-3 w-3" />
              Delete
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
                    aria-label="Select all customers on page"
                  />
                </th>
                <th className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Customer <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                {visibleCols.contact && <th className="px-3 py-2.5">Contact</th>}
                {visibleCols.city && <th className="px-3 py-2.5">City</th>}
                {visibleCols.orders && (
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("orders")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Orders <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                )}
                {visibleCols.spent && (
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("spent")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Total spent <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                )}
                {visibleCols.consent && <th className="px-3 py-2.5">Consent</th>}
                {visibleCols.tags && <th className="px-3 py-2.5">Tags</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-[13px] text-muted-foreground"
                  >
                    No customers match your filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((c) => {
                  const s = statsMap.get(c.id);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setActiveId(c.id)}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-muted/40",
                        selectedIds.has(c.id) && "bg-muted/30",
                      )}
                    >
                      <td
                        className="px-3 py-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={selectedIds.has(c.id)}
                          onCheckedChange={() =>
                            setSelectedIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(c.id)) next.delete(c.id);
                              else next.add(c.id);
                              return next;
                            })
                          }
                          aria-label={`Select ${c.name}`}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-foreground">{c.name}</p>
                        <p className="text-[11.5px] text-muted-foreground">{c.source}</p>
                      </td>
                      {visibleCols.contact && (
                        <td className="px-3 py-2.5">
                          <p className="text-foreground">{c.phone}</p>
                          {c.email && (
                            <p className="text-[11.5px] text-muted-foreground">{c.email}</p>
                          )}
                        </td>
                      )}
                      {visibleCols.city && (
                        <td className="px-3 py-2.5 text-muted-foreground">{c.city}</td>
                      )}
                      {visibleCols.orders && (
                        <td className="px-3 py-2.5 text-right tabular-nums text-foreground">
                          {s?.orderCount ?? 0}
                        </td>
                      )}
                      {visibleCols.spent && (
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums text-foreground">
                          {formatInr(s?.totalSpent ?? 0)}
                        </td>
                      )}
                      {visibleCols.consent && (
                        <td className="px-3 py-2.5">
                          <ConsentBadge status={c.consentStatus} />
                        </td>
                      )}
                      {visibleCols.tags && (
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {c.tags.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] text-foreground"
                              >
                                {t}
                              </span>
                            ))}
                            {c.tags.length > 2 && (
                              <span className="text-[11px] text-muted-foreground">
                                +{c.tags.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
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

      {/* Customer Profile Drawer */}
      <Sheet
        open={Boolean(activeCustomer)}
        onOpenChange={(open) => !open && setActiveId(null)}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {activeCustomer && (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle className="flex items-center justify-between gap-2 text-[17px] font-semibold">
                  <span>{activeCustomer.name}</span>
                  <ConsentBadge status={activeCustomer.consentStatus} />
                </SheetTitle>
                <p className="text-[12.5px] text-muted-foreground">
                  {activeCustomer.phone}
                  {activeCustomer.email ? ` · ${activeCustomer.email}` : ""}
                </p>
              </SheetHeader>

              <div className="mt-5 space-y-5 text-[13px]">
                <div className="grid grid-cols-3 gap-2 rounded-md border border-border bg-muted/40 p-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Total spent</p>
                    <p className="font-semibold tabular-nums text-foreground">
                      {formatInr(activeStats?.totalSpent ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Orders</p>
                    <p className="font-semibold tabular-nums text-foreground">
                      {activeStats?.orderCount ?? 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Last order</p>
                    <p className="font-medium text-foreground">
                      {formatDate(activeStats?.lastPurchaseAt ?? null)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Label className="text-[12px] text-muted-foreground">Marketing consent</Label>
                    <Select
                      value={activeCustomer.consentStatus}
                      onValueChange={(v) =>
                        setCustomerConsent(activeCustomer.id, v as EcConsentStatus)
                      }
                    >
                      <SelectTrigger className="h-7.5 w-[130px] text-[12px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="opted_in">Opted in</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="opted_out">Opted out</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {activeConversation && (
                    <Link href={`/inbox?c=${encodeURIComponent(activeConversation.id)}`}>
                      <Button type="button" variant="outline" size="sm" className="h-7.5 text-[12px]">
                        <MessageSquare className="h-3.5 w-3.5" />
                        Open chat
                      </Button>
                    </Link>
                  )}
                </div>

                {/* Tags */}
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold text-foreground">Tags</p>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {activeCustomer.tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() =>
                          updateCustomer(activeCustomer.id, {
                            tags: activeCustomer.tags.filter((x) => x !== t),
                          })
                        }
                        title="Click to remove tag"
                        className="rounded border border-border bg-muted px-2 py-0.5 text-[12px] text-foreground hover:bg-destructive/10 hover:text-status-critical"
                      >
                        {t} ×
                      </button>
                    ))}
                  </div>
                  <form
                    className="flex gap-1.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const t = tagDraft.trim();
                      if (!t || activeCustomer.tags.includes(t)) return;
                      updateCustomer(activeCustomer.id, {
                        tags: [...activeCustomer.tags, t],
                      });
                      setTagDraft("");
                    }}
                  >
                    <Input
                      value={tagDraft}
                      onChange={(e) => setTagDraft(e.target.value)}
                      placeholder="Add tag…"
                      className="h-7.5 text-[12px]"
                    />
                    <Button type="submit" variant="outline" size="sm" className="h-7.5 text-[12px]">
                      Add
                    </Button>
                  </form>
                </div>

                {/* Order history */}
                <div>
                  <p className="mb-2 text-[12px] font-semibold text-foreground">
                    Order history ({activeOrders.length})
                  </p>
                  {activeOrders.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">No orders yet.</p>
                  ) : (
                    <div className="divide-y divide-border rounded-md border border-border">
                      {activeOrders.map((ord) => (
                        <Link
                          key={ord.id}
                          href={`/orders?q=${encodeURIComponent(ord.orderNumber)}`}
                          className="flex items-center justify-between px-3 py-2 hover:bg-muted/50"
                        >
                          <div>
                            <p className="font-medium text-foreground">{ord.orderNumber}</p>
                            <p className="text-[11.5px] text-muted-foreground">
                              {formatDate(ord.orderDate)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <OrderStatusBadge status={ord.status} />
                            <span className="tabular-nums font-medium text-foreground">
                              {formatInr(ord.totalInr)}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div>
                  <p className="mb-2 text-[12px] font-semibold text-foreground">Notes</p>
                  <form
                    className="mb-2 flex gap-1.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!noteDraft.trim()) return;
                      addCustomerNote(activeCustomer.id, noteDraft.trim());
                      setNoteDraft("");
                      toast.success("Note saved.");
                    }}
                  >
                    <Input
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Add internal note…"
                      className="h-8 text-[12.5px]"
                    />
                    <Button type="submit" variant="outline" size="sm" className="h-8">
                      Save
                    </Button>
                  </form>
                  <div className="space-y-2">
                    {activeCustomer.notes.length === 0 ? (
                      <p className="text-[12px] text-muted-foreground">No notes yet.</p>
                    ) : (
                      activeCustomer.notes.map((n) => (
                        <div key={n.id} className="rounded border border-border bg-muted/30 p-2.5 text-[12px]">
                          <p className="text-foreground">{n.text}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {n.author} · {formatDate(n.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-status-critical hover:text-status-critical"
                    onClick={() => setConfirmDelete([activeCustomer.id])}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete customer
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Add Customer Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">Add customer</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddCustomer} className="space-y-3 text-[13px]">
            <div className="space-y-1">
              <Label htmlFor="cust-name">Full name</Label>
              <Input
                id="cust-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="cust-phone">WhatsApp number</Label>
                <Input
                  id="cust-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cust-city">City</Label>
                <Input id="cust-city" value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="cust-email">Email (optional)</Label>
              <Input
                id="cust-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="cust-consent">Marketing consent</Label>
                <Select
                  value={consent}
                  onValueChange={(v) => setConsent(v as EcConsentStatus)}
                >
                  <SelectTrigger id="cust-consent">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="opted_in">Opted in</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="opted_out">Opted out</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="cust-tags">Tags (comma separated)</Label>
                <Input
                  id="cust-tags"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="VIP, Bridal"
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">Add customer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title={`Delete ${confirmDelete?.length ?? 0} customer(s)?`}
        description="This removes the selected customer profile(s) from your local demo dataset. Existing orders remain intact."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (confirmDelete) {
            deleteCustomers(confirmDelete);
            if (activeId && confirmDelete.includes(activeId)) setActiveId(null);
            setSelectedIds(new Set());
            toast.success(`Deleted ${confirmDelete.length} customer(s).`);
          }
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}

function CustomersViewParams() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const defaultAddOpen = searchParams.get("new") === "1";
  return (
    <CustomersViewInner
      key={`${initialQuery}|${defaultAddOpen ? "new" : "list"}`}
      initialQuery={initialQuery}
      defaultAddOpen={defaultAddOpen}
    />
  );
}

export function CustomersView() {
  return (
    <Suspense
      fallback={
        <div className="h-[480px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <CustomersViewParams />
    </Suspense>
  );
}

export { CustomersView as CustomersDemoView };
