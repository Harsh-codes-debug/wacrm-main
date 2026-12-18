import dns from "node:dns/promises";
import net from "node:net";

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_RESPONSE_BYTES = 128 * 1024;

/**
 * Rejects loopback, RFC1918 private networks, link-local metadata endpoints,
 * CGNAT, and IPv6 private/link-local addresses.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (net.isIPv4(clean)) {
    const parts = clean.split(".").map((p) => Number.parseInt(p, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // cloud metadata / link-local
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast/reserved
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === "::" || clean === "::1") return true;
    if (clean.startsWith("fc") || clean.startsWith("fd")) return true; // ULA
    if (clean.startsWith("fe8") || clean.startsWith("fe9") || clean.startsWith("fea") || clean.startsWith("feb")) {
      return true; // link-local
    }
    if (clean.startsWith("::ffff:")) {
      return isPrivateOrReservedIp(clean.slice("::ffff:".length));
    }
    return false;
  }

  return true;
}

export function validateOutboundWebhookUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Only HTTPS URLs are allowed for outbound automation requests.");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Local or internal hostnames are blocked.");
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error("Private or reserved IP addresses are blocked.");
  }

  return parsed;
}

export interface SafeHttpResult {
  ok: boolean;
  status: number;
  bodyPreview: string;
}

/**
 * Executes an outbound HTTPS request for workflow `http_request` nodes
 * with SSRF hostname + DNS validation, timeout, and response size cap.
 */
export async function ssrfSafeFetch(
  rawUrl: string,
  options: {
    method?: "GET" | "POST" | "PUT";
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  } = {},
): Promise<SafeHttpResult> {
  const parsed = validateOutboundWebhookUrl(rawUrl);

  // Resolve DNS and reject private targets before making any socket connection.
  if (!net.isIP(parsed.hostname)) {
    const records = await dns.lookup(parsed.hostname, { all: true });
    if (records.length === 0) {
      throw new Error(`DNS lookup returned no addresses for ${parsed.hostname}.`);
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        throw new Error(`Blocked outbound request resolving to private IP (${rec.address}).`);
      }
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );

  try {
    const method = options.method ?? "POST";
    const res = await fetch(parsed.toString(), {
      method,
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "CRM-Automation-Engine/1.0",
        ...(options.headers ?? {}),
      },
      body: method === "GET" ? undefined : options.body,
      redirect: "manual",
      signal: controller.signal,
    });

    const reader = res.body?.getReader();
    let total = 0;
    const chunks: Uint8Array[] = [];
    if (reader) {
      while (total < MAX_RESPONSE_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value.subarray(0, MAX_RESPONSE_BYTES - total));
          total += value.byteLength;
        }
      }
      reader.cancel().catch(() => {});
    }

    const decoder = new TextDecoder();
    const preview = decoder.decode(Buffer.concat(chunks)).slice(0, 500);
    return { ok: res.ok, status: res.status, bodyPreview: preview };
  } finally {
    clearTimeout(timer);
  }
}
