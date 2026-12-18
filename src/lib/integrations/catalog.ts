export type IntegrationCategory =
  | "E-commerce"
  | "Messaging"
  | "Payments"
  | "Shipping & Logistics"
  | "Google Workspace"
  | "Marketing & Analytics"
  | "AI Services"
  | "Automation & Developer Tools";

export type IntegrationSupportTier = "live_supported" | "configurable" | "planned";

export interface IntegrationFieldSpec {
  key: string;
  label: string;
  type: "text" | "password" | "url";
  placeholder: string;
  required?: boolean;
}

export interface IntegrationCatalogItem {
  id: string;
  name: string;
  category: IntegrationCategory;
  description: string;
  authType: "API Key" | "OAuth 2.0" | "Webhook" | "Token / Secret";
  supportTier: IntegrationSupportTier;
  webhookPath?: string;
  setupSteps: string[];
  fields: IntegrationFieldSpec[];
  docsNote?: string;
}

export const INTEGRATION_CATEGORIES: IntegrationCategory[] = [
  "E-commerce",
  "Messaging",
  "Payments",
  "Shipping & Logistics",
  "Google Workspace",
  "Marketing & Analytics",
  "AI Services",
  "Automation & Developer Tools",
];

export const INTEGRATIONS_CATALOG: IntegrationCatalogItem[] = [
  // E-commerce
  {
    id: "elcolonia_commerce",
    name: "El Colonia Custom Commerce API",
    category: "E-commerce",
    description: "Direct sync endpoint for a custom storefront API.",
    authType: "API Key",
    supportTier: "planned",
    webhookPath: "/api/workflows/webhook/<WORKFLOW_ID>",
    setupSteps: [
      "Define storefront REST base URL and signing secret.",
      "Map customer, order, and inventory webhook events.",
      "Verify signature validation with a test payload.",
    ],
    fields: [
      { key: "baseUrl", label: "API Base URL", type: "url", placeholder: "https://api.elcolonia.in", required: true },
      { key: "apiKey", label: "API Key", type: "password", placeholder: "ec_live_••••••••" },
      { key: "webhookSecret", label: "Webhook Secret", type: "password", placeholder: "HMAC signing secret" },
    ],
  },
  {
    id: "woocommerce",
    name: "WooCommerce",
    category: "E-commerce",
    description: "REST API v3 sync for customers, products, orders, inventory, and webhooks.",
    authType: "API Key",
    supportTier: "live_supported",
    webhookPath: "/api/woocommerce/webhook?accountId=<ACCOUNT_ID>",
    setupSteps: [
      "Install WordPress + WooCommerce on elcolonia.in.",
      "Generate Read/Write REST API keys under WooCommerce → Settings → Advanced.",
      "Add webhook secret and point orders/customers webhooks to the URL below.",
    ],
    fields: [
      { key: "storeUrl", label: "Store URL (HTTPS)", type: "url", placeholder: "https://elcolonia.in", required: true },
      { key: "consumerKey", label: "Consumer Key", type: "password", placeholder: "ck_••••••••", required: true },
      { key: "consumerSecret", label: "Consumer Secret", type: "password", placeholder: "cs_••••••••", required: true },
      { key: "webhookSecret", label: "Webhook Secret", type: "password", placeholder: "HMAC secret", required: true },
    ],
  },
  {
    id: "shopify",
    name: "Shopify",
    category: "E-commerce",
    description: "Order, customer, checkout abandonment, and inventory sync adapter.",
    authType: "OAuth 2.0",
    supportTier: "planned",
    setupSteps: [
      "Create a custom app in Shopify Admin with read_orders and read_customers scopes.",
      "Paste shop domain and Admin API token.",
      "Enable webhook verification once Shopify adapter is deployed.",
    ],
    fields: [
      { key: "shopDomain", label: "Shop Domain", type: "text", placeholder: "elcolonia.myshopify.com", required: true },
      { key: "accessToken", label: "Admin API Token", type: "password", placeholder: "shpat_••••••••" },
      { key: "webhookSecret", label: "Webhook Secret", type: "password", placeholder: "Signing secret" },
    ],
  },

  // Messaging
  {
    id: "whatsapp_cloud",
    name: "WhatsApp Business Cloud API",
    category: "Messaging",
    description: "Official Meta Business Platform messaging, templates, and webhooks.",
    authType: "Token / Secret",
    supportTier: "live_supported",
    webhookPath: "/api/whatsapp/webhook",
    setupSteps: [
      "Register a WhatsApp Business Account in Meta Business Suite.",
      "Configure Phone Number ID, WABA ID, and permanent system user token.",
      "Point Meta webhook callback to /api/whatsapp/webhook.",
    ],
    fields: [
      { key: "phoneNumberId", label: "Phone Number ID", type: "text", placeholder: "1000000000000", required: true },
      { key: "wabaId", label: "WABA ID", type: "text", placeholder: "2000000000000" },
      { key: "accessToken", label: "System User Token", type: "password", placeholder: "EAAG••••••••", required: true },
    ],
  },
  {
    id: "telegram",
    name: "Telegram",
    category: "Messaging",
    description: "Bot API alerts for store staff and order notifications.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: [
      "Create a bot using @BotFather on Telegram.",
      "Copy the Bot Token and target chat ID.",
    ],
    fields: [
      { key: "botToken", label: "Bot Token", type: "password", placeholder: "123456:ABC-••••••••", required: true },
      { key: "chatId", label: "Default Chat ID", type: "text", placeholder: "-1001234567890" },
    ],
  },
  {
    id: "twilio",
    name: "Twilio",
    category: "Messaging",
    description: "Transactional SMS fallback for OTPs and delivery updates.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: [
      "Create a Twilio account and purchase an SMS-capable sender number.",
      "Enter Account SID, Auth Token, and sender number.",
    ],
    fields: [
      { key: "accountSid", label: "Account SID", type: "text", placeholder: "AC••••••••", required: true },
      { key: "authToken", label: "Auth Token", type: "password", placeholder: "••••••••", required: true },
      { key: "fromNumber", label: "Sender Number", type: "text", placeholder: "+15005550006" },
    ],
  },
  {
    id: "slack",
    name: "Slack",
    category: "Messaging",
    description: "Internal team alerts for VIP orders, failed payments, and escalations.",
    authType: "Webhook",
    supportTier: "configurable",
    setupSteps: [
      "Enable Incoming Webhooks in a Slack app for your workspace.",
      "Paste the channel webhook URL.",
    ],
    fields: [
      { key: "webhookUrl", label: "Incoming Webhook URL", type: "url", placeholder: "https://hooks.slack.com/services/...", required: true },
    ],
  },
  {
    id: "discord",
    name: "Discord",
    category: "Messaging",
    description: "Channel webhook notifications for operations monitoring.",
    authType: "Webhook",
    supportTier: "configurable",
    setupSteps: [
      "Open Discord Channel Settings → Integrations → Webhooks.",
      "Copy and save the webhook URL.",
    ],
    fields: [
      { key: "webhookUrl", label: "Webhook URL", type: "url", placeholder: "https://discord.com/api/webhooks/...", required: true },
    ],
  },

  // Payments
  {
    id: "razorpay",
    name: "Razorpay",
    category: "Payments",
    description: "Trigger order confirmations and failed payment recovery from Razorpay webhooks.",
    authType: "API Key",
    supportTier: "configurable",
    webhookPath: "/api/workflows/webhook/<WORKFLOW_ID>",
    setupSteps: [
      "Generate Key ID & Key Secret in Razorpay Dashboard.",
      "Configure webhook secret for payment.captured and payment.failed events.",
    ],
    fields: [
      { key: "keyId", label: "Key ID", type: "text", placeholder: "rzp_live_••••••••", required: true },
      { key: "keySecret", label: "Key Secret", type: "password", placeholder: "••••••••", required: true },
      { key: "webhookSecret", label: "Webhook Secret", type: "password", placeholder: "HMAC secret" },
    ],
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "Payments",
    description: "International card checkout events and payment failure recovery.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: [
      "Copy your restricted secret key and webhook signing secret from Stripe Developers.",
    ],
    fields: [
      { key: "secretKey", label: "Secret Key", type: "password", placeholder: "sk_live_••••••••", required: true },
      { key: "webhookSecret", label: "Webhook Secret", type: "password", placeholder: "whsec_••••••••" },
    ],
  },
  {
    id: "paypal",
    name: "PayPal",
    category: "Payments",
    description: "Cross-border payment notifications and refund tracking.",
    authType: "OAuth 2.0",
    supportTier: "planned",
    setupSteps: ["Create a PayPal REST app and enter Client ID & Secret."],
    fields: [
      { key: "clientId", label: "Client ID", type: "text", placeholder: "Client ID", required: true },
      { key: "clientSecret", label: "Client Secret", type: "password", placeholder: "••••••••", required: true },
    ],
  },
  {
    id: "cashfree",
    name: "Cashfree",
    category: "Payments",
    description: "Indian UPI/COD payment status hooks and settlement tracking.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: ["Obtain App ID and Secret Key from Cashfree Merchant Dashboard."],
    fields: [
      { key: "appId", label: "App ID", type: "text", placeholder: "App ID", required: true },
      { key: "secretKey", label: "Secret Key", type: "password", placeholder: "••••••••", required: true },
    ],
  },

  // Shipping & Logistics
  {
    id: "shiprocket",
    name: "Shiprocket",
    category: "Shipping & Logistics",
    description: "Automated pickup creation, AWB generation, and tracking webhooks.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: ["Create an API user in Shiprocket Settings → API.", "Store API credentials securely server-side."],
    fields: [
      { key: "email", label: "API User Email", type: "text", placeholder: "ops@elcolonia.in", required: true },
      { key: "password", label: "API Password", type: "password", placeholder: "••••••••", required: true },
    ],
  },
  {
    id: "delhivery",
    name: "Delhivery",
    category: "Shipping & Logistics",
    description: "AWB tracking sync and out-for-delivery WhatsApp alerts.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: ["Request your Delhivery One API token from your account manager."],
    fields: [
      { key: "apiToken", label: "API Token", type: "password", placeholder: "••••••••", required: true },
      { key: "warehouseName", label: "Pickup Warehouse", type: "text", placeholder: "New Delhi Hub" },
    ],
  },
  {
    id: "bluedart",
    name: "Blue Dart",
    category: "Shipping & Logistics",
    description: "Express courier waybill generation and status updates.",
    authType: "API Key",
    supportTier: "planned",
    setupSteps: ["Enter Blue Dart Customer Code and License Key provided by Blue Dart IT."],
    fields: [
      { key: "customerCode", label: "Customer Code", type: "text", placeholder: "Customer code", required: true },
      { key: "licenseKey", label: "License Key", type: "password", placeholder: "••••••••", required: true },
    ],
  },

  // Google Workspace
  {
    id: "google_sheets",
    name: "Google Sheets",
    category: "Google Workspace",
    description: "Append orders, restock rows, and daily reports to spreadsheets.",
    authType: "OAuth 2.0",
    supportTier: "configurable",
    setupSteps: [
      "Create a Google Cloud service account or OAuth client with Sheets API enabled.",
      "Share target spreadsheet with the service account email.",
    ],
    fields: [
      { key: "spreadsheetId", label: "Spreadsheet ID", type: "text", placeholder: "1BxiMVs0XRA5nFMd...", required: true },
      { key: "serviceEmail", label: "Service Account Email", type: "text", placeholder: "crm@project.iam.gserviceaccount.com" },
      { key: "privateKey", label: "Private Key / Token", type: "password", placeholder: "Stored encrypted server-side" },
    ],
  },
  {
    id: "gmail",
    name: "Gmail",
    category: "Google Workspace",
    description: "Send order updates and owner notifications via Google Workspace email.",
    authType: "OAuth 2.0",
    supportTier: "configurable",
    setupSteps: ["Configure Google OAuth client with gmail.send scope or app password."],
    fields: [
      { key: "senderEmail", label: "Sender Email", type: "text", placeholder: "support@elcolonia.in", required: true },
      { key: "oauthClientId", label: "OAuth Client ID", type: "text", placeholder: "••••.apps.googleusercontent.com" },
      { key: "oauthSecret", label: "OAuth Client Secret", type: "password", placeholder: "••••••••" },
    ],
  },
  {
    id: "google_drive",
    name: "Google Drive",
    category: "Google Workspace",
    description: "Store invoices, product catalogs, and backup exports.",
    authType: "OAuth 2.0",
    supportTier: "planned",
    setupSteps: ["Enable Google Drive API and select destination folder ID."],
    fields: [
      { key: "folderId", label: "Folder ID", type: "text", placeholder: "Drive folder ID", required: true },
      { key: "oauthClientId", label: "OAuth Client ID", type: "text", placeholder: "••••.apps.googleusercontent.com" },
    ],
  },
  {
    id: "google_calendar",
    name: "Google Calendar",
    category: "Google Workspace",
    description: "Schedule bridal styling consultations and fulfilment reminders.",
    authType: "OAuth 2.0",
    supportTier: "planned",
    setupSteps: ["Enable Google Calendar API and connect workspace calendar ID."],
    fields: [
      { key: "calendarId", label: "Calendar ID", type: "text", placeholder: "primary", required: true },
    ],
  },

  // Marketing & Analytics
  {
    id: "google_analytics",
    name: "Google Analytics",
    category: "Marketing & Analytics",
    description: "Send server-side GA4 purchase and campaign conversion events.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: ["Copy Measurement ID and Measurement Protocol API Secret from GA4 Admin."],
    fields: [
      { key: "measurementId", label: "Measurement ID", type: "text", placeholder: "G-XXXXXXXXXX", required: true },
      { key: "apiSecret", label: "API Secret", type: "password", placeholder: "••••••••", required: true },
    ],
  },
  {
    id: "google_search_console",
    name: "Google Search Console",
    category: "Marketing & Analytics",
    description: "Monitor organic search clicks and indexing status for elcolonia.in.",
    authType: "OAuth 2.0",
    supportTier: "planned",
    setupSteps: ["Verify elcolonia.in domain property and grant read-only Search Console scope."],
    fields: [
      { key: "siteUrl", label: "Verified Property URL", type: "url", placeholder: "https://elcolonia.in/", required: true },
    ],
  },
  {
    id: "meta_capi",
    name: "Meta Conversions API",
    category: "Marketing & Analytics",
    description: "Report server-side purchase and cart events back to Meta Ads.",
    authType: "Token / Secret",
    supportTier: "configurable",
    setupSteps: ["Open Meta Events Manager → Settings → Generate Conversions API token."],
    fields: [
      { key: "pixelId", label: "Dataset / Pixel ID", type: "text", placeholder: "123456789012345", required: true },
      { key: "accessToken", label: "Access Token", type: "password", placeholder: "EAAG••••••••", required: true },
    ],
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    category: "Marketing & Analytics",
    description: "Sync opted-in customer email audiences and newsletter tags.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: ["Create an API key in Mailchimp Account → Extras → API keys."],
    fields: [
      { key: "apiKey", label: "API Key", type: "password", placeholder: "••••-us21", required: true },
      { key: "listId", label: "Audience ID", type: "text", placeholder: "a1b2c3d4e5" },
    ],
  },
  {
    id: "brevo",
    name: "Brevo",
    category: "Marketing & Analytics",
    description: "Transactional emails and marketing automation lists.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: ["Generate an API v3 key under Brevo SMTP & API settings."],
    fields: [
      { key: "apiKey", label: "API v3 Key", type: "password", placeholder: "xkeysib-••••••••", required: true },
    ],
  },

  // AI Services
  {
    id: "openai",
    name: "OpenAI",
    category: "AI Services",
    description: "Power grounded replies, draft suggestions, and FAQ lookup.",
    authType: "API Key",
    supportTier: "live_supported",
    setupSteps: ["Create a project API key at platform.openai.com and store it encrypted server-side."],
    fields: [
      { key: "apiKey", label: "API Key", type: "password", placeholder: "sk-••••••••", required: true },
      { key: "model", label: "Model", type: "text", placeholder: "gpt-4o-mini" },
    ],
  },
  {
    id: "google_gemini",
    name: "Google Gemini",
    category: "AI Services",
    description: "Fast multimodal customer care and product description assistant.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: ["Generate a Gemini API key in Google AI Studio."],
    fields: [
      { key: "apiKey", label: "Gemini API Key", type: "password", placeholder: "AIza••••••••", required: true },
      { key: "model", label: "Model", type: "text", placeholder: "gemini-2.5-flash" },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    category: "AI Services",
    description: "High-accuracy support drafting and policy-safe answers.",
    authType: "API Key",
    supportTier: "live_supported",
    setupSteps: ["Create an API key in console.anthropic.com."],
    fields: [
      { key: "apiKey", label: "API Key", type: "password", placeholder: "sk-ant-••••••••", required: true },
      { key: "model", label: "Model", type: "text", placeholder: "claude-sonnet-4-20250514" },
    ],
  },
  {
    id: "groq",
    name: "Groq",
    category: "AI Services",
    description: "Ultra-low-latency open-model inference for quick replies.",
    authType: "API Key",
    supportTier: "configurable",
    setupSteps: ["Create an API key at console.groq.com."],
    fields: [
      { key: "apiKey", label: "Groq API Key", type: "password", placeholder: "gsk_••••••••", required: true },
      { key: "model", label: "Model", type: "text", placeholder: "llama-3.3-70b-versatile" },
    ],
  },

  // Automation & Developer Tools
  {
    id: "n8n",
    name: "n8n",
    category: "Automation & Developer Tools",
    description: "Bridge CRM events to self-hosted or cloud n8n workflows.",
    authType: "Webhook",
    supportTier: "configurable",
    webhookPath: "/api/workflows/webhook/<WORKFLOW_ID>",
    setupSteps: ["Create a Webhook node in n8n and paste its production HTTPS URL."],
    fields: [
      { key: "webhookUrl", label: "n8n Webhook URL", type: "url", placeholder: "https://n8n.example.com/webhook/...", required: true },
      { key: "headerSecret", label: "Signing Secret", type: "password", placeholder: "Optional HMAC secret" },
    ],
  },
  {
    id: "zapier",
    name: "Zapier",
    category: "Automation & Developer Tools",
    description: "Connect El Colonia triggers to 6,000+ external apps via Catch Hook.",
    authType: "Webhook",
    supportTier: "configurable",
    setupSteps: ["Create a Zap with Webhooks by Zapier (Catch Hook) and enter the hook URL."],
    fields: [
      { key: "webhookUrl", label: "Zapier Catch Hook URL", type: "url", placeholder: "https://hooks.zapier.com/hooks/catch/...", required: true },
    ],
  },
  {
    id: "make",
    name: "Make",
    category: "Automation & Developer Tools",
    description: "Visual scenario routing using Make Custom Webhooks.",
    authType: "Webhook",
    supportTier: "configurable",
    setupSteps: ["Create a Custom Webhook module in Make and paste the HTTPS address."],
    fields: [
      { key: "webhookUrl", label: "Make Webhook URL", type: "url", placeholder: "https://hook.eu1.make.com/...", required: true },
    ],
  },
  {
    id: "custom_rest_api",
    name: "Custom REST API",
    category: "Automation & Developer Tools",
    description: "Outbound authenticated HTTP calls to internal or partner services.",
    authType: "API Key",
    supportTier: "live_supported",
    setupSteps: ["Specify an HTTPS base URL and optional bearer token (SSRF-guarded)."],
    fields: [
      { key: "baseUrl", label: "Base URL (HTTPS)", type: "url", placeholder: "https://api.example.com", required: true },
      { key: "bearerToken", label: "Bearer Token", type: "password", placeholder: "••••••••" },
    ],
  },
  {
    id: "webhooks",
    name: "Incoming & Outgoing Webhooks",
    category: "Automation & Developer Tools",
    description: "HMAC-SHA256 signed event delivery with replay & duplicate protection.",
    authType: "Webhook",
    supportTier: "live_supported",
    webhookPath: "/api/workflows/webhook/<WORKFLOW_ID>",
    setupSteps: [
      "Copy the incoming webhook endpoint URL for external senders.",
      "Attach X-Webhook-Signature (HMAC-SHA256) and X-Delivery-Id headers.",
    ],
    fields: [
      { key: "targetUrl", label: "Outgoing Webhook URL", type: "url", placeholder: "https://example.com/hook" },
      { key: "signingSecret", label: "HMAC Signing Secret", type: "password", placeholder: "••••••••" },
    ],
  },
];

export function getIntegrationCatalogItem(id: string): IntegrationCatalogItem | undefined {
  return INTEGRATIONS_CATALOG.find((item) => item.id === id);
}
