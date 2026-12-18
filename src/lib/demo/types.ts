export type EcOrderStatus =
  | "pending_payment"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type EcPaymentStatus =
  | "pending"
  | "paid"
  | "cod_pending"
  | "failed"
  | "refunded";

export type EcConsentStatus = "opted_in" | "pending" | "opted_out";

export type EcProductCategory =
  | "Earrings"
  | "Rings"
  | "Necklace Sets"
  | "Bangle & Bracelet"
  | "Attar"
  | "Mangalsutra"
  | "Jewellery Sets";

export interface EcProduct {
  id: string;
  sku: string;
  wooProductId: string | null;
  name: string;
  category: EcProductCategory;
  collection: string;
  priceInr: number;
  regularPriceInr: number;
  stockQty: number;
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  description: string;
  attributes: Record<string, string>;
  verifiedFromWebsite: boolean;
  updatedAt: string;
}

export interface EcCustomerNote {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface EcCustomer {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  totalSpent: number;
  orderCount: number;
  lifetimeValue: number;
  lastPurchaseAt: string | null;
  tags: string[];
  consentStatus: EcConsentStatus;
  consentUpdatedAt: string;
  source: "WooCommerce" | "WhatsApp" | "Instagram" | "Manual" | "CSV Import";
  notes: EcCustomerNote[];
  createdAt: string;
}

export interface EcOrderItem {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPriceInr: number;
}

export interface EcOrderHistoryEntry {
  status: EcOrderStatus;
  note: string;
  actor: string;
  timestamp: string;
}

export interface EcOrder {
  id: string;
  orderNumber: string;
  wooOrderId: string | null;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  items: EcOrderItem[];
  subtotalInr: number;
  discountInr: number;
  couponCode: string | null;
  shippingInr: number;
  totalInr: number;
  paymentStatus: EcPaymentStatus;
  paymentMethod: "UPI" | "Card" | "COD" | "NetBanking";
  status: EcOrderStatus;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  shippingAddress: string;
  orderDate: string;
  statusHistory: EcOrderHistoryEntry[];
}

export interface EcAbandonedCart {
  id: string;
  cartToken: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  items: EcOrderItem[];
  cartTotalInr: number;
  couponCode: string | null;
  recoveryStatus: "abandoned" | "reminded" | "recovered" | "expired" | "opted_out";
  reminderCount: number;
  lastReminderAt: string | null;
  abandonedAt: string;
  recoveredOrderNumber: string | null;
  recoveredAt?: string | null;
  consentStatus: EcConsentStatus;
}

export interface EcMessage {
  id: string;
  sender: "customer" | "agent" | "bot" | "note";
  senderName: string;
  text: string;
  attachmentName?: string;
  attachmentType?: "image" | "document";
  timestamp: string;
  status: "sent" | "delivered" | "read" | "failed" | "simulated";
}

export interface EcConversation {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  assignedTo: string;
  status: "open" | "pending" | "closed";
  unreadCount: number;
  lastMessageText: string;
  lastMessageAt: string;
  channelLabel: string;
  messages: EcMessage[];
}

export type EcAutomationGroup =
  | "acquisition"
  | "orders"
  | "recovery"
  | "retention";

export interface EcAutomationWorkflow {
  id: string;
  name: string;
  group: EcAutomationGroup;
  description: string;
  trigger: string;
  delayLabel: string;
  templateName: string;
  enabled: boolean;
  requiresOptIn: boolean;
  executionCount: number;
  failedCount?: number;
  lastRunAt: string | null;
  lastTestResult?: string | null;
}

export interface EcTemplate {
  id: string;
  name: string;
  category: "Utility" | "Marketing" | "Authentication";
  language: string;
  status: "Approved" | "Pending" | "Draft" | "Rejected";
  headerText?: string;
  bodyText: string;
  footerText?: string;
  variables: string[];
  updatedAt: string;
}

export interface EcCampaign {
  id: string;
  name: string;
  audienceSegment: string;
  templateName: string;
  mediaLabel: string | null;
  status: "draft" | "scheduled" | "completed" | "paused";
  scheduledAt: string | null;
  totalRecipients: number;
  excludedOptOuts: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  repliedCount: number;
  failedCount: number;
  attributedRevenueInr: number;
  createdAt: string;
}

export interface EcSyncLog {
  id: string;
  entity: "customers" | "products" | "orders" | "inventory" | "payments";
  direction: "inbound" | "outbound" | "test";
  status: "success" | "warning" | "failed" | "simulated";
  recordsProcessed: number;
  message: string;
  timestamp: string;
}

export interface EcWebhookEvent {
  id: string;
  source: "woocommerce" | "whatsapp";
  topic: string;
  deliveryId: string;
  signatureVerified: boolean;
  duplicate: boolean;
  status: "processed" | "ignored_duplicate" | "failed" | "simulated";
  summary: string;
  receivedAt: string;
}

export interface EcAuditLog {
  id: string;
  actor: string;
  action: string;
  resource: string;
  severity: "info" | "warning";
  timestamp: string;
}

export interface EcTeamMember {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "agent" | "viewer";
  status: "active" | "invited";
  assignedConversations: number;
  lastActiveAt: string;
}

export interface EcBusinessSettings {
  businessName: string;
  legalName: string;
  website: string;
  email: string;
  phone: string;
  whatsappDisplayNumber: string;
  supportHours: string;
  address: string;
  currency: "INR";
  quietHoursStart: string;
  quietHoursEnd: string;
  optOutKeywords: string;
  abandonedCartDelay1Hours: number;
  abandonedCartDelay2Hours: number;
  abandonedCartDelay3Hours: number;
  dailyMarketingCapPerCustomer: number;
  notifyNewOrder: boolean;
  notifyLowStock: boolean;
  notifyFailedMessage: boolean;
  notifyAbandonedCartRecovered: boolean;
  woocommerceStoreUrl: string;
  woocommerceConnected: boolean;
  woocommerceAutoSyncOrders: boolean;
  woocommerceAutoSyncProducts: boolean;
  woocommerceAutoSyncCustomers: boolean;
  woocommerceAutoSyncInventory: boolean;
  whatsappConnected: boolean;
  aiProvider: "none" | "openai" | "anthropic" | "openai_compatible";
  aiModel: string;
  aiOrderVerificationRequired: boolean;
  aiHandoffEnabled: boolean;
}

export interface EcDailyMetric {
  date: string;
  revenueInr: number;
  orders: number;
  conversations: number;
  abandonedCarts: number;
  recoveredInr: number;
}

import type { EcWorkflow, EcWorkflowRun } from "@/lib/workflows/types";
import type { EcIntegrationState } from "./workflows-seed";

export interface DemoState {
  version: number;
  seededAt: string;
  customers: EcCustomer[];
  products: EcProduct[];
  orders: EcOrder[];
  abandonedCarts: EcAbandonedCart[];
  conversations: EcConversation[];
  automations: EcAutomationWorkflow[];
  workflows: EcWorkflow[];
  workflowRuns: EcWorkflowRun[];
  integrationStates: Record<string, EcIntegrationState>;
  templates: EcTemplate[];
  campaigns: EcCampaign[];
  syncLogs: EcSyncLog[];
  webhookEvents: EcWebhookEvent[];
  auditLogs: EcAuditLog[];
  teamMembers: EcTeamMember[];
  settings: EcBusinessSettings;
  dailyMetrics: EcDailyMetric[];
}
