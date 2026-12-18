"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { LayoutGrid, List, Plus, Search } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { EL_COLONIA_BRAND, formatInr } from "@/lib/elcolonia/brand";
import type { EcProduct, EcProductCategory } from "@/lib/demo/types";
import { DemoDataTag, StockBadge } from "./status-badges";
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
import { cn } from "@/lib/utils";

export function ProductsView() {
  const { state, addProduct, updateProduct } = useDemo();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stockFilter, setStockFilter] = useState<"all" | EcProduct["stockStatus"]>("all");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<EcProduct | null>(null);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "Earrings" as EcProductCategory,
    collection: "New Arrivals",
    priceInr: "499",
    regularPriceInr: "799",
    stockQty: "20",
    description: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (stockFilter !== "all" && p.stockStatus !== stockFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q)
      );
    });
  }, [state.products, search, categoryFilter, stockFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      sku: `ELC-NEW-${100 + state.products.length}`,
      name: "",
      category: "Earrings",
      collection: "New Arrivals",
      priceInr: "499",
      regularPriceInr: "799",
      stockQty: "20",
      description: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (p: EcProduct) => {
    setEditing(p);
    setForm({
      sku: p.sku,
      name: p.name,
      category: p.category,
      collection: p.collection,
      priceInr: String(p.priceInr),
      regularPriceInr: String(p.regularPriceInr),
      stockQty: String(p.stockQty),
      description: p.description,
    });
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const priceInr = Math.max(0, Number(form.priceInr) || 0);
    const regularPriceInr = Math.max(priceInr, Number(form.regularPriceInr) || priceInr);
    const stockQty = Math.max(0, Math.round(Number(form.stockQty) || 0));
    const stockStatus: EcProduct["stockStatus"] =
      stockQty === 0 ? "out_of_stock" : stockQty <= 6 ? "low_stock" : "in_stock";

    if (editing) {
      updateProduct(editing.id, {
        sku: form.sku.trim(),
        name: form.name.trim(),
        category: form.category,
        collection: form.collection.trim(),
        priceInr,
        regularPriceInr,
        stockQty,
        stockStatus,
        description: form.description.trim(),
      });
      toast.success("Product updated in demo catalog.");
    } else {
      addProduct({
        sku: form.sku.trim(),
        wooProductId: null,
        name: form.name.trim(),
        category: form.category,
        collection: form.collection.trim(),
        priceInr,
        regularPriceInr,
        stockQty,
        stockStatus,
        description: form.description.trim(),
        attributes: {},
        verifiedFromWebsite: false,
      });
      toast.success("Product added to demo catalog.");
    }
    setDialogOpen(false);
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Product Catalog
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Jewellery and non-alcoholic attar catalog prepared for WooCommerce sync. Stock counts are fictional demo quantities.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            <button
              type="button"
              aria-label="Table view"
              onClick={() => setViewMode("table")}
              className={cn(
                "rounded p-1.5",
                viewMode === "table" ? "bg-primary-soft text-primary" : "text-muted-foreground",
              )}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode("grid")}
              className={cn(
                "rounded p-1.5",
                viewMode === "grid" ? "bg-primary-soft text-primary" : "text-muted-foreground",
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
          <Button size="sm" onClick={openAdd}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, product name, collection..."
            className="h-9 pl-9"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">All categories</option>
          {EL_COLONIA_BRAND.productCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by stock"
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as "all" | EcProduct["stockStatus"])}
          className="h-9 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">All inventory</option>
          <option value="in_stock">In stock</option>
          <option value="low_stock">Low stock</option>
          <option value="out_of_stock">Out of stock</option>
        </select>
      </div>

      {viewMode === "table" ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-card-2 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Selling Price</th>
                  <th className="px-4 py-3">MRP</th>
                  <th className="px-4 py-3">Inventory</th>
                  <th className="px-4 py-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => openEdit(p)}
                    className="cursor-pointer transition-colors hover:bg-muted/40"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.collection}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {p.sku}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{p.category}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-foreground">
                      {formatInr(p.priceInr)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground line-through">
                      {formatInr(p.regularPriceInr)}
                    </td>
                    <td className="px-4 py-3">
                      <StockBadge status={p.stockStatus} qty={p.stockQty} />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {p.verifiedFromWebsite ? "elcolonia.in" : "Demo"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const discount =
              p.regularPriceInr > p.priceInr
                ? Math.round(((p.regularPriceInr - p.priceInr) / p.regularPriceInr) * 100)
                : 0;
            return (
              <div
                key={p.id}
                onClick={() => openEdit(p)}
                className="flex cursor-pointer flex-col justify-between gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {p.sku}
                    </span>
                    <StockBadge status={p.stockStatus} qty={p.stockQty} />
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-foreground">
                    {p.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {p.description}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-semibold tabular-nums text-foreground">
                      {formatInr(p.priceInr)}
                    </span>
                    {discount > 0 && (
                      <span className="text-xs text-muted-foreground line-through tabular-nums">
                        {formatInr(p.regularPriceInr)}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-primary">{p.category}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Product" : "Add Product"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>SKU</Label>
                <Input
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as EcProductCategory })
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {EL_COLONIA_BRAND.productCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Product Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Price (INR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.priceInr}
                  onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>MRP (INR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.regularPriceInr}
                  onChange={(e) =>
                    setForm({ ...form, regularPriceInr: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Stock Qty</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.stockQty}
                  onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Product</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
