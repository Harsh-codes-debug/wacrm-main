"use client";

import { Suspense, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CheckCheck,
  FileText,
  Image as ImageIcon,
  Info,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Search,
  Send,
  ShoppingBag,
  StickyNote,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/lib/demo/demo-store";
import { formatInr } from "@/lib/elcolonia/brand";
import { ConsentBadge, OrderStatusBadge } from "./status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { cn } from "@/lib/utils";

const QUICK_REPLIES = [
  {
    label: "Coupon BUMPER10",
    text: "Use code BUMPER10 on orders of ₹1,299 or more for 10% off (up to ₹150).",
  },
  {
    label: "Coupon SUPER15",
    text: "Use code SUPER15 on orders of ₹2,149 or more for 15% off (up to ₹300).",
  },
  {
    label: "Dispatch timeline",
    text: "Orders placed before 2 PM are packed the same business day. Tracking is shared here once dispatched.",
  },
  {
    label: "Support hours",
    text: "Our New Delhi support team is available Mon–Sat, 10:00 AM–7:00 PM IST.",
  },
];

const INFO_PANEL_KEY = "elcolonia.inbox.infoPanel";
const infoPanelListeners = new Set<() => void>();

function subscribeInfoPanel(cb: () => void) {
  infoPanelListeners.add(cb);
  return () => {
    infoPanelListeners.delete(cb);
  };
}

function getInfoPanelSnapshot(): boolean {
  try {
    return localStorage.getItem(INFO_PANEL_KEY) !== "0";
  } catch {
    return true;
  }
}

function getServerInfoPanelSnapshot(): boolean {
  return true;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatShortRelative(iso: string, nowMs: number): string {
  const mins = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function InboxDemoInner({
  initialFilter,
  paramConvId,
}: {
  initialFilter: "all" | "unread";
  paramConvId: string | null;
}) {
  const { state, sendSimulatedMessage, updateConversation, addCustomerNote } =
    useDemo();
  const [now] = useState(() => Date.now());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "open" | "unassigned">(
    initialFilter,
  );
  const [selectedId, setSelectedId] = useState<string>(
    () => paramConvId ?? state.conversations[0]?.id ?? "",
  );
  const showInfo = useSyncExternalStore(
    subscribeInfoPanel,
    getInfoPanelSnapshot,
    getServerInfoPanelSnapshot,
  );
  const [composerMode, setComposerMode] = useState<"agent" | "note">("agent");
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<{
    name: string;
    type: "image" | "document";
  } | null>(null);
  const [customerNoteDraft, setCustomerNoteDraft] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);

  const toggleInfoPanel = () => {
    const next = !getInfoPanelSnapshot();
    try {
      localStorage.setItem(INFO_PANEL_KEY, next ? "1" : "0");
    } catch {
      // ignore
    }
    infoPanelListeners.forEach((fn) => fn());
  };

  const approvedTemplates = useMemo(
    () => state.templates.filter((t) => t.status === "Approved"),
    [state.templates],
  );

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.conversations]
      .sort((a, b) => (a.lastMessageAt < b.lastMessageAt ? 1 : -1))
      .filter((c) => {
        if (filter === "unread" && c.unreadCount === 0) return false;
        if (filter === "open" && c.status !== "open") return false;
        if (filter === "unassigned" && c.assignedTo !== "Unassigned") return false;
        if (!q) return true;
        return (
          c.customerName.toLowerCase().includes(q) ||
          c.customerPhone.toLowerCase().includes(q) ||
          c.lastMessageText.toLowerCase().includes(q)
        );
      });
  }, [state.conversations, search, filter]);

  const activeConv =
    state.conversations.find((c) => c.id === selectedId) ??
    filteredConversations[0] ??
    null;

  const activeCustomer = activeConv
    ? state.customers.find((c) => c.id === activeConv.customerId) ?? null
    : null;

  const activeOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return state.orders
      .filter((o) => o.customerId === activeCustomer.id)
      .sort((a, b) => (a.orderDate < b.orderDate ? 1 : -1))
      .slice(0, 4);
  }, [state.orders, activeCustomer]);

  const selectConversation = (id: string) => {
    setSelectedId(id);
    const conv = state.conversations.find((c) => c.id === id);
    if (conv && conv.unreadCount > 0) {
      updateConversation(id, { unreadCount: 0 });
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv) return;
    if (!draft.trim() && !attachment) return;
    sendSimulatedMessage(
      activeConv.id,
      draft,
      composerMode,
      attachment?.name,
      attachment?.type,
    );
    setDraft("");
    setAttachment(null);
    if (composerMode === "agent") {
      toast.info("Message simulated in Demo Mode — no WhatsApp message sent.");
    } else {
      toast.success("Internal note added.");
    }
  };

  const handleAddCustomerNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer || !customerNoteDraft.trim()) return;
    addCustomerNote(activeCustomer.id, customerNoteDraft.trim());
    setCustomerNoteDraft("");
    toast.success("Customer note saved.");
  };

  const unreadTotal = state.conversations.reduce((s, c) => s + c.unreadCount, 0);

  return (
    <div className="mx-auto flex h-[calc(100vh-116px)] min-h-[560px] max-w-[1440px] overflow-hidden rounded-lg border border-border bg-card">
      {/* LEFT PANEL: Conversation list */}
      <aside className="flex w-full shrink-0 flex-col border-r border-border md:w-[290px]">
        <div className="border-b border-border p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations…"
              className="h-8 pl-8 text-[13px]"
            />
          </div>
          <div className="mt-2 flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: "all", label: "All" },
                { id: "unread", label: `Unread${unreadTotal > 0 ? ` (${unreadTotal})` : ""}` },
                { id: "open", label: "Open" },
                { id: "unassigned", label: "Unassigned" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "whitespace-nowrap rounded px-2 py-1 text-[12px] font-medium transition-colors",
                  filter === tab.id
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-border overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="px-4 py-12 text-center text-[13px] text-muted-foreground">
              No conversations match this filter.
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const selected = activeConv?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => selectConversation(conv.id)}
                  className={cn(
                    "block w-full px-3.5 py-3 text-left transition-colors",
                    selected ? "bg-muted" : "hover:bg-muted/50",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "truncate text-[13px]",
                        conv.unreadCount > 0
                          ? "font-semibold text-foreground"
                          : "font-medium text-foreground",
                      )}
                    >
                      {conv.customerName}
                    </span>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      {formatShortRelative(conv.lastMessageAt, now)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="truncate text-[12.5px] text-muted-foreground">
                      {conv.lastMessageText}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-whatsapp px-1 text-[10px] font-semibold tabular-nums text-white">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="capitalize">{conv.status}</span>
                    <span>·</span>
                    <span className="truncate">{conv.assignedTo}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* MIDDLE PANEL: Active conversation thread + composer */}
      <section className="flex min-w-0 flex-1 flex-col bg-background">
        {activeConv ? (
          <>
            <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4">
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-foreground">
                  {activeConv.customerName}
                </p>
                <p className="truncate text-[12px] text-muted-foreground">
                  {activeConv.customerPhone}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Select
                  value={activeConv.status}
                  onValueChange={(v) =>
                    updateConversation(activeConv.id, {
                      status: v as "open" | "pending" | "closed",
                    })
                  }
                >
                  <SelectTrigger className="h-7.5 w-[104px] text-[12px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={activeConv.assignedTo}
                  onValueChange={(v) =>
                    v && updateConversation(activeConv.id, { assignedTo: v })
                  }
                >
                  <SelectTrigger className="hidden h-7.5 w-[132px] text-[12px] sm:flex">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Unassigned">Unassigned</SelectItem>
                    {state.teamMembers.map((m) => (
                      <SelectItem key={m.id} value={m.name}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="hidden h-7.5 w-7.5 lg:inline-flex"
                  onClick={toggleInfoPanel}
                  title={showInfo ? "Hide customer panel" : "Show customer panel"}
                >
                  {showInfo ? (
                    <PanelRightClose className="h-3.5 w-3.5" />
                  ) : (
                    <PanelRightOpen className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {activeConv.messages.map((msg) => {
                if (msg.sender === "note") {
                  return (
                    <div
                      key={msg.id}
                      className="mx-auto max-w-lg rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                      <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-medium">
                        <StickyNote className="h-3 w-3" />
                        Internal note · {msg.senderName} · {formatTime(msg.timestamp)}
                      </div>
                      <p>{msg.text}</p>
                    </div>
                  );
                }

                const inbound = msg.sender === "customer";
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col",
                      inbound ? "items-start" : "items-end",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[78%] rounded-lg border px-3 py-2 text-[13px] leading-relaxed",
                        inbound
                          ? "border-border bg-card text-foreground"
                          : "border-emerald-200 bg-[#DCFCE7] text-zinc-900 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-50",
                      )}
                    >
                      {msg.attachmentName && (
                        <div className="mb-1.5 flex items-center gap-1.5 rounded border border-black/10 bg-black/5 px-2 py-1 text-[12px] dark:border-white/10 dark:bg-white/5">
                          {msg.attachmentType === "image" ? (
                            <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate">{msg.attachmentName}</span>
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      <div
                        className={cn(
                          "mt-1 flex items-center gap-1 text-[10.5px]",
                          inbound
                            ? "justify-start text-muted-foreground"
                            : "justify-end text-emerald-800/75 dark:text-emerald-200/75",
                        )}
                      >
                        <span>{formatTime(msg.timestamp)}</span>
                        {!inbound && (
                          <>
                            {msg.status === "read" ? (
                              <CheckCheck className="h-3 w-3 text-whatsapp" />
                            ) : msg.status === "delivered" ? (
                              <CheckCheck className="h-3 w-3" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )}
                            {msg.status === "simulated" && <span>· Simulated</span>}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="shrink-0 border-t border-border bg-card p-3"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-md border border-border bg-background p-0.5 text-[12px]">
                  <button
                    type="button"
                    onClick={() => setComposerMode("agent")}
                    className={cn(
                      "rounded px-2.5 py-0.5 font-medium transition-colors",
                      composerMode === "agent"
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    WhatsApp reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("note")}
                    className={cn(
                      "rounded px-2.5 py-0.5 font-medium transition-colors",
                      composerMode === "note"
                        ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Internal note
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <Popover open={quickOpen} onOpenChange={setQuickOpen}>
                    <PopoverTrigger
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[12px] text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Zap className="h-3 w-3" />
                      Quick replies
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-72 p-1.5">
                      {QUICK_REPLIES.map((qr) => (
                        <button
                          key={qr.label}
                          type="button"
                          onClick={() => {
                            setDraft((d) => (d ? `${d} ${qr.text}` : qr.text));
                            setComposerMode("agent");
                            setQuickOpen(false);
                          }}
                          className="block w-full rounded px-2.5 py-2 text-left hover:bg-muted"
                        >
                          <p className="text-[12.5px] font-medium text-foreground">
                            {qr.label}
                          </p>
                          <p className="truncate text-[11.5px] text-muted-foreground">
                            {qr.text}
                          </p>
                        </button>
                      ))}
                    </PopoverContent>
                  </Popover>

                  <Popover open={tplOpen} onOpenChange={setTplOpen}>
                    <PopoverTrigger
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[12px] text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <FileText className="h-3 w-3" />
                      Templates
                    </PopoverTrigger>
                    <PopoverContent align="end" className="max-h-64 w-80 overflow-y-auto p-1.5">
                      {approvedTemplates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            setDraft(tpl.bodyText);
                            setComposerMode("agent");
                            setTplOpen(false);
                          }}
                          className="block w-full rounded px-2.5 py-2 text-left hover:bg-muted"
                        >
                          <p className="text-[12.5px] font-medium text-foreground">
                            {tpl.name}
                          </p>
                          <p className="line-clamp-2 text-[11.5px] text-muted-foreground">
                            {tpl.bodyText}
                          </p>
                        </button>
                      ))}
                    </PopoverContent>
                  </Popover>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-[12px]"
                    onClick={() =>
                      setAttachment(
                        attachment
                          ? null
                          : { name: "elcolonia-catalog-preview.jpg", type: "image" },
                      )
                    }
                    title="Attach sample file"
                  >
                    <Paperclip className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {attachment && (
                <div className="mb-2 inline-flex items-center gap-2 rounded border border-border bg-muted px-2 py-1 text-[12px]">
                  <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{attachment.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  placeholder={
                    composerMode === "note"
                      ? "Write an internal note for your team…"
                      : "Type a WhatsApp reply… (simulated in Demo Mode)"
                  }
                  className="min-h-[42px] max-h-28 resize-none text-[13px]"
                />
                <Button type="submit" size="sm" className="h-10 shrink-0 gap-1.5 px-3.5">
                  <Send className="h-3.5 w-3.5" />
                  {composerMode === "note" ? "Add note" : "Send"}
                </Button>
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                <Info className="h-3 w-3 shrink-0" />
                Live WhatsApp sending is disabled in Demo Mode.
              </p>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6 text-[13px] text-muted-foreground">
            Select a conversation to begin.
          </div>
        )}
      </section>

      {/* RIGHT PANEL: Collapsible Customer Info */}
      {showInfo && activeCustomer && (
        <aside className="hidden w-[290px] shrink-0 flex-col border-l border-border bg-card lg:flex">
          <div className="flex h-13 shrink-0 items-center justify-between border-b border-border px-4">
            <h2 className="text-[13px] font-semibold text-foreground">
              Customer details
            </h2>
            <Link
              href={`/customers?q=${encodeURIComponent(activeCustomer.name)}`}
              className="text-[12px] text-muted-foreground hover:text-foreground hover:underline"
            >
              Profile
            </Link>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto p-4 text-[13px]">
            <div>
              <p className="font-semibold text-foreground">{activeCustomer.name}</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {activeCustomer.phone}
              </p>
              {activeCustomer.email && (
                <p className="text-[12px] text-muted-foreground">
                  {activeCustomer.email}
                </p>
              )}
              <p className="text-[12px] text-muted-foreground">
                {activeCustomer.city}, {activeCustomer.state}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <ConsentBadge status={activeCustomer.consentStatus} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-md border border-border bg-muted/40 p-2.5">
              <div>
                <p className="text-[11px] text-muted-foreground">Lifetime value</p>
                <p className="font-semibold tabular-nums text-foreground">
                  {formatInr(activeCustomer.lifetimeValue)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Orders</p>
                <p className="font-semibold tabular-nums text-foreground">
                  {activeCustomer.orderCount}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground" />
                Recent orders
              </p>
              {activeOrders.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">No orders yet.</p>
              ) : (
                <div className="space-y-2">
                  {activeOrders.map((ord) => (
                    <Link
                      key={ord.id}
                      href={`/orders?q=${encodeURIComponent(ord.orderNumber)}`}
                      className="block rounded-md border border-border p-2 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[12.5px] font-medium text-foreground">
                          {ord.orderNumber}
                        </span>
                        <span className="text-[12.5px] font-medium tabular-nums text-foreground">
                          {formatInr(ord.totalInr)}
                        </span>
                      </div>
                      <div className="mt-1">
                        <OrderStatusBadge status={ord.status} />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-foreground">Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {activeCustomer.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border bg-muted px-2 py-0.5 text-[11.5px] text-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[12px] font-semibold text-foreground">
                Internal notes
              </p>
              <form onSubmit={handleAddCustomerNote} className="mb-2 flex gap-1.5">
                <Input
                  value={customerNoteDraft}
                  onChange={(e) => setCustomerNoteDraft(e.target.value)}
                  placeholder="Add note…"
                  className="h-7.5 text-[12px]"
                />
                <Button type="submit" size="sm" variant="outline" className="h-7.5 px-2.5 text-[12px]">
                  Save
                </Button>
              </form>
              <div className="space-y-2">
                {activeCustomer.notes.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">No notes yet.</p>
                ) : (
                  activeCustomer.notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded border border-border bg-muted/30 p-2 text-[12px]"
                    >
                      <p className="text-foreground">{n.text}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {n.author}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

function InboxDemoParams() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get("filter") === "unread" ? "unread" : "all";
  const paramConvId = searchParams.get("c");
  return (
    <InboxDemoInner
      key={`${initialFilter}|${paramConvId ?? ""}`}
      initialFilter={initialFilter}
      paramConvId={paramConvId}
    />
  );
}

export function InboxDemoView() {
  return (
    <Suspense
      fallback={
        <div className="h-[560px] animate-pulse rounded-lg border border-border bg-card" />
      }
    >
      <InboxDemoParams />
    </Suspense>
  );
}
