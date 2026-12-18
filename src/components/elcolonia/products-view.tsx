"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import type { EcProduct, EcProductCategory } from "@/lib/demo/types";
import { StockBadge } from "./status-badges";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CATEGORIES: EcProductCategory[] = [
  "Earrings",
  "Rings",
  "Necklace Sets",
  "Bangle & Bracelet",
  "Attar",
  "Mangalsutra",
  "Jewellery Sets",
];

function ProductsViewInner({
  initialQuery,
  defaultCreateOpen,
}: {
  initialQuery: string;
  defaultCreateOpen: boolean;
}) {
  const { state, addProduct, updateProduct } = useDemo();

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<"all" | EcProductCategory>("all");
  const [createOpen, setCreateOpen] = useState(defaultCreateOpen);
  const [editing, setEditing] = useState<EcProduct | null>(null);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [cat, setCat] = useState<EcProductCategory>("Earrings");
  const [price, setPrice] = useState("999");
  const [stockQty, setStockQty] = useState("15");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [state.products, query, category]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Math.max(1, Number(price) || 0);
    const numStock = Math.max(0, Math.floor(Number(stockQty) || 0));
    if (editing) {
      updateProduct(editing.id, {
        name: name.trim() || editing.name,
        priceInr: numPrice,
        stockQty: numStock,
      });
      toast.success("Product updated.");
      setEditing(null);
      return;
    }
    if (!name.trim() || !sku.trim()) {
      toast.error("Name and SKU are required.");
      return;
    }
    addProduct({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      wooProductId: null,
      category: cat,
      collection: "Core Catalog",
      priceInr: numPrice,
      regularPriceInr: numPrice,
      stockQty: numStock,
      stockStatus: numStock === 0 ? "out_of_stock" : numStock <= 6 ? "low_stock" : "in_stock",
      description: "",
      attributes: {},
      verifiedFromWebsite: false,
    });
    toast.success("Product added in Demo Mode.");
    setCreateOpen(false);
    setName("");
    setSku("");
  };

  const openEdit = (p: EcProduct) => {
    setEditing(p);
    setName(p.name);
    setSku(p.sku);
    setCat(p.category);
    setPrice(String(p.priceInr));
    setStockQty(String(p.stockQty));
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Products
        </h1>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditing(null);
            setName("");
            setSku("");
            setPrice("999");
            setStockQty("15");
            setCreateOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add product
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SKU or product…"
            className="h-8 pl-8 text-[13px]"
          />
        </div>
        <Select
          value={category}
          onValueChange={(v) => setCategory((v ?? "all") as "all" | EcProductCategory)}
        >
          <SelectTrigger className="h-8 w-[180px] text-[12.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] font-medium text-muted-foreground">
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Inventory</th>
                <th className="px-4 py-2.5 text-right">Price</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    No products match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/40">
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="text-[11.5px] text-muted-foreground">{p.collection}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[12px] text-muted-foreground">
                      {p.sku}
                    </td>
                    <td className="px-4 py-2.5 text-foreground">{p.category}</td>
                    <td className="px-4 py-2.5">
                      <StockBadge status={p.stockStatus} qty={p.stockQty} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium tabular-nums text-foreground">
                      {formatInr(p.priceInr)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-[12px]"
                        onClick={() => openEdit(p)}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={createOpen || Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false);
            setEditing(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">
              {editing ? "Edit product" : "Add product"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3 text-[13px]">
            <div className="space-y-1">
              <Label htmlFor="prod-name">Product name</Label>
              <Input
                id="prod-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            {!editing && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="prod-sku">SKU</Label>
                  <Input
                    id="prod-sku"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="EC-EAR-01"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="prod-cat">Category</Label>
                  <Select value={cat} onValueChange={(v) => setCat(v as EcProductCategory)}>
                    <SelectTrigger id="prod-cat">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="prod-price">Price (INR)</Label>
                <Input
                  id="prod-price"
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod-stock">Stock qty</Label>
                <Input
                  id="prod-stock"
                  type="number"
                  min={0}
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCreateOpen(false);
                  setEditing(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                {editing ? "Save changes" : "Add product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProductsViewParams() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const defaultCreateOpen = searchParams.get("new") === "1";
  return (
    <ProductsViewInner
      key={`${initialQuery}|${defaultCreateOpen ? "new" : "list"}`}
      initialQuery={initialQuery}
      defaultCreateOpen={defaultCreateOpen}
    />
  );
}

export function ProductsView() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <ProductsViewParams />
    </Suspense>
  );
}
