"use client";

import { useState } from "react";
import { AlertCircle, Bot, CheckCircle2, Send, UserCheck } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { EL_COLONIA_BRAND, formatInr } from "@/lib/elcolonia/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
  handoff?: boolean;
}

const SAMPLE_PROMPTS = [
  "Are your attars non-alcoholic?",
  "Recommend a bridal jewellery set",
  "What is your return policy?",
  "Check status for EC-2026-1047 phone 0101",
  "Are there any active coupon codes?",
];

export function AiAssistantDemoView() {
  const { state } = useDemo();
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: "assistant",
      text: "Hello! This offline simulator answers using only verified El Colonia catalog and brand facts. It requires Order ID + last 4 phone digits before sharing order status and escalates unconfirmed policies to human support.",
    },
  ]);

  const replyLocally = (query: string): ChatTurn => {
    const q = query.toLowerCase();

    const orderMatch = query.match(/EC-\d{4}-\d{4}/i);
    if (orderMatch) {
      const orderNo = orderMatch[0].toUpperCase();
      const order = state.orders.find((o) => o.orderNumber === orderNo);
      const last4Match = query.match(/\b(\d{4})\b(?!-)/g);
      const providedLast4 = last4Match?.find((digits) => digits !== "2026");

      if (!order) {
        return {
          role: "assistant",
          text: `Order ${orderNo} was not found in the current dataset. Please confirm the order number or transfer to human support.`,
          handoff: true,
        };
      }
      const actualLast4 = order.customerPhone.replace(/\D/g, "").slice(-4);
      if (!providedLast4 || providedLast4 !== actualLast4) {
        return {
          role: "assistant",
          text: `Please confirm the last 4 digits of the phone number used for ${orderNo} before sharing order status.`,
        };
      }
      return {
        role: "assistant",
        text: `Verified: Order ${order.orderNumber} (${formatInr(order.totalInr)}) is "${order.status.replaceAll("_", " ")}".${order.trackingNumber ? ` Courier: ${order.courierName} · Tracking: ${order.trackingNumber}.` : " Tracking has not been generated yet."}`,
      };
    }

    if (
      q.includes("return") ||
      q.includes("refund") ||
      q.includes("exchange") ||
      q.includes("warranty") ||
      q.includes("cod") ||
      q.includes("dispatch")
    ) {
      return {
        role: "assistant",
        text: `Return/exchange windows, refund timelines, and COD/dispatch SLAs are not confirmed on elcolonia.in yet. Transferring to support at ${EL_COLONIA_BRAND.phoneDisplay} or ${EL_COLONIA_BRAND.email}.`,
        handoff: true,
      };
    }

    if (q.includes("attar") || q.includes("alcohol") || q.includes("fragrance") || q.includes("perfume")) {
      const attars = state.products.filter((p) => p.category === "Attar");
      return {
        role: "assistant",
        text: `Two signature attars are listed (10 ml, non-alcoholic, suitable for all skin types): ${attars.map((a) => `${a.name} (${formatInr(a.priceInr)})`).join(" and ")}.`,
      };
    }

    if (q.includes("coupon") || q.includes("discount") || q.includes("offer")) {
      return {
        role: "assistant",
        text: `Verified active codes on elcolonia.in: ${EL_COLONIA_BRAND.publishedCoupons.map((c) => `${c.code} (${c.summary})`).join(" · ")}.`,
      };
    }

    if (q.includes("bridal") || q.includes("wedding") || q.includes("recommend") || q.includes("necklace")) {
      const recs = state.products.filter(
        (p) => p.collection === "Wedding Jewellery" || p.category === "Jewellery Sets",
      );
      return {
        role: "assistant",
        text: `Catalog picks: ${recs.slice(0, 3).map((r) => `${r.name} (${formatInr(r.priceInr)})`).join(", ")}.`,
      };
    }

    return {
      role: "assistant",
      text: "This assistant only answers from verified catalog and brand data. Ask about attars, bridal sets, coupon codes, return policy, or order status (e.g., EC-2026-1047 phone 0101).",
      handoff: true,
    };
  };

  const submit = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setTurns((prev) => [
      ...prev,
      { role: "user", text: trimmed },
      replyLocally(trimmed),
    ]);
    setInput("");
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          AI Assistant
        </h1>
        <span className="text-[12.5px] text-muted-foreground">
          Offline simulator · No external LLM calls
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <section className="flex h-[540px] flex-col overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border bg-muted/40 px-4">
            <Bot className="h-4 w-4 text-muted-foreground" />
            <span className="text-[13px] font-semibold text-foreground">
              Grounded support test bench
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className={cn("flex", turn.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-lg border px-3 py-2 text-[13px] leading-relaxed",
                    turn.role === "user"
                      ? "border-border bg-muted text-foreground"
                      : "border-border bg-card text-foreground",
                  )}
                >
                  <p>{turn.text}</p>
                  {turn.handoff && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground">
                      <UserCheck className="h-3 w-3 text-muted-foreground" />
                      Human handoff recommended
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="shrink-0 border-t border-border p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => submit(p)}
                  className="rounded-md border border-border bg-background px-2 py-1 text-[11.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {p}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(input);
              }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a product, coupon, policy, or order status question…"
              />
              <Button type="submit" size="sm" className="h-8.5 px-3">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
              <CheckCircle2 className="h-4 w-4 text-status-good" />
              Verified knowledge (active)
            </h2>
            <ul className="mt-3 divide-y divide-border text-[12.5px] text-muted-foreground">
              {EL_COLONIA_BRAND.verifiedFacts.map((fact, i) => (
                <li key={i} className="py-2 first:pt-0 last:pb-0">
                  {fact}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
              <AlertCircle className="h-4 w-4 text-status-warning" />
              Pending owner confirmation
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-muted-foreground">
              {EL_COLONIA_BRAND.unconfirmedBusinessItems.slice(0, 5).map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
