"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import type { EcTemplate } from "@/lib/demo/types";
import { TemplateStatusBadge } from "./status-badges";
import { ConfirmDialog } from "./confirm-dialog";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function TemplatesDemoView() {
  const { state, saveTemplate, deleteTemplate } = useDemo();
  const [selectedId, setSelectedId] = useState<string>(
    () => state.templates[0]?.id ?? "",
  );
  const [catFilter, setCatFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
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

  const liveSelected =
    state.templates.find((t) => t.id === selectedId) ?? filtered[0] ?? null;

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
    toast.success("Template draft saved (pending Meta approval before live sends).");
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
    <div className="mx-auto max-w-[1360px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          Templates
        </h1>
        <div className="flex items-center gap-2">
          <Select
            value={catFilter}
            onValueChange={(v) => setCatFilter(v ?? "all")}
          >
            <SelectTrigger className="h-8 w-[150px] text-[12.5px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectItem value="Utility">Utility</SelectItem>
              <SelectItem value="Marketing">Marketing</SelectItem>
              <SelectItem value="Authentication">Authentication</SelectItem>
            </SelectContent>
          </Select>
          <Button type="button" size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New template
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="divide-y divide-border">
            {filtered.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => setSelectedId(tpl.id)}
                className={cn(
                  "flex cursor-pointer items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40",
                  liveSelected?.id === tpl.id && "bg-muted/70",
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12.5px] font-medium text-foreground">
                      {tpl.name}
                    </span>
                    <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground">
                      {tpl.category}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[12.5px] text-muted-foreground">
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
                        setConfirmDeleteId(tpl.id);
                      }}
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-status-critical"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Neutral WhatsApp Preview */}
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-[14px] font-semibold text-foreground">
            Message preview
          </h2>
          {liveSelected ? (
            <div className="mt-3 space-y-3">
              <div className="rounded-md border border-border bg-background p-4">
                <div className="max-w-sm rounded-lg border border-emerald-200 bg-[#DCFCE7] p-3 text-[13px] text-zinc-900 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-50">
                  {liveSelected.headerText && (
                    <p className="mb-1 text-[12.5px] font-semibold">
                      {liveSelected.headerText}
                    </p>
                  )}
                  <p className="whitespace-pre-line leading-relaxed">
                    {liveSelected.bodyText}
                  </p>
                  {liveSelected.footerText && (
                    <p className="mt-1.5 text-[11px] text-emerald-800/75 dark:text-emerald-200/75">
                      {liveSelected.footerText}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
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
            <p className="mt-4 text-[12.5px] text-muted-foreground">
              Select a template to preview.
            </p>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">
              New template draft
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3 text-[13px]">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="tpl-name">Name (snake_case)</Label>
                <Input
                  id="tpl-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="elc_new_arrival_alert"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tpl-cat">Category</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) =>
                    setForm({ ...form, category: v as EcTemplate["category"] })
                  }
                >
                  <SelectTrigger id="tpl-cat">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Utility">Utility</SelectItem>
                    <SelectItem value="Marketing">Marketing</SelectItem>
                    <SelectItem value="Authentication">Authentication</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="tpl-header">Header (optional)</Label>
              <Input
                id="tpl-header"
                value={form.headerText}
                onChange={(e) => setForm({ ...form, headerText: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tpl-body">Body text (use {"{{1}}"}, {"{{2}}"} variables)</Label>
              <Textarea
                id="tpl-body"
                required
                rows={4}
                value={form.bodyText}
                onChange={(e) => setForm({ ...form, bodyText: e.target.value })}
                placeholder="Hi {{1}}, your order {{2}} is on the way!"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tpl-footer">Footer</Label>
              <Input
                id="tpl-footer"
                value={form.footerText}
                onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">Save draft</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onOpenChange={(o) => !o && setConfirmDeleteId(null)}
        title="Delete template draft?"
        description="This removes the draft template from the demo workspace."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (confirmDeleteId) {
            deleteTemplate(confirmDeleteId);
            toast.success("Draft template removed.");
          }
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
