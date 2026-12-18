"use client";

import { useState } from "react";
import { AlertCircle, Bot, CheckCircle2, Send, UserCheck } from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { EL_COLONIA_BRAND, formatInr } from "@/lib/elcolonia/brand";
import { DemoDataTag } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
      text: "Hello! I am the El Colonia verified-knowledge assistant (Demo Simulator). I answer using only verified catalog/brand facts, require Order ID + last 4 phone digits before sharing order status, and escalate unconfirmed policies to human support.",
    },
  ]);

  const replyLocally = (query: string): ChatTurn => {
    const q = query.toLowerCase();

    // Order verification check
    const orderMatch = query.match(/EC-\d{4}-\d{4}/i);
    if (orderMatch) {
      const orderNo = orderMatch[0].toUpperCase();
      const order = state.orders.find((o) => o.orderNumber === orderNo);
      const last4Match = query.match(/\b(\d{4})\b(?!-)/g);
      const providedLast4 = last4Match?.find((digits) => digits !== "2026");

      if (!order) {
        return {
          role: "assistant",
          text: `I could not find order ${orderNo} in the current dataset. Please verify the order number or let me transfer you to our Delhi support team.`,
          handoff: true,
        };
      }
      const actualLast4 = order.customerPhone.replace(/\D/g, "").slice(-4);
      if (!providedLast4 || providedLast4 !== actualLast4) {
        return {
          role: "assistant",
          text: `To protect customer privacy, please confirm the last 4 digits of the phone number used for ${orderNo} before I share order details.`,
        };
      }
      return {
        role: "assistant",
        text: `Verified! Order ${order.orderNumber} (${formatInr(order.totalInr)}) is currently "${order.status.replaceAll("_", " ")}".${order.trackingNumber ? ` Courier: ${order.courierName} · Tracking: ${order.trackingNumber}.` : " Tracking has not been generated yet."}`,
      };
    }

    // Policy questions NOT verified on live website -> honest refusal + handoff
    if (q.includes("return") || q.includes("refund") || q.includes("exchange") || q.includes("warranty") || q.includes("cod") || q.includes("dispatch")) {
      return {
        role: "assistant",
        text: `I cannot confirm an exact return/exchange window, refund timeline, or COD/dispatch SLA because those policy terms are not published on elcolonia.in yet. I can transfer you to a human specialist at ${EL_COLONIA_BRAND.phoneDisplay} or ${EL_COLONIA_BRAND.email}.`,
        handoff: true,
      };
    }

    if (q.includes("attar") || q.includes("alcohol") || q.includes("fragrance") || q.includes("perfume")) {
      const attars = state.products.filter((p) => p.category === "Attar");
      return {
        role: "assistant",
        text: `Our website lists two signature attars, both 10 ml, non-alcoholic, and suitable for all skin types: ${attars.map((a) => `${a.name} (${formatInr(a.priceInr)})`).join(" and ")}.`,
      };
    }

    if (q.includes("coupon") || q.includes("discount") || q.includes("offer")) {
      return {
        role: "assistant",
        text: `Active codes verified on elcolonia.in: ${EL_COLONIA_BRAND.publishedCoupons.map((c) => `${c.code} (${c.summary})`).join(" · ")}.`,
      };
    }

    if (q.includes("bridal") || q.includes("wedding") || q.includes("recommend") || q.includes("necklace")) {
      const recs = state.products.filter(
        (p) => p.collection === "Wedding Jewellery" || p.category === "Jewellery Sets",
      );
      return {
        role: "assistant",
        text: `Recommended pieces from our catalog: ${recs.slice(0, 3).map((r) => `${r.name} (${formatInr(r.priceInr)})`).join(", ")}. Would you like to see matching earrings or speak with a stylist?`,
      };
    }

    return {
      role: "assistant",
      text: "I only respond using verified El Colonia catalog and brand information. Try asking about attars, bridal jewellery sets, active coupon codes, return policy, or order status (e.g., EC-2026-1047 phone 0101). Need human help? I can hand off to the support inbox.",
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
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            AI Customer Support Assistant
          </h2>
          <DemoDataTag />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Grounded strictly in verified El Colonia data. Live LLM providers (OpenAI, Anthropic, or OpenAI-compatible) are optional and configured server-side under Settings.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Interactive Grounded Playground */}
        <section className="flex h-[540px] flex-col overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border bg-card-2 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">
                Verified Support Simulator (No External API Calls)
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed ${
                    turn.role === "user"
                      ? "border-primary/25 bg-primary-soft text-foreground"
                      : "border-border bg-background text-foreground"
                  }`}
                >
                  <p>{turn.text}</p>
                  {turn.handoff && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-primary">
                      <UserCheck className="h-3 w-3" />
                      Human handoff recommended
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => submit(p)}
                  className="rounded-full border border-border bg-card-2 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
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
                placeholder="Ask a product, coupon, policy, or order status question..."
              />
              <Button type="submit">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </section>

        {/* Grounding Knowledge Base */}
        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <CheckCircle2 className="h-4 w-4 text-status-good" />
              Verified Knowledge (Active)
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
              {EL_COLONIA_BRAND.verifiedFacts.map((fact, i) => (
                <li key={i} className="border-b border-border/60 pb-2 last:border-0 last:pb-0">
                  {fact}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-status-warning/30 bg-status-warning/5 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <AlertCircle className="h-4 w-4 text-status-warning" />
              Pending Owner Confirmation (AI Escalates)
            </h3>
            <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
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
