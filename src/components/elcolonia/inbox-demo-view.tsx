"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CheckCheck,
  Image as ImageIcon,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  StickyNote,
  UserCheck,
} from "lucide-react";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import { ConsentBadge, DemoDataTag, OrderStatusBadge } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const QUICK_REPLIES = [
  "Hi! Thanks for reaching out to El Colonia. How can we assist you today?",
  "Our Blossom Signature (₹999) and Golden Aura (₹1,199) attars are 10 ml, non-alcoholic, and suitable for all skin types.",
  "Use BUMPER10 (10% off up to ₹150, min ₹1,299) or SUPER15 (15% off up to ₹300, min ₹2,149) at checkout.",
  "Let me check that policy with our Delhi team and get right back to you.",
];

export function InboxDemoView() {
  const { state, sendSimulatedMessage, updateConversation } = useDemo();
  const [selectedId, setSelectedId] = useState(state.conversations[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "pending" | "closed">("all");
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<"agent" | "note">("agent");
  const [attachment, setAttachment] = useState<{
    name: string;
    type: "image" | "document";
  } | null>(null);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.conversations.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.customerName.toLowerCase().includes(q) ||
        c.customerPhone.toLowerCase().includes(q) ||
        c.lastMessageText.toLowerCase().includes(q)
      );
    });
  }, [state.conversations, search, statusFilter]);

  const active =
    state.conversations.find((c) => c.id === selectedId) ??
    filteredConversations[0] ??
    null;

  const activeCustomer = active
    ? state.customers.find((c) => c.id === active.customerId) ?? null
    : null;

  const customerOrders = activeCustomer
    ? state.orders.filter((o) => o.customerId === activeCustomer.id)
    : [];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    updateConversation(id, { unreadCount: 0 });
  };

  const handleSend = () => {
    if (!active || (!draft.trim() && !attachment)) return;
    sendSimulatedMessage(active.id, draft, mode, attachment?.name, attachment?.type);
    toast.info(
      mode === "note"
        ? "Internal note added locally (Demo Mode)."
        : "Simulated reply recorded (Demo Mode — no real WhatsApp message sent).",
    );
    setDraft("");
    setAttachment(null);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-11rem)] min-h-[540px] max-w-[1440px] flex-col overflow-hidden rounded-lg border border-border bg-card">
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)_290px]">
        {/* Left: Conversation List */}
        <div className="flex min-h-0 flex-col border-r border-border">
          <div className="border-b border-border p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Conversations ({filteredConversations.length})
              </span>
              <DemoDataTag />
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer or message..."
                className="h-8 pl-8 text-xs"
              />
            </div>
            <div className="mt-2 flex gap-1">
              {(["all", "open", "pending", "closed"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "flex-1 rounded px-1.5 py-1 text-[11px] font-medium capitalize transition-colors",
                    statusFilter === st
                      ? "bg-primary-soft text-primary"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 divide-y divide-border overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No conversations match your filter.
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleSelect(conv.id)}
                  className={cn(
                    "flex w-full flex-col gap-1 px-3.5 py-3 text-left transition-colors",
                    active?.id === conv.id
                      ? "bg-primary-soft/70"
                      : "hover:bg-muted/50",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground">
                      {conv.customerName}
                    </span>
                    {conv.unreadCount > 0 && (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {conv.lastMessageText}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span className="capitalize">{conv.status} · {conv.assignedTo}</span>
                    <span className="tabular-nums">
                      {new Date(conv.lastMessageAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Center: Message Thread */}
        <div className="flex min-h-0 flex-col">
          {!active ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
              <MessageSquare className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm font-medium text-foreground">Select a conversation</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {active.customerName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {active.customerPhone} · {active.channelLabel}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Assign conversation"
                    value={active.assignedTo}
                    onChange={(e) =>
                      updateConversation(active.id, { assignedTo: e.target.value })
                    }
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {state.teamMembers.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Conversation status"
                    value={active.status}
                    onChange={(e) =>
                      updateConversation(active.id, {
                        status: e.target.value as "open" | "pending" | "closed",
                      })
                    }
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground capitalize"
                  >
                    <option value="open">Open</option>
                    <option value="pending">Pending</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-background/60 p-4">
                {active.messages.map((msg) => {
                  const isInbound = msg.sender === "customer";
                  const isNote = msg.sender === "note";
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col",
                        isNote
                          ? "items-center"
                          : isInbound
                            ? "items-start"
                            : "items-end",
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[82%] rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed",
                          isNote
                            ? "w-full max-w-lg border-status-warning/30 bg-status-warning/10 text-foreground"
                            : isInbound
                              ? "border-border bg-card text-foreground"
                              : "border-primary/25 bg-primary-soft text-foreground",
                        )}
                      >
                        {isNote && (
                          <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-status-warning">
                            <StickyNote className="h-3 w-3" />
                            Internal note · {msg.senderName}
                          </p>
                        )}
                        {!isNote && msg.sender === "bot" && (
                          <p className="mb-1 text-[10px] font-semibold text-primary">
                            {msg.senderName}
                          </p>
                        )}
                        <p>{msg.text}</p>
                        {msg.attachmentName && (
                          <p className="mt-1.5 inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground">
                            {msg.attachmentType === "image" ? (
                              <ImageIcon className="h-3 w-3" />
                            ) : (
                              <Paperclip className="h-3 w-3" />
                            )}
                            {msg.attachmentName}
                          </p>
                        )}
                        <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
                          <span className="tabular-nums">
                            {new Date(msg.timestamp).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {!isInbound && !isNote && (
                            <>
                              <CheckCheck className="h-3 w-3 text-primary" />
                              <span>Simulated</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Replies + Composer */}
              <div className="border-t border-border bg-card p-3">
                <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
                  {QUICK_REPLIES.map((qr, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setDraft(qr)}
                      className="shrink-0 rounded-full border border-border bg-card-2 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      Quick reply {i + 1}
                    </button>
                  ))}
                </div>

                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-md border border-border p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setMode("agent")}
                      className={cn(
                        "rounded px-2.5 py-1 font-medium transition-colors",
                        mode === "agent"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      Reply (Simulated)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("note")}
                      className={cn(
                        "rounded px-2.5 py-1 font-medium transition-colors",
                        mode === "note"
                          ? "bg-status-warning/20 text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      Internal Note
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setAttachment({ name: "lookbook-sample.jpg", type: "image" })
                      }
                      className="inline-flex h-7 items-center gap-1 rounded border border-border px-2 text-[11px] text-muted-foreground hover:bg-muted"
                    >
                      <ImageIcon className="h-3 w-3" />
                      Image
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachment({ name: "care-guide.pdf", type: "document" })
                      }
                      className="inline-flex h-7 items-center gap-1 rounded border border-border px-2 text-[11px] text-muted-foreground hover:bg-muted"
                    >
                      <Paperclip className="h-3 w-3" />
                      Doc
                    </button>
                  </div>
                </div>

                {attachment && (
                  <p className="mb-2 text-xs text-primary">
                    Attached preview: {attachment.name}{" "}
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      className="ml-1 underline"
                    >
                      Remove
                    </button>
                  </p>
                )}

                <div className="flex gap-2">
                  <Textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={2}
                    placeholder={
                      mode === "note"
                        ? "Write a private note for your team..."
                        : "Draft a WhatsApp reply (simulated in Demo Mode — nothing is sent)..."
                    }
                    className="min-h-[58px] resize-none text-sm"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                  />
                  <Button onClick={handleSend} className="shrink-0 self-end">
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                    {mode === "note" ? "Save" : "Simulate"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right: Customer Profile Rail */}
        <div className="hidden min-h-0 flex-col overflow-y-auto border-l border-border bg-card-2/50 p-4 lg:flex">
          {activeCustomer ? (
            <div className="space-y-5">
              <div>
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Customer Profile
                  </h3>
                </div>
                <p className="mt-2 text-sm font-medium text-foreground">
                  {activeCustomer.name}
                </p>
                <p className="text-xs text-muted-foreground">{activeCustomer.email}</p>
                <p className="text-xs text-muted-foreground">
                  {activeCustomer.city}, {activeCustomer.state}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <ConsentBadge status={activeCustomer.consentStatus} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-border py-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Total Spent</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                    {formatInr(activeCustomer.totalSpent)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Orders</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                    {activeCustomer.orderCount}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-foreground">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {activeCustomer.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-border bg-card px-2 py-0.5 text-[11px] text-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-foreground">
                  Recent Orders ({customerOrders.length})
                </p>
                {customerOrders.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No orders placed yet.</p>
                ) : (
                  <div className="space-y-2">
                    {customerOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="rounded-md border border-border bg-card p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium tabular-nums text-foreground">
                            {ord.orderNumber}
                          </span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {formatInr(ord.totalInr)}
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <OrderStatusBadge status={ord.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No customer linked.</p>
          )}
        </div>
      </div>
    </div>
  );
}
