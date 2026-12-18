"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Download,
  Plus,
  Search,
  Upload,
  AlertTriangle,
} from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import type { EcConsentStatus, EcCustomer } from "@/lib/demo/types";
import { ConsentBadge, DemoDataTag } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

function normalizeLast10(phone: string) {
  return phone.replace(/\D/g, "").slice(-10);
}

export function CustomersDemoView() {
  const {
    state,
    addCustomer,
    addCustomerNote,
    setCustomerConsent,
    importCustomers,
  } = useDemo();
  const [search, setSearch] = useState("");
  const [consentFilter, setConsentFilter] = useState<"all" | EcConsentStatus>("all");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [selectedCustomer, setSelectedCustomer] = useState<EcCustomer | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    "name,phone,email,city,tags\nPriya Demo,+91 98000 00901,priya.new@example.com,Noida,Festive Shopper;Attar Lover",
  );
  const [noteText, setNoteText] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    city: "",
    state: "Delhi",
    tags: "New Enquiry",
    consentStatus: "pending" as EcConsentStatus,
  });

  const allTags = useMemo(() => {
    const s = new Set<string>();
    state.customers.forEach((c) => c.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [state.customers]);

  const duplicatePhones = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of state.customers) {
      const k = normalizeLast10(c.phone);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return [...counts.entries()].filter(([, n]) => n > 1).length;
  }, [state.customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.customers.filter((c) => {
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
  }, [state.customers, search, consentFilter, tagFilter]);

  const liveSelected = selectedCustomer
    ? state.customers.find((c) => c.id === selectedCustomer.id) ?? null
    : null;

  const selectedOrders = liveSelected
    ? state.orders.filter((o) => o.customerId === liveSelected.id)
    : [];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    const dup = state.customers.some(
      (c) => normalizeLast10(c.phone) === normalizeLast10(form.phone),
    );
    if (dup) {
      toast.error("A customer with this phone number already exists.");
      return;
    }
    addCustomer({
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      city: form.city.trim() || "New Delhi",
      state: form.state.trim() || "Delhi",
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      consentStatus: form.consentStatus,
      source: "Manual",
    });
    toast.success("Customer added to demo workspace.");
    setAddOpen(false);
    setForm({
      name: "",
      phone: "",
      email: "",
      city: "",
      state: "Delhi",
      tags: "New Enquiry",
      consentStatus: "pending",
    });
  };

  const handleImport = () => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      toast.error("Paste a CSV header row plus at least one customer row.");
      return;
    }
    const rows = lines.slice(1).map((line) => {
      const [name, phone, email, city, tags] = line.split(",").map((s) => s?.trim() ?? "");
      return {
        name,
        phone,
        email,
        city,
        tags: tags ? tags.split(";").map((t) => t.trim()).filter(Boolean) : [],
      };
    });
    const res = importCustomers(rows);
    toast.success(
      `Imported ${res.imported} customer(s); skipped ${res.skippedDuplicates} duplicate(s).`,
    );
    setImportOpen(false);
  };

  const handleExport = () => {
    const headers = [
      "name",
      "phone",
      "email",
      "city",
      "total_spent_inr",
      "orders",
      "lifetime_value_inr",
      "consent_status",
      "tags",
    ];
    const rows = filtered.map((c) =>
      [
        c.name,
        c.phone,
        c.email,
        c.city,
        c.totalSpent,
        c.orderCount,
        c.lifetimeValue,
        c.consentStatus,
        c.tags.join(";"),
      ]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "elcolonia-demo-customers.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported filtered customers to CSV.");
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Customer Directory
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Unified shopper profiles with spend history, LTV, marketing consent, and tags.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="mr-1.5 h-3.5 w-3.5" />
            Import CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Customer
          </Button>
        </div>
      </div>

      {duplicatePhones > 0 && (
        <div className="flex items-center gap-2 rounded-md border border-status-warning/30 bg-status-warning/10 px-4 py-2.5 text-xs text-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0 text-status-warning" />
          <span>{duplicatePhones} potential duplicate phone number(s) detected.</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email, city..."
            className="h-9 pl-9"
          />
        </div>
        <select
          aria-label="Filter by consent"
          value={consentFilter}
          onChange={(e) => setConsentFilter(e.target.value as "all" | EcConsentStatus)}
          className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground"
        >
          <option value="all">All consent statuses</option>
          <option value="opted_in">Opted in</option>
          <option value="pending">Pending</option>
          <option value="opted_out">Opted out</option>
        </select>
        <select
          aria-label="Filter by tag"
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground"
        >
          <option value="all">All segments / tags</option>
          {allTags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-card-2 text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">WhatsApp</th>
                <th className="px-4 py-3">Total Spent</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">LTV</th>
                <th className="px-4 py-3">Consent</th>
                <th className="px-4 py-3">Segments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    No customers match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedCustomer(c)}
                    className="cursor-pointer transition-colors hover:bg-muted/40"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.email || "—"} · {c.city}
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {c.phone}
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums text-foreground">
                      {formatInr(c.totalSpent)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {c.orderCount}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-foreground">
                      {formatInr(c.lifetimeValue)}
                    </td>
                    <td className="px-4 py-3">
                      <ConsentBadge status={c.consentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {c.tags.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="rounded border border-border bg-card-2 px-1.5 py-0.5 text-[11px] text-foreground"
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
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Customer (Demo)</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Full name</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Riya Kapoor"
                />
              </div>
              <div className="space-y-1">
                <Label>WhatsApp phone</Label>
                <Input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98000 00201"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="customer@example.com"
                />
              </div>
              <div className="space-y-1">
                <Label>City</Label>
                <Input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="New Delhi"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Tags (comma-separated)</Label>
                <Input
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Marketing consent</Label>
                <select
                  value={form.consentStatus}
                  onChange={(e) =>
                    setForm({ ...form, consentStatus: e.target.value as EcConsentStatus })
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="opted_in">Opted in</option>
                  <option value="pending">Pending</option>
                  <option value="opted_out">Opted out</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Customer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Import CSV Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Import Customers via CSV (Duplicate Check Enabled)</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            Columns: <code>name,phone,email,city,tags</code> (use semicolons inside tags). Duplicate phone numbers are skipped automatically.
          </p>
          <Textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="font-mono text-xs"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleImport}>Import Rows</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Detail Sheet */}
      <Sheet open={!!liveSelected} onOpenChange={(o) => !o && setSelectedCustomer(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {liveSelected && (
            <div className="space-y-5 p-1">
              <SheetHeader>
                <SheetTitle>{liveSelected.name}</SheetTitle>
                <p className="text-xs text-muted-foreground">
                  {liveSelected.phone} · {liveSelected.email || "No email"}
                </p>
              </SheetHeader>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-card-2 p-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Spent</p>
                  <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                    {formatInr(liveSelected.totalSpent)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Orders</p>
                  <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                    {liveSelected.orderCount}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">LTV</p>
                  <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                    {formatInr(liveSelected.lifetimeValue)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Marketing Consent Status</Label>
                <select
                  value={liveSelected.consentStatus}
                  onChange={(e) =>
                    setCustomerConsent(
                      liveSelected.id,
                      e.target.value as EcConsentStatus,
                    )
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="opted_in">Opted in (Promotions &amp; updates)</option>
                  <option value="pending">Pending confirmation</option>
                  <option value="opted_out">Opted out (Order updates only)</option>
                </select>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-foreground">
                  Purchase History ({selectedOrders.length})
                </p>
                {selectedOrders.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No orders yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-medium tabular-nums text-foreground">
                            {ord.orderNumber}
                          </p>
                          <p className="text-muted-foreground">
                            {new Date(ord.orderDate).toLocaleDateString("en-IN")}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums text-foreground">
                          {formatInr(ord.totalInr)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">Customer Notes</p>
                <div className="flex gap-2">
                  <Input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add internal note..."
                    className="h-8 text-xs"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      addCustomerNote(liveSelected.id, noteText);
                      setNoteText("");
                    }}
                  >
                    Add
                  </Button>
                </div>
                <div className="space-y-2">
                  {liveSelected.notes.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No notes yet.</p>
                  ) : (
                    liveSelected.notes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-md border border-border bg-card-2 p-2.5 text-xs"
                      >
                        <p className="text-foreground">{n.text}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {n.author} · {new Date(n.createdAt).toLocaleDateString("en-IN")}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
