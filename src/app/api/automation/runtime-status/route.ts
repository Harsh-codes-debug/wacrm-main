import { NextResponse } from "next/server";
import { probeValkeyHealth } from "@/lib/queue/workflow-queue";
import { resolveAutomationTenantConfig } from "@/lib/workflows/tenant-config";

/**
 * GET /api/automation/runtime-status
 * Public-safe runtime capability summary (zero secrets).
 * Honestly distinguishes:
 * - Demo simulator mode (Vercel demo deployment without DB/Valkey)
 * - BullMQ + Valkey worker mode (self-hosted or cloud Valkey reachable)
 * - PostgreSQL cron fallback mode (DB present, Valkey unreachable/unset)
 */
export async function GET() {
  const tenant = resolveAutomationTenantConfig();
  const hasSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const demoOnly = process.env.NEXT_PUBLIC_DEMO_MODE === "true" && !hasSupabase;
  const valkey = demoOnly
    ? { configured: false, reachable: false, endpoint: null, error: null }
    : await probeValkeyHealth();

  const queueBackend = demoOnly
    ? "demo_simulator"
    : valkey.reachable
      ? "bullmq+valkey"
      : "db_cron_fallback";

  return NextResponse.json({
    tenantId: tenant.tenantId,
    queueBackend,
    hasDatabase: hasSupabase,
    valkey,
    stack: {
      visualBuilder: { name: "@xyflow/react", license: "MIT" },
      layout: { name: "@dagrejs/dagre", license: "MIT" },
      queue: { name: "bullmq", license: "MIT" },
      redisClient: { name: "ioredis", license: "MIT" },
      broker: { name: "Valkey 8", license: "BSD-3-Clause" },
    },
    externalSaasRequired: false,
  });
}
