import { Queue } from "bullmq";
import IORedis from "ioredis";
import {
  buildBullMqConnectionOptions,
  parseValkeyConfig,
  redactValkeyUrl,
  type ValkeyConnectionConfig,
} from "./valkey-config";
import type { WorkflowRetryPolicy } from "@/lib/workflows/types";

export const WORKFLOW_QUEUE_NAME = "workflow-executions";

export interface WorkflowJobPayload {
  tenantId: string;
  accountId: string;
  workflowId: string;
  idempotencyKey: string;
  triggerType: string;
  payload: Record<string, unknown>;
  triggeredBy: string;
  resumeNodeId?: string;
}

export interface EnqueueResult {
  queued: boolean;
  backend: "bullmq+valkey" | "db_cron_fallback";
  jobId: string;
  reason?: string;
}

/**
 * Computes BullMQ job options with deterministic idempotency key,
 * optional delay, and exponential retry backoff.
 */
export function buildWorkflowJobOptions(params: {
  idempotencyKey: string;
  delayMs?: number;
  retryPolicy?: WorkflowRetryPolicy;
}) {
  const maxRetries = Math.max(0, Math.min(5, params.retryPolicy?.maxRetries ?? 2));
  const backoffSeconds = Math.max(5, params.retryPolicy?.backoffSeconds ?? 30);
  return {
    jobId: params.idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120),
    delay: params.delayMs && params.delayMs > 0 ? Math.floor(params.delayMs) : undefined,
    attempts: maxRetries + 1,
    backoff: {
      type: "exponential" as const,
      delay: backoffSeconds * 1000,
    },
    removeOnComplete: { count: 250, age: 86_400 * 7 },
    removeOnFail: { count: 500, age: 86_400 * 14 },
  };
}

let cachedQueue: Queue<WorkflowJobPayload> | null = null;
let cachedQueueUrl: string | null = null;

function getOrCreateQueue(cfg: ValkeyConnectionConfig): Queue<WorkflowJobPayload> {
  if (cachedQueue && cachedQueueUrl === cfg.url) return cachedQueue;
  const connection = buildBullMqConnectionOptions(cfg);
  cachedQueue = new Queue<WorkflowJobPayload>(WORKFLOW_QUEUE_NAME, {
    prefix: cfg.prefix,
    connection,
  });
  cachedQueueUrl = cfg.url;
  return cachedQueue;
}

/**
 * Enqueues a workflow execution on BullMQ + Valkey when VALKEY_URL / REDIS_URL
 * is configured. Otherwise signals the caller to persist into PostgreSQL
 * `ec_workflow_jobs` for `/api/workflows/cron` fallback processing.
 */
export async function enqueueWorkflowJob(
  data: WorkflowJobPayload,
  options: { delayMs?: number; retryPolicy?: WorkflowRetryPolicy } = {},
): Promise<EnqueueResult> {
  const cfg = parseValkeyConfig();
  const jobOpts = buildWorkflowJobOptions({
    idempotencyKey: data.idempotencyKey,
    delayMs: options.delayMs,
    retryPolicy: options.retryPolicy,
  });

  if (!cfg) {
    return {
      queued: false,
      backend: "db_cron_fallback",
      jobId: jobOpts.jobId,
      reason: "VALKEY_URL is not configured; falling back to PostgreSQL ec_workflow_jobs queue.",
    };
  }

  const queue = getOrCreateQueue(cfg);
  const job = await queue.add("execute-workflow", data, jobOpts);
  return {
    queued: true,
    backend: "bullmq+valkey",
    jobId: String(job.id ?? jobOpts.jobId),
  };
}

/**
 * Registers or updates a repeating cron job on BullMQ + Valkey.
 * Returns null cleanly when Valkey is unavailable.
 */
export async function upsertScheduledWorkflowJob(
  data: WorkflowJobPayload,
  cronExpression: string,
  retryPolicy?: WorkflowRetryPolicy,
): Promise<{ scheduled: boolean; schedulerId: string; backend: "bullmq+valkey" | "db_cron_fallback" }> {
  const cfg = parseValkeyConfig();
  const schedulerId = `sched-${data.accountId}-${data.workflowId}`;
  if (!cfg) {
    return { scheduled: false, schedulerId, backend: "db_cron_fallback" };
  }
  const queue = getOrCreateQueue(cfg);
  const opts = buildWorkflowJobOptions({
    idempotencyKey: `${schedulerId}-${Date.now()}`,
    retryPolicy,
  });
  await queue.upsertJobScheduler(
    schedulerId,
    { pattern: cronExpression },
    {
      name: "execute-workflow",
      data,
      opts: {
        attempts: opts.attempts,
        backoff: opts.backoff,
        removeOnComplete: opts.removeOnComplete,
        removeOnFail: opts.removeOnFail,
      },
    },
  );
  return { scheduled: true, schedulerId, backend: "bullmq+valkey" };
}

/**
 * Honest Valkey reachability probe — never claims Valkey is online unless PING succeeds.
 */
export async function probeValkeyHealth(): Promise<{
  configured: boolean;
  reachable: boolean;
  endpoint: string | null;
  error: string | null;
}> {
  const cfg = parseValkeyConfig();
  if (!cfg) {
    return {
      configured: false,
      reachable: false,
      endpoint: null,
      error: null,
    };
  }

  const client = new IORedis(buildBullMqConnectionOptions(cfg));
  try {
    await Promise.race([
      client.connect(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Valkey connection timed out (1500ms).")), 1500),
      ),
    ]);
    const pong = await Promise.race([
      client.ping(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Valkey PING timed out (1500ms).")), 1500),
      ),
    ]);
    return {
      configured: true,
      reachable: pong === "PONG",
      endpoint: redactValkeyUrl(cfg.url),
      error: pong === "PONG" ? null : `Unexpected PING response: ${pong}`,
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      endpoint: redactValkeyUrl(cfg.url),
      error: err instanceof Error ? err.message : "Could not reach Valkey.",
    };
  } finally {
    client.disconnect();
  }
}
