"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import type { EcTemplate } from "@/lib/demo/types";
import { DemoDataTag, TemplateStatusBadge } from "./status-badges";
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

export function TemplatesDemoView() {
  const { state, saveTemplate, deleteTemplate } = useDemo();
  const [selected, setSelected] = useState<EcTemplate | null>(state.templates[0] ?? null);
  const [catFilter, setCatFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "Utility" as EcTemplate["category"],
    language: "en",
    headerText: "",
    bodyText: "",
    footerText: "El Colonia · elcolonia.in",
  });

  const filtered = useMemo(
    () =>
      state.templates.filter(
        (t) => catFilter === "all" || t.category === catFilter,
      ),
    [state.templates, catFilter],
  );

  const liveSelected = selected
    ? state.templates.find((t) => t.id === selected.id) ?? filtered[0] ?? null
    : filtered[0] ?? null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const vars = Array.from(form.bodyText.matchAll(/\{\{(\d+)\}\}/g)).map(
      (m) => `var_${m[1]}`,
    );
    saveTemplate({
      name: form.name.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_"),
      category: form.category,
      language: form.language,
      status: "Draft",
      headerText: form.headerText.trim() || undefined,
      bodyText: form.bodyText.trim(),
      footerText: form.footerText.trim() || undefined,
      variables: vars,
    });
    toast.success("Template draft saved (ready for Meta Business approval).");
    setOpen(false);
    setForm({
      name: "",
      category: "Utility",
      language: "en",
      headerText: "",
      bodyText: "",
      footerText: "El Colonia · elcolonia.in",
    });
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Message Templates
            </h2>
            <DemoDataTag />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Pre-drafted Meta WhatsApp Business API templates. Submit for Meta approval before production use.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Filter category"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-3 text-sm"
          >
            <option value="all">All categories</option>
            <option value="Utility">Utility</option>
            <option value="Marketing">Marketing</option>
            <option value="Authentication">Authentication</option>
          </select>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            New Template
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="divide-y divide-border">
            {filtered.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => setSelected(tpl)}
                className={`flex cursor-pointer items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 ${
                  liveSelected?.id === tpl.id ? "bg-primary-soft/60" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {tpl.name}
                    </span>
                    <span className="rounded border border-border bg-card-2 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {tpl.category}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {tpl.bodyText}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <TemplateStatusBadge status={tpl.status} />
                  {tpl.status === "Draft" && (
                    <button
                      type="button"
                      aria-label={`Delete ${tpl.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTemplate(tpl.id);
                        toast.success("Draft template removed.");
                      }}
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* WhatsApp Preview */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground">
            Template Preview
          </h3>
          {liveSelected ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-border bg-[#efeae2] p-4 dark:bg-[#1f1a14]">
                <div className="max-w-sm rounded-lg border border-border bg-card p-3.5 text-sm shadow-sm">
                  {liveSelected.headerText && (
                    <p className="mb-1.5 text-xs font-semibold text-foreground">
                      {liveSelected.headerText}
                    </p>
                  )}
                  <p className="whitespace-pre-line text-[13px] leading-relaxed text-foreground">
                    {liveSelected.bodyText}
                  </p>
                  {liveSelected.footerText && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      {liveSelected.footerText}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>Language: {liveSelected.language}</span>
                <span>·</span>
                <span>
                  Variables:{" "}
                  {liveSelected.variables.length
                    ? liveSelected.variables.join(", ")
                    : "None"}
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xs text-muted-foreground">Select a template to preview.</p>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create WhatsApp Template Draft</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Template Name (snake_case)</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="elc_new_arrival_alert"
                />
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as EcTemplate["category"] })
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="Utility">Utility</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Authentication">Authentication</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Header (optional)</Label>
              <Input
                value={form.headerText}
                onChange={(e) => setForm({ ...form, headerText: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Body Text (use {"{{1}}"}, {"{{2}}"} variables)</Label>
              <Textarea
                required
                rows={4}
                value={form.bodyText}
                onChange={(e) => setForm({ ...form, bodyText: e.target.value })}
                placeholder="Hi {{1}}, your order {{2}} is on the way!"
              />
            </div>
            <div className="space-y-1">
              <Label>Footer</Label>
              <Input
                value={form.footerText}
                onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Draft</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
