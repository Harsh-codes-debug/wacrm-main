"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { DEMO_STORAGE_KEY, isDemoClientActive } from "./mode";
import { createElColoniaDemoSeed } from "./elcolonia-seed";
import { executeWorkflowGraph } from "@/lib/workflows/engine";
import { getIntegrationCatalogItem } from "@/lib/integrations/catalog";
import type { EcWorkflow, EcWorkflowRun, WorkflowStatus } from "@/lib/workflows/types";
import type { EcIntegrationState } from "./workflows-seed";
import type {
  DemoState,
  EcAbandonedCart,
  EcBusinessSettings,
  EcCampaign,
  EcConsentStatus,
  EcCustomer,
  EcOrder,
  EcOrderStatus,
  EcProduct,
  EcTeamMember,
  EcTemplate,
} from "./types";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface DemoContextValue {
  isDemo: boolean;
  ready: boolean;
  state: DemoState;
  resetDemo: () => void;
  exitDemo: () => Promise<void>;
  // Customers
  addCustomer: (input: Omit<EcCustomer, "id" | "createdAt" | "notes" | "totalSpent" | "orderCount" | "lifetimeValue" | "lastPurchaseAt" | "consentUpdatedAt">) => EcCustomer;
  updateCustomer: (id: string, patch: Partial<EcCustomer>) => void;
  addCustomerNote: (customerId: string, text: string) => void;
  setCustomerConsent: (customerId: string, status: EcConsentStatus) => void;
  importCustomers: (rows: Array<{ name: string; phone: string; email?: string; city?: string; tags?: string[]; consentStatus?: EcConsentStatus }>) => { imported: number; skippedDuplicates: number };
  // Products
  addProduct: (input: Omit<EcProduct, "id" | "updatedAt">) => EcProduct;
  updateProduct: (id: string, patch: Partial<EcProduct>) => void;
  // Orders
  createOrder: (input: {
    customerId: string;
    items: EcOrder["items"];
    couponCode?: string | null;
    paymentMethod: EcOrder["paymentMethod"];
    shippingAddress: string;
  }) => EcOrder;
  updateOrderStatus: (orderId: string, status: EcOrderStatus, note: string) => void;
  bulkUpdateOrderStatus: (orderIds: string[], status: EcOrderStatus) => void;
  updateOrderTracking: (orderId: string, courierName: string, trackingNumber: string, trackingUrl?: string) => void;
  deleteCustomers: (ids: string[]) => void;
  bulkTagCustomers: (ids: string[], tag: string) => void;
  // Abandoned carts
  sendCartReminder: (cartId: string) => { ok: boolean; reason?: string };
  markCartRecovered: (cartId: string) => void;
  // Inbox
  sendSimulatedMessage: (conversationId: string, text: string, kind: "agent" | "note", attachmentName?: string, attachmentType?: "image" | "document") => void;
  updateConversation: (conversationId: string, patch: { status?: "open" | "pending" | "closed"; assignedTo?: string; unreadCount?: number }) => void;
  // Automations (legacy summary toggles)
  toggleAutomation: (id: string, enabled: boolean) => void;
  updateAutomation: (id: string, patch: Partial<{ name: string; delayLabel: string; templateName: string; requiresOptIn: boolean; description: string }>) => void;
  testAutomation: (id: string) => string;
  // Visual Workflows
  saveWorkflow: (wf: EcWorkflow) => EcWorkflow;
  duplicateWorkflow: (id: string) => EcWorkflow | null;
  deleteWorkflow: (id: string) => void;
  setWorkflowStatus: (id: string, status: WorkflowStatus) => void;
  runWorkflowDemo: (
    id: string,
    payload: Record<string, unknown>,
    options?: { simulateFailureNodeId?: string; idempotencyKey?: string },
  ) => EcWorkflowRun | null;
  // Marketplace Integrations (demo-local preview only — never stores secrets!)
  saveIntegrationDemo: (providerId: string, publicMetadata: Record<string, string>) => void;
  disconnectIntegrationDemo: (providerId: string) => void;
  testIntegrationDemo: (providerId: string) => { ok: boolean; message: string };
  // Templates
  saveTemplate: (tpl: Omit<EcTemplate, "id" | "updatedAt"> & { id?: string }) => void;
  deleteTemplate: (id: string) => void;
  // Campaigns
  createCampaign: (input: Omit<EcCampaign, "id" | "createdAt" | "sentCount" | "deliveredCount" | "readCount" | "repliedCount" | "failedCount" | "attributedRevenueInr">) => EcCampaign;
  // Team
  inviteMember: (name: string, email: string, role: EcTeamMember["role"]) => void;
  updateMemberRole: (id: string, role: EcTeamMember["role"]) => void;
  // Settings & Integrations (simulated in demo)
  updateSettings: (patch: Partial<EcBusinessSettings>) => void;
  runSimulatedWooSync: (entity: "customers" | "products" | "orders" | "inventory") => void;
  testSimulatedWooConnection: () => { ok: boolean; message: string };
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({
  children,
  forceDemo = false,
}: {
  children: ReactNode;
  forceDemo?: boolean;
}) {
  const [isDemo, setIsDemo] = useState(forceDemo);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<DemoState>(() => createElColoniaDemoSeed());

  useEffect(() => {
    const active = forceDemo || isDemoClientActive();
    setIsDemo(active);
    if (active) {
      try {
        const raw = localStorage.getItem(DEMO_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as DemoState;
          if (parsed && parsed.version === 3 && Array.isArray(parsed.workflows)) {
            setState(parsed);
          }
        }
      } catch {
        // Ignore corrupt/blocked storage and fall back to fresh seed
      }
    }
    setReady(true);
  }, [forceDemo]);

  const commit = useCallback((updater: (prev: DemoState) => DemoState) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage quota / private mode
      }
      return next;
    });
  }, []);

  const pushAudit = useCallback(
    (action: string, resource: string, severity: "info" | "warning" = "info") => {
      commit((prev) => ({
        ...prev,
        auditLogs: [
          {
            id: makeId("aud"),
            actor: "Demo Presenter",
            action,
            resource,
            severity,
            timestamp: new Date().toISOString(),
          },
          ...prev.auditLogs.slice(0, 49),
        ],
      }));
    },
    [commit],
  );

  const resetDemo = useCallback(() => {
    const fresh = createElColoniaDemoSeed();
    setState(fresh);
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    toast.success("Demo environment reset to default El Colonia sample data.");
  }, []);

  const exitDemo = useCallback(async () => {
    await fetch("/api/demo/exit", { method: "POST" }).catch(() => {});
    window.location.href = "/login";
  }, []);

  const addCustomer = useCallback(
    (
      input: Omit<
        EcCustomer,
        | "id"
        | "createdAt"
        | "notes"
        | "totalSpent"
        | "orderCount"
        | "lifetimeValue"
        | "lastPurchaseAt"
        | "consentUpdatedAt"
      >,
    ) => {
      const now = new Date().toISOString();
      const created: EcCustomer = {
        ...input,
        id: makeId("cust"),
        totalSpent: 0,
        orderCount: 0,
        lifetimeValue: 0,
        lastPurchaseAt: null,
        consentUpdatedAt: now,
        notes: [],
        createdAt: now,
      };
      commit((prev) => ({
        ...prev,
        customers: [created, ...prev.customers],
      }));
      pushAudit("CUSTOMER_CREATED_DEMO", created.name);
      return created;
    },
    [commit, pushAudit],
  );

  const updateCustomer = useCallback(
    (id: string, patch: Partial<EcCustomer>) => {
      commit((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === id ? { ...c, ...patch } : c,
        ),
      }));
    },
    [commit],
  );

  const addCustomerNote = useCallback(
    (customerId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      commit((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? {
                ...c,
                notes: [
                  {
                    id: makeId("note"),
                    author: "Demo Presenter",
                    text: trimmed,
                    createdAt: new Date().toISOString(),
                  },
                  ...c.notes,
                ],
              }
            : c,
        ),
      }));
    },
    [commit],
  );

  const setCustomerConsent = useCallback(
    (customerId: string, status: EcConsentStatus) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? { ...c, consentStatus: status, consentUpdatedAt: now }
            : c,
        ),
        abandonedCarts: prev.abandonedCarts.map((cart) =>
          cart.customerId === customerId
            ? {
                ...cart,
                consentStatus: status,
                recoveryStatus:
                  status === "opted_out" && cart.recoveryStatus !== "recovered"
                    ? "opted_out"
                    : cart.recoveryStatus,
              }
            : cart,
        ),
      }));
      pushAudit(
        "CONSENT_UPDATED_DEMO",
        `${customerId} -> ${status}`,
        status === "opted_out" ? "warning" : "info",
      );
    },
    [commit, pushAudit],
  );

  const importCustomers = useCallback(
    (
      rows: Array<{
        name: string;
        phone: string;
        email?: string;
        city?: string;
        tags?: string[];
        consentStatus?: EcConsentStatus;
      }>,
    ) => {
      let imported = 0;
      let skippedDuplicates = 0;
      const now = new Date().toISOString();
      const normalize = (p: string) => p.replace(/\D/g, "").slice(-10);

      commit((prev) => {
        const seen = new Set(prev.customers.map((c) => normalize(c.phone)));
        const additions: EcCustomer[] = [];
        for (const r of rows) {
          const key = normalize(r.phone);
          if (!key || seen.has(key)) {
            skippedDuplicates++;
            continue;
          }
          seen.add(key);
          imported++;
          additions.push({
            id: makeId("cust"),
            name: r.name.trim() || "Imported Customer",
            phone: r.phone.trim(),
            email: r.email?.trim() || "",
            city: r.city?.trim() || "Delhi",
            state: "India",
            totalSpent: 0,
            orderCount: 0,
            lifetimeValue: 0,
            lastPurchaseAt: null,
            tags: r.tags && r.tags.length ? r.tags : ["CSV Import"],
            consentStatus: r.consentStatus ?? "pending",
            consentUpdatedAt: now,
            source: "CSV Import",
            notes: [],
            createdAt: now,
          });
        }
        return {
          ...prev,
          customers: [...additions, ...prev.customers],
        };
      });
      pushAudit("CSV_IMPORT_DEMO", `${imported} imported, ${skippedDuplicates} duplicates skipped`);
      return { imported, skippedDuplicates };
    },
    [commit, pushAudit],
  );

  const addProduct = useCallback(
    (input: Omit<EcProduct, "id" | "updatedAt">) => {
      const created: EcProduct = {
        ...input,
        id: makeId("prod"),
        updatedAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        products: [created, ...prev.products],
      }));
      pushAudit("PRODUCT_CREATED_DEMO", created.sku);
      return created;
    },
    [commit, pushAudit],
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<EcProduct>) => {
      commit((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          if (p.id !== id) return p;
          const nextQty = patch.stockQty ?? p.stockQty;
          const nextStatus: EcProduct["stockStatus"] =
            patch.stockStatus ??
            (nextQty <= 0
              ? "out_of_stock"
              : nextQty <= 6
                ? "low_stock"
                : "in_stock");
          return {
            ...p,
            ...patch,
            stockQty: nextQty,
            stockStatus: nextStatus,
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    [commit],
  );

  const createOrder = useCallback(
    (input: {
      customerId: string;
      items: EcOrder["items"];
      couponCode?: string | null;
      paymentMethod: EcOrder["paymentMethod"];
      shippingAddress: string;
    }) => {
      const now = new Date().toISOString();
      const customer = state.customers.find((c) => c.id === input.customerId);
      const subtotal = input.items.reduce(
        (sum, i) => sum + i.quantity * i.unitPriceInr,
        0,
      );
      let discount = 0;
      const code = input.couponCode?.trim().toUpperCase() || null;
      if (code === "BUMPER10" && subtotal >= 1299) {
        discount = Math.min(150, Math.round(subtotal * 0.1));
      } else if (code === "SUPER15" && subtotal >= 2149) {
        discount = Math.min(300, Math.round(subtotal * 0.15));
      }
      const total = Math.max(0, subtotal - discount);
      const orderNumber = `EC-2026-${1050 + state.orders.length}`;
      const order: EcOrder = {
        id: makeId("ord"),
        orderNumber,
        wooOrderId: null,
        customerId: input.customerId,
        customerName: customer?.name ?? "Guest Customer (Demo)",
        customerPhone: customer?.phone ?? "",
        customerEmail: customer?.email ?? "",
        items: input.items,
        subtotalInr: subtotal,
        discountInr: discount,
        couponCode: discount > 0 ? code : null,
        shippingInr: 0,
        totalInr: total,
        paymentStatus: input.paymentMethod === "COD" ? "cod_pending" : "paid",
        paymentMethod: input.paymentMethod,
        status: input.paymentMethod === "COD" ? "pending_payment" : "confirmed",
        courierName: null,
        trackingNumber: null,
        trackingUrl: null,
        shippingAddress: input.shippingAddress,
        orderDate: now,
        statusHistory: [
          {
            status:
              input.paymentMethod === "COD" ? "pending_payment" : "confirmed",
            note: "Order created in Demo Mode",
            actor: "Demo Presenter",
            timestamp: now,
          },
        ],
      };

      commit((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        customers: prev.customers.map((c) =>
          c.id === input.customerId
            ? {
                ...c,
                orderCount: c.orderCount + 1,
                totalSpent: c.totalSpent + total,
                lifetimeValue: c.lifetimeValue + total,
                lastPurchaseAt: now,
              }
            : c,
        ),
      }));
      pushAudit("ORDER_CREATED_DEMO", orderNumber);
      return order;
    },
    [commit, pushAudit, state.customers, state.orders.length],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: EcOrderStatus, note: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                paymentStatus:
                  status === "refunded"
                    ? "refunded"
                    : status === "confirmed" || status === "delivered"
                      ? "paid"
                      : o.paymentStatus,
                statusHistory: [
                  ...o.statusHistory,
                  {
                    status,
                    note: note.trim() || `Status changed to ${status}`,
                    actor: "Demo Presenter",
                    timestamp: now,
                  },
                ],
              }
            : o,
        ),
      }));
      pushAudit("ORDER_STATUS_UPDATED_DEMO", `${orderId} -> ${status}`);
    },
    [commit, pushAudit],
  );

  const bulkUpdateOrderStatus = useCallback(
    (orderIds: string[], status: EcOrderStatus) => {
      const idSet = new Set(orderIds);
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          idSet.has(o.id)
            ? {
                ...o,
                status,
                paymentStatus:
                  status === "refunded"
                    ? "refunded"
                    : status === "delivered" || status === "confirmed"
                      ? "paid"
                      : o.paymentStatus,
                statusHistory: [
                  ...o.statusHistory,
                  {
                    status,
                    note: "Bulk status update",
                    actor: "Demo User",
                    timestamp: now,
                  },
                ],
              }
            : o,
        ),
      }));
      pushAudit("ORDERS_BULK_UPDATED", `${orderIds.length} -> ${status}`);
    },
    [commit, pushAudit],
  );

  const deleteCustomers = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      commit((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => !idSet.has(c.id)),
      }));
      pushAudit("CUSTOMERS_DELETED_DEMO", `${ids.length} customer(s)`, "warning");
    },
    [commit, pushAudit],
  );

  const bulkTagCustomers = useCallback(
    (ids: string[], tag: string) => {
      const clean = tag.trim();
      if (!clean) return;
      const idSet = new Set(ids);
      commit((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          idSet.has(c.id) && !c.tags.includes(clean)
            ? { ...c, tags: [...c.tags, clean] }
            : c,
        ),
      }));
      pushAudit("CUSTOMERS_TAGGED_DEMO", `${ids.length} -> ${clean}`);
    },
    [commit, pushAudit],
  );

  const updateOrderTracking = useCallback(
    (
      orderId: string,
      courierName: string,
      trackingNumber: string,
      trackingUrl?: string,
    ) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                courierName,
                trackingNumber,
                trackingUrl: trackingUrl?.trim() || null,
                status:
                  o.status === "confirmed" || o.status === "processing"
                    ? "shipped"
                    : o.status,
                statusHistory: [
                  ...o.statusHistory,
                  {
                    status:
                      o.status === "confirmed" || o.status === "processing"
                        ? "shipped"
                        : o.status,
                    note: `Tracking added: ${courierName} (${trackingNumber})`,
                    actor: "Demo Presenter",
                    timestamp: now,
                  },
                ],
              }
            : o,
        ),
      }));
      pushAudit("TRACKING_UPDATED_DEMO", `${orderId} / ${trackingNumber}`);
    },
    [commit, pushAudit],
  );

  const sendCartReminder = useCallback(
    (cartId: string): { ok: boolean; reason?: string } => {
      const cart = state.abandonedCarts.find((c) => c.id === cartId);
      if (!cart) return { ok: false, reason: "Cart not found." };
      if (cart.consentStatus === "opted_out") {
        return {
          ok: false,
          reason:
            "Customer has opted out of marketing messages. Outbound reminder blocked.",
        };
      }
      if (cart.recoveryStatus === "recovered") {
        return { ok: false, reason: "Cart is already recovered." };
      }
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        abandonedCarts: prev.abandonedCarts.map((c: EcAbandonedCart) =>
          c.id === cartId
            ? {
                ...c,
                recoveryStatus: "reminded",
                reminderCount: c.reminderCount + 1,
                lastReminderAt: now,
              }
            : c,
        ),
      }));
      pushAudit("CART_REMINDER_SIMULATED", cart.cartToken);
      return { ok: true };
    },
    [commit, pushAudit, state.abandonedCarts],
  );

  const markCartRecovered = useCallback(
    (cartId: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        abandonedCarts: prev.abandonedCarts.map((c) =>
          c.id === cartId
            ? {
                ...c,
                recoveryStatus: "recovered",
                recoveredAt: now,
                recoveredOrderNumber:
                  c.recoveredOrderNumber ?? `EC-REC-${Math.floor(100 + Math.random() * 899)}`,
              }
            : c,
        ),
      }));
      pushAudit("CART_RECOVERED_DEMO", cartId);
    },
    [commit, pushAudit],
  );

  const sendSimulatedMessage = useCallback(
    (
      conversationId: string,
      text: string,
      kind: "agent" | "note",
      attachmentName?: string,
      attachmentType?: "image" | "document",
    ) => {
      const trimmed = text.trim();
      if (!trimmed && !attachmentName) return;
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        conversations: prev.conversations.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                lastMessageText:
                  kind === "note"
                    ? conv.lastMessageText
                    : trimmed || `[Attachment: ${attachmentName}]`,
                lastMessageAt: now,
                unreadCount: 0,
                messages: [
                  ...conv.messages,
                  {
                    id: makeId("msg"),
                    sender: kind,
                    senderName: "Demo Presenter",
                    text: trimmed || `Shared ${attachmentName}`,
                    attachmentName,
                    attachmentType,
                    timestamp: now,
                    status: "simulated",
                  },
                ],
              }
            : conv,
        ),
      }));
    },
    [commit],
  );

  const updateConversation = useCallback(
    (
      conversationId: string,
      patch: {
        status?: "open" | "pending" | "closed";
        assignedTo?: string;
        unreadCount?: number;
      },
    ) => {
      commit((prev) => ({
        ...prev,
        conversations: prev.conversations.map((conv) =>
          conv.id === conversationId ? { ...conv, ...patch } : conv,
        ),
      }));
    },
    [commit],
  );

  const toggleAutomation = useCallback(
    (id: string, enabled: boolean) => {
      commit((prev) => ({
        ...prev,
        automations: prev.automations.map((a) =>
          a.id === id ? { ...a, enabled } : a,
        ),
      }));
      pushAudit("AUTOMATION_TOGGLED_DEMO", `${id} -> ${enabled ? "on" : "off"}`);
    },
    [commit, pushAudit],
  );

  const updateAutomation = useCallback(
    (
      id: string,
      patch: Partial<{
        name: string;
        delayLabel: string;
        templateName: string;
        requiresOptIn: boolean;
        description: string;
      }>,
    ) => {
      commit((prev) => ({
        ...prev,
        automations: prev.automations.map((a) =>
          a.id === id ? { ...a, ...patch } : a,
        ),
      }));
    },
    [commit],
  );

  const testAutomation = useCallback(
    (id: string) => {
      const workflow = state.automations.find((a) => a.id === id);
      const now = new Date().toISOString();
      const result = workflow
        ? `Dry-run passed at ${new Date(now).toLocaleTimeString("en-IN")}: Trigger "${workflow.trigger}" matched sample payload -> template "${workflow.templateName}" validated (0 live messages sent).`
        : "Workflow not found.";
      commit((prev) => ({
        ...prev,
        automations: prev.automations.map((a) =>
          a.id === id
            ? {
                ...a,
                lastTestResult: result,
                lastRunAt: now,
              }
            : a,
        ),
      }));
      pushAudit("AUTOMATION_TESTED_DEMO", workflow?.name ?? id);
      return result;
    },
    [commit, pushAudit, state.automations],
  );

  const saveWorkflow = useCallback(
    (wf: EcWorkflow): EcWorkflow => {
      const now = new Date().toISOString();
      const updated: EcWorkflow = { ...wf, updatedAt: now };
      commit((prev) => {
        const exists = prev.workflows.some((x) => x.id === wf.id);
        return {
          ...prev,
          workflows: exists
            ? prev.workflows.map((x) => (x.id === wf.id ? updated : x))
            : [updated, ...prev.workflows],
        };
      });
      pushAudit("WORKFLOW_SAVED_DEMO", updated.name);
      return updated;
    },
    [commit, pushAudit],
  );

  const duplicateWorkflow = useCallback(
    (id: string): EcWorkflow | null => {
      const src = state.workflows.find((w) => w.id === id);
      if (!src) return null;
      const now = new Date().toISOString();
      const copy: EcWorkflow = {
        ...structuredClone(src),
        id: makeId("wf"),
        name: `${src.name} (Copy)`,
        status: "draft",
        executionCount: 0,
        successCount: 0,
        failedCount: 0,
        lastRunAt: null,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({
        ...prev,
        workflows: [copy, ...prev.workflows],
      }));
      pushAudit("WORKFLOW_DUPLICATED_DEMO", copy.name);
      return copy;
    },
    [commit, pushAudit, state.workflows],
  );

  const deleteWorkflow = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        workflows: prev.workflows.filter((w) => w.id !== id),
        workflowRuns: prev.workflowRuns.filter((r) => r.workflowId !== id),
      }));
      pushAudit("WORKFLOW_DELETED_DEMO", id, "warning");
    },
    [commit, pushAudit],
  );

  const setWorkflowStatus = useCallback(
    (id: string, status: WorkflowStatus) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) =>
          w.id === id ? { ...w, status, updatedAt: now } : w,
        ),
      }));
      pushAudit("WORKFLOW_STATUS_DEMO", `${id} -> ${status}`);
    },
    [commit, pushAudit],
  );

  const runWorkflowDemo = useCallback(
    (
      id: string,
      payload: Record<string, unknown>,
      options?: { simulateFailureNodeId?: string; idempotencyKey?: string },
    ): EcWorkflowRun | null => {
      const wf = state.workflows.find((w) => w.id === id);
      if (!wf) return null;
      const idemKey = options?.idempotencyKey;
      if (idemKey && state.workflowRuns.some((r) => r.idempotencyKey === idemKey)) {
        toast.info("Duplicate event ignored (idempotency key already processed).");
        return null;
      }
      const run = executeWorkflowGraph({
        workflow: wf,
        payload,
        mode: "demo",
        triggeredBy: "Demo Simulator",
        idempotencyKey: idemKey,
        simulateFailureNodeId: options?.simulateFailureNodeId,
      });
      commit((prev) => ({
        ...prev,
        workflowRuns: [run, ...prev.workflowRuns.slice(0, 79)],
        workflows: prev.workflows.map((w) =>
          w.id === id
            ? {
                ...w,
                executionCount: w.executionCount + 1,
                successCount: w.successCount + (run.status === "failed" ? 0 : 1),
                failedCount: w.failedCount + (run.status === "failed" ? 1 : 0),
                lastRunAt: run.finishedAt,
              }
            : w,
        ),
      }));
      pushAudit(
        run.status === "failed" ? "WORKFLOW_RUN_FAILED_DEMO" : "WORKFLOW_RUN_SIMULATED",
        `${wf.name} (${run.status})`,
        run.status === "failed" ? "warning" : "info",
      );
      return run;
    },
    [commit, pushAudit, state.workflows, state.workflowRuns],
  );

  const saveIntegrationDemo = useCallback(
    (providerId: string, publicMetadata: Record<string, string>) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const existing = prev.integrationStates[providerId];
        const nextEntry: EcIntegrationState = {
          providerId,
          status: "demo_configured",
          publicMetadata,
          lastTestedAt: existing?.lastTestedAt ?? null,
          lastSyncedAt: existing?.lastSyncedAt ?? null,
          lastError: null,
          eventLogs: [
            {
              id: makeId("ilog"),
              timestamp: now,
              level: "info",
              message: "Saved preview config locally in Demo Mode. No secret API keys were stored or sent externally.",
            },
            ...(existing?.eventLogs ?? []).slice(0, 9),
          ],
        };
        return {
          ...prev,
          integrationStates: {
            ...prev.integrationStates,
            [providerId]: nextEntry,
          },
        };
      });
      pushAudit("INTEGRATION_PREVIEW_SAVED", providerId);
    },
    [commit, pushAudit],
  );

  const disconnectIntegrationDemo = useCallback(
    (providerId: string) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const existing = prev.integrationStates[providerId];
        return {
          ...prev,
          integrationStates: {
            ...prev.integrationStates,
            [providerId]: {
              providerId,
              status: "disconnected",
              publicMetadata: {},
              lastTestedAt: null,
              lastSyncedAt: null,
              lastError: null,
              eventLogs: [
                {
                  id: makeId("ilog"),
                  timestamp: now,
                  level: "warning",
                  message: "Disconnected in Demo Mode.",
                },
                ...(existing?.eventLogs ?? []).slice(0, 9),
              ],
            },
          },
        };
      });
      pushAudit("INTEGRATION_DISCONNECTED_DEMO", providerId, "warning");
    },
    [commit, pushAudit],
  );

  const testIntegrationDemo = useCallback(
    (providerId: string) => {
      const now = new Date().toISOString();
      const spec = getIntegrationCatalogItem(providerId);
      const message =
        spec?.supportTier === "planned"
          ? `${spec.name} is planned — no live connector exists yet (Demo Mode cannot verify external APIs).`
          : `Demo Mode: live connection test for ${spec?.name ?? providerId} is disabled because no real server credentials are configured.`;
      commit((prev) => {
        const existing = prev.integrationStates[providerId];
        return {
          ...prev,
          integrationStates: {
            ...prev.integrationStates,
            [providerId]: {
              providerId,
              status: existing?.status === "demo_configured" ? "demo_configured" : "disconnected",
              publicMetadata: existing?.publicMetadata ?? {},
              lastTestedAt: now,
              lastSyncedAt: existing?.lastSyncedAt ?? null,
              lastError: message,
              eventLogs: [
                {
                  id: makeId("ilog"),
                  timestamp: now,
                  level: "warning",
                  message,
                },
                ...(existing?.eventLogs ?? []).slice(0, 9),
              ],
            },
          },
        };
      });
      return { ok: false, message };
    },
    [commit],
  );

  const saveTemplate = useCallback(
    (tpl: Omit<EcTemplate, "id" | "updatedAt"> & { id?: string }) => {
      const now = new Date().toISOString();
      commit((prev) => {
        if (tpl.id) {
          return {
            ...prev,
            templates: prev.templates.map((t) =>
              t.id === tpl.id ? { ...t, ...tpl, id: t.id, updatedAt: now } : t,
            ),
          };
        }
        return {
          ...prev,
          templates: [
            { ...tpl, id: makeId("tpl"), updatedAt: now },
            ...prev.templates,
          ],
        };
      });
      pushAudit("TEMPLATE_SAVED_DEMO", tpl.name);
    },
    [commit, pushAudit],
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        templates: prev.templates.filter((t) => t.id !== id),
      }));
    },
    [commit],
  );

  const createCampaign = useCallback(
    (
      input: Omit<
        EcCampaign,
        | "id"
        | "createdAt"
        | "sentCount"
        | "deliveredCount"
        | "readCount"
        | "repliedCount"
        | "failedCount"
        | "attributedRevenueInr"
      >,
    ) => {
      const created: EcCampaign = {
        ...input,
        id: makeId("cmp"),
        sentCount: 0,
        deliveredCount: 0,
        readCount: 0,
        repliedCount: 0,
        failedCount: 0,
        attributedRevenueInr: 0,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        campaigns: [created, ...prev.campaigns],
      }));
      pushAudit("CAMPAIGN_CREATED_DEMO", created.name);
      return created;
    },
    [commit, pushAudit],
  );

  const inviteMember = useCallback(
    (name: string, email: string, role: EcTeamMember["role"]) => {
      commit((prev) => ({
        ...prev,
        teamMembers: [
          ...prev.teamMembers,
          {
            id: makeId("tm"),
            name,
            email,
            role,
            status: "invited",
            assignedConversations: 0,
            lastActiveAt: new Date().toISOString(),
          },
        ],
      }));
      pushAudit("TEAM_INVITE_SIMULATED", `${email} (${role})`);
    },
    [commit, pushAudit],
  );

  const updateMemberRole = useCallback(
    (id: string, role: EcTeamMember["role"]) => {
      commit((prev) => ({
        ...prev,
        teamMembers: prev.teamMembers.map((m) =>
          m.id === id ? { ...m, role } : m,
        ),
      }));
    },
    [commit],
  );

  const updateSettings = useCallback(
    (patch: Partial<EcBusinessSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      pushAudit("SETTINGS_UPDATED_DEMO", Object.keys(patch).join(", "));
    },
    [commit, pushAudit],
  );

  const runSimulatedWooSync = useCallback(
    (entity: "customers" | "products" | "orders" | "inventory") => {
      const count =
        entity === "customers"
          ? state.customers.length
          : entity === "products"
            ? state.products.length
            : entity === "orders"
              ? state.orders.length
              : state.products.filter((p) => p.stockStatus !== "in_stock").length;
      commit((prev) => ({
        ...prev,
        syncLogs: [
          {
            id: makeId("sync"),
            entity,
            direction: "inbound",
            status: "simulated",
            recordsProcessed: count,
            message: `Simulated ${entity} sync completed in Demo Mode (no live WooCommerce request made).`,
            timestamp: new Date().toISOString(),
          },
          ...prev.syncLogs.slice(0, 29),
        ],
      }));
      pushAudit("WOOCOMMERCE_SYNC_SIMULATED", entity);
    },
    [commit, pushAudit, state.customers.length, state.orders.length, state.products],
  );

  const testSimulatedWooConnection = useCallback(() => {
    const result = {
      ok: false,
      message:
        "Demo Mode: no live WooCommerce store URL or API keys are connected yet. Configure them after the redesigned WordPress + WooCommerce site is ready.",
    };
    commit((prev) => ({
      ...prev,
      syncLogs: [
        {
          id: makeId("sync"),
          entity: "products",
          direction: "test",
          status: "warning",
          recordsProcessed: 0,
          message: result.message,
          timestamp: new Date().toISOString(),
        },
        ...prev.syncLogs.slice(0, 29),
      ],
    }));
    return result;
  }, [commit]);

  const value = useMemo<DemoContextValue>(
    () => ({
      isDemo,
      ready,
      state,
      resetDemo,
      exitDemo,
      addCustomer,
      updateCustomer,
      addCustomerNote,
      setCustomerConsent,
      importCustomers,
      addProduct,
      updateProduct,
      createOrder,
      updateOrderStatus,
      bulkUpdateOrderStatus,
      updateOrderTracking,
      deleteCustomers,
      bulkTagCustomers,
      sendCartReminder,
      markCartRecovered,
      sendSimulatedMessage,
      updateConversation,
      toggleAutomation,
      updateAutomation,
      testAutomation,
      saveWorkflow,
      duplicateWorkflow,
      deleteWorkflow,
      setWorkflowStatus,
      runWorkflowDemo,
      saveIntegrationDemo,
      disconnectIntegrationDemo,
      testIntegrationDemo,
      saveTemplate,
      deleteTemplate,
      createCampaign,
      inviteMember,
      updateMemberRole,
      updateSettings,
      runSimulatedWooSync,
      testSimulatedWooConnection,
    }),
    [
      isDemo,
      ready,
      state,
      resetDemo,
      exitDemo,
      addCustomer,
      updateCustomer,
      addCustomerNote,
      setCustomerConsent,
      importCustomers,
      addProduct,
      updateProduct,
      createOrder,
      updateOrderStatus,
      bulkUpdateOrderStatus,
      updateOrderTracking,
      deleteCustomers,
      bulkTagCustomers,
      sendCartReminder,
      markCartRecovered,
      sendSimulatedMessage,
      updateConversation,
      toggleAutomation,
      updateAutomation,
      testAutomation,
      saveWorkflow,
      duplicateWorkflow,
      deleteWorkflow,
      setWorkflowStatus,
      runWorkflowDemo,
      saveIntegrationDemo,
      disconnectIntegrationDemo,
      testIntegrationDemo,
      saveTemplate,
      deleteTemplate,
      createCampaign,
      inviteMember,
      updateMemberRole,
      updateSettings,
      runSimulatedWooSync,
      testSimulatedWooConnection,
    ],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error("useDemo must be used inside <DemoProvider>");
  }
  return ctx;
}
