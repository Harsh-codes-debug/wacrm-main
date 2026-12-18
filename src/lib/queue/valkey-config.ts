/**
 * Reusable Valkey / Redis-protocol connection settings for BullMQ.
 * Reads VALKEY_URL (preferred) or REDIS_URL. Never throws when unset so
 * serverless deployments (e.g. Vercel Demo / zero-Valkey setups) degrade
 * cleanly to the PostgreSQL ec_workflow_jobs fallback queue.
 */

export interface ValkeyConnectionConfig {
  url: string;
  host: string;
  port: number;
  password?: string;
  username?: string;
  db: number;
  tlsEnabled: boolean;
  prefix: string;
}

export function getValkeyUrl(): string | null {
  const raw = (process.env.VALKEY_URL || process.env.REDIS_URL || "").trim();
  return raw.length > 0 ? raw : null;
}

export function isValkeyConfigured(): boolean {
  return getValkeyUrl() !== null;
}

export function parseValkeyConfig(
  rawUrl: string | null = getValkeyUrl(),
): ValkeyConnectionConfig | null {
  if (!rawUrl) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid VALKEY_URL / REDIS_URL format.");
  }

  if (parsed.protocol !== "redis:" && parsed.protocol !== "rediss:") {
    throw new Error("VALKEY_URL must use redis:// or rediss:// protocol.");
  }

  const dbPath = parsed.pathname.replace(/^\//, "");
  const db = dbPath ? Number.parseInt(dbPath, 10) : 0;

  return {
    url: rawUrl,
    host: parsed.hostname || "127.0.0.1",
    port: parsed.port ? Number.parseInt(parsed.port, 10) : 6379,
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db: Number.isFinite(db) && db >= 0 ? db : 0,
    tlsEnabled: parsed.protocol === "rediss:",
    prefix: (process.env.AUTOMATION_QUEUE_PREFIX || "crm-automation").trim(),
  };
}

/**
 * BullMQ-compatible connection options derived from parsed Valkey config.
 * `maxRetriesPerRequest: null` is required by BullMQ workers.
 */
export function buildBullMqConnectionOptions(cfg: ValkeyConnectionConfig) {
  return {
    host: cfg.host,
    port: cfg.port,
    username: cfg.username,
    password: cfg.password,
    db: cfg.db,
    maxRetriesPerRequest: null as null,
    enableReadyCheck: false,
    lazyConnect: true,
    tls: cfg.tlsEnabled ? {} : undefined,
  };
}

/**
 * Returns a redacted display string safe for UI / logs (never exposes password).
 */
export function redactValkeyUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.password) parsed.password = "***";
    return parsed.toString();
  } catch {
    return "invalid-url";
  }
}
