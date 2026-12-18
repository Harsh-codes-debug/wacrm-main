import { describe, expect, it } from "vitest";
import {
  buildBullMqConnectionOptions,
  parseValkeyConfig,
  redactValkeyUrl,
} from "./valkey-config";
import {
  isPrivateOrReservedIp,
  validateOutboundWebhookUrl,
} from "./ssrf-safe-fetch";
import { buildWorkflowJobOptions, enqueueWorkflowJob } from "./workflow-queue";
import { resolveAutomationTenantConfig } from "@/lib/workflows/tenant-config";
import {
  INTEGRATION_COST_TIER,
  WORKFLOW_NODE_COST_TIER,
} from "@/lib/integrations/cost-tier";
import { INTEGRATIONS_CATALOG } from "@/lib/integrations/catalog";
import { WORKFLOW_NODE_PALETTE } from "@/lib/workflows/types";

describe("valkey-config", () => {
  it("parses redis:// and rediss:// URLs and redacts passwords", () => {
    const cfg = parseValkeyConfig("rediss://user:supersecret@valkey.internal:6380/2");
    expect(cfg).not.toBeNull();
    expect(cfg!.host).toBe("valkey.internal");
    expect(cfg!.port).toBe(6380);
    expect(cfg!.db).toBe(2);
    expect(cfg!.tlsEnabled).toBe(true);
    expect(buildBullMqConnectionOptions(cfg!).maxRetriesPerRequest).toBeNull();
    expect(redactValkeyUrl(cfg!.url)).not.toContain("supersecret");
  });

  it("rejects non-redis protocols", () => {
    expect(() => parseValkeyConfig("https://example.com")).toThrow();
  });
});

describe("ssrf-safe-fetch guards", () => {
  it("blocks private, loopback, metadata, and IPv6 private ranges", () => {
    for (const ip of [
      "127.0.0.1",
      "10.0.0.5",
      "172.16.0.1",
      "192.168.1.10",
      "169.254.169.254",
      "100.64.0.1",
      "::1",
      "fc00::1",
      "::ffff:127.0.0.1",
    ]) {
      expect(isPrivateOrReservedIp(ip), `Expected ${ip} blocked`).toBe(true);
    }
    expect(isPrivateOrReservedIp("93.184.216.34")).toBe(false);
  });

  it("only accepts public HTTPS outbound URLs", () => {
    expect(() => validateOutboundWebhookUrl("http://example.com/hook")).toThrow();
    expect(() => validateOutboundWebhookUrl("https://localhost/hook")).toThrow();
    expect(() => validateOutboundWebhookUrl("https://192.168.1.1/hook")).toThrow();
    expect(validateOutboundWebhookUrl("https://hooks.example.com/event").hostname).toBe(
      "hooks.example.com",
    );
  });
});

describe("workflow-queue", () => {
  it("builds deterministic BullMQ retry/delay options capped safely", () => {
    const opts = buildWorkflowJobOptions({
      idempotencyKey: "order:EC-1055/v1",
      delayMs: 60_000,
      retryPolicy: { maxRetries: 99, backoffSeconds: 2 },
    });
    expect(opts.jobId).toBe("order_EC-1055_v1");
    expect(opts.delay).toBe(60_000);
    expect(opts.attempts).toBe(6); // maxRetries capped at 5 + initial try
    expect(opts.backoff).toEqual({ type: "exponential", delay: 5000 });
  });

  it("falls back cleanly to PostgreSQL cron queue when VALKEY_URL is unset", async () => {
    const prevValkey = process.env.VALKEY_URL;
    const prevRedis = process.env.REDIS_URL;
    delete process.env.VALKEY_URL;
    delete process.env.REDIS_URL;
    try {
      const res = await enqueueWorkflowJob({
        tenantId: "t1",
        accountId: "a1",
        workflowId: "wf1",
        idempotencyKey: "idem-1",
        triggerType: "manual",
        payload: {},
        triggeredBy: "user-1",
      });
      expect(res.queued).toBe(false);
      expect(res.backend).toBe("db_cron_fallback");
    } finally {
      if (prevValkey !== undefined) process.env.VALKEY_URL = prevValkey;
      if (prevRedis !== undefined) process.env.REDIS_URL = prevRedis;
    }
  });
});

describe("tenant config & cost transparency", () => {
  it("supports multi-tenant overrides for future commercial clients", () => {
    const cfg = resolveAutomationTenantConfig({
      tenantId: "acme-retail",
      brandName: "Acme CRM",
      queuePrefix: "acme-auto",
    });
    expect(cfg.tenantId).toBe("acme-retail");
    expect(cfg.brandName).toBe("Acme CRM");
    expect(cfg.queuePrefix).toBe("acme-auto");
  });

  it("classifies every palette node and catalog integration by cost tier", () => {
    for (const item of WORKFLOW_NODE_PALETTE) {
      expect(WORKFLOW_NODE_COST_TIER[item.kind]).toBeDefined();
    }
    for (const app of INTEGRATIONS_CATALOG) {
      expect(INTEGRATION_COST_TIER[app.id]).toBeDefined();
    }
    expect(INTEGRATION_COST_TIER.woocommerce).toBe("free_internal");
    expect(INTEGRATION_COST_TIER.webhooks).toBe("free_internal");
    expect(INTEGRATION_COST_TIER.whatsapp_cloud).toBe("paid_metered");
    expect(INTEGRATION_COST_TIER.twilio).toBe("paid_metered");
  });
});
