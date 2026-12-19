"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STORAGE_PREFIX = "elcolonia.onboarding.v1";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function readState(key: string): string {
  try {
    return localStorage.getItem(key) ?? "{}";
  } catch {
    return "{}";
  }
}

const STEPS = [
  { id: "business_profile", title: "Configure business profile", href: "/settings?tab=profile", optional: false },
  { id: "invite_team", title: "Invite employees", href: "/team", optional: true },
  { id: "connect_store", title: "Connect existing or future shopping website", href: "/integrations", optional: true },
  { id: "connect_whatsapp", title: "Configure WhatsApp Business Cloud API", href: "/integrations", optional: true },
  { id: "payment_shipping", title: "Configure payment and shipping integrations", href: "/integrations", optional: true },
  { id: "automations", title: "Activate available automation workflows", href: "/automations", optional: true },
  { id: "launch_review", title: "Review launch readiness", href: "/settings?tab=security", optional: false },
] as const;

interface StoredOnboarding {
  dismissed?: boolean;
  done?: string[];
  skipped?: string[];
}

export function OwnerOnboardingChecklist({
  accountId,
  role,
}: {
  accountId?: string | null;
  role?: string | null;
}) {
  const isPrivileged = role === "owner" || role === "admin";
  const key = `${STORAGE_PREFIX}:${accountId || "default"}`;
  const raw = useSyncExternalStore(subscribe, () => readState(key), () => "{}");
  const [expanded, setExpanded] = useState(true);

  if (!isPrivileged) return null;

  let parsed: StoredOnboarding = {};
  try {
    parsed = JSON.parse(raw) as StoredOnboarding;
  } catch {
    parsed = {};
  }
  if (parsed.dismissed) return null;

  const doneSet = new Set(parsed.done ?? []);
  const skippedSet = new Set(parsed.skipped ?? []);
  const completedCount = STEPS.filter((s) => doneSet.has(s.id) || skippedSet.has(s.id)).length;

  const update = (next: StoredOnboarding) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // ignore
    }
    listeners.forEach((fn) => fn());
  };

  const toggleDone = (id: string) => {
    const nextDone = new Set(doneSet);
    const nextSkipped = new Set(skippedSet);
    if (nextDone.has(id)) nextDone.delete(id);
    else {
      nextDone.add(id);
      nextSkipped.delete(id);
    }
    update({ ...parsed, done: [...nextDone], skipped: [...nextSkipped] });
  };

  const skipStep = (id: string) => {
    const nextSkipped = new Set(skippedSet);
    nextSkipped.add(id);
    update({ ...parsed, skipped: [...nextSkipped] });
  };

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-[14px] font-semibold text-foreground">
            Owner setup checklist
          </h2>
          <p className="text-[12px] text-muted-foreground">
            {completedCount} of {STEPS.length} complete · Optional integrations can be skipped
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 text-[12px]"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Collapse" : "Expand"}
          </Button>
          <button
            type="button"
            aria-label="Dismiss setup checklist"
            onClick={() => update({ ...parsed, dismissed: true })}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <ol className="divide-y divide-border">
          {STEPS.map((s) => {
            const isDone = doneSet.has(s.id);
            const isSkipped = skippedSet.has(s.id);
            return (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-[13px]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    aria-label={isDone ? `Mark "${s.title}" incomplete` : `Mark "${s.title}" done`}
                    onClick={() => toggleDone(s.id)}
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isDone
                        ? "border-status-good bg-status-good text-white"
                        : isSkipped
                          ? "border-border bg-muted text-muted-foreground"
                          : "border-border hover:border-foreground",
                    )}
                  >
                    {isDone && <Check className="h-3 w-3" />}
                  </button>
                  <span
                    className={cn(
                      "truncate",
                      isDone || isSkipped
                        ? "text-muted-foreground line-through"
                        : "font-medium text-foreground",
                    )}
                  >
                    {s.title}
                  </span>
                  {s.optional && !isDone && !isSkipped && (
                    <span className="text-[11px] text-muted-foreground">Optional</span>
                  )}
                </div>

                {!isDone && !isSkipped && (
                  <div className="flex shrink-0 items-center gap-2">
                    {s.optional && (
                      <button
                        type="button"
                        onClick={() => skipStep(s.id)}
                        className="text-[12px] text-muted-foreground hover:text-foreground"
                      >
                        Skip
                      </button>
                    )}
                    <Link
                      href={s.href}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[12px] font-medium text-foreground hover:bg-muted"
                    >
                      Open
                      <ChevronRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
