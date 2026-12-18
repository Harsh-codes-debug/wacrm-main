import crypto from "node:crypto";

/**
 * Verifies a WooCommerce webhook `X-WC-Webhook-Signature` header.
 * WooCommerce computes `base64(HMAC-SHA256(rawBody, secret))`.
 * Uses constant-time comparison to prevent timing side channels.
 */
export function verifyWooWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | null | undefined,
  secret: string | null | undefined,
): boolean {
  if (!signatureHeader || !secret) return false;
  const trimmedSig = signatureHeader.trim();
  const trimmedSecret = secret.trim();
  if (!trimmedSig || !trimmedSecret) return false;

  const expected = crypto
    .createHmac("sha256", trimmedSecret)
    .update(rawBody)
    .digest("base64");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(trimmedSig, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/** Helper used by tests and self-checks to compute a valid WooCommerce signature. */
export function signWooWebhookPayload(
  rawBody: string | Buffer,
  secret: string,
): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("base64");
}
