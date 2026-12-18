/**
 * Isolated Demo Mode helpers.
 *
 * Security invariant:
 *   Demo Mode NEVER bypasses authentication for backend API routes or
 *   real Supabase tables. It is enabled strictly when the operator sets
 *   `NEXT_PUBLIC_DEMO_MODE=true` and the visitor explicitly enters demo
 *   via `POST /api/demo/enter` (setting `elcolonia_demo=1`). When active,
 *   the UI renders purely fictional, browser-local sample data and
 *   disables all outbound WhatsApp and live WooCommerce calls.
 */

export const DEMO_COOKIE_NAME = "elcolonia_demo";
export const DEMO_STORAGE_KEY = "elcolonia.demo.state.v1";

export function isDemoModeEnabledByEnv(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

export function hasDemoCookieClient(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim() === `${DEMO_COOKIE_NAME}=1`);
}

export function isDemoClientActive(): boolean {
  return isDemoModeEnabledByEnv() && hasDemoCookieClient();
}
