// ============================================================
// Friendly authentication error mapping.
//
// Translates raw Supabase Auth errors, network failures, and API
// error codes into consistent, non-leaking user-facing messages.
// ============================================================

import { INVALID_EMAIL_MESSAGE } from "./validation";

export const AUTH_ERROR_MESSAGES = {
  invalidEmail: INVALID_EMAIL_MESSAGE,
  invalidCredentials:
    "Invalid email or password. Please check your details and try again.",
  passwordMismatch: "Passwords do not match.",
  weakPassword:
    "Please choose a stronger password (at least 8 characters with letters and numbers).",
  emailNotVerified:
    "Please verify your email address before signing in. Check your inbox or request a new verification link.",
  expiredVerificationLink:
    "This verification or reset link has expired. Please request a new link.",
  invalidVerificationLink:
    "That link couldn’t be used to sign you in. If you were confirming your email, it may already be verified — try signing in below. For a password reset, request a new link and open it in the same browser.",
  expiredInvitation:
    "This invitation has expired. Ask your workspace admin for a new link.",
  invalidInvitation:
    "This invitation link is invalid or has already been used.",
  rateLimited:
    "Too many verification requests. Please wait and try again later, or continue with Google.",
  googleCancelled:
    "Google sign-in was cancelled. You can try again or continue with email.",
  googleUnavailable:
    "Google sign-in is not yet configured on this project. Continue with email, or ask your admin to enable Google OAuth in Supabase.",
  networkFailure:
    "Unable to connect right now. Check your internet connection and try again.",
  accountConflictGeneric:
    "We couldn't complete this request with the details provided. If you already have an account, sign in or reset your password.",
  samePassword:
    "Please choose a new password that is different from your current password.",
  serverError:
    "Something went wrong on our side. Please try again in a moment.",
  notConfigured:
    "Live authentication is not configured on this demo deployment.",
} as const;

type ErrorLike =
  | string
  | {
      message?: unknown;
      code?: unknown;
      status?: unknown;
      name?: unknown;
    }
  | null
  | undefined;

export function mapAuthError(err: ErrorLike): string {
  const rawMessage =
    typeof err === "string"
      ? err
      : typeof err?.message === "string"
        ? err.message
        : "";
  const rawCode =
    typeof err === "object" && err !== null && typeof err.code === "string"
      ? err.code
      : "";
  const status =
    typeof err === "object" && err !== null && typeof err.status === "number"
      ? err.status
      : undefined;

  const combined = `${rawCode} ${rawMessage}`.toLowerCase();

  // Rate limits (Supabase built-in SMTP hits 2-3 emails/hr fast)
  if (
    status === 429 ||
    /rate limit|over_email_send_rate_limit|over_request_rate_limit|too many requests|email_send_rate/i.test(
      combined,
    )
  ) {
    return AUTH_ERROR_MESSAGES.rateLimited;
  }

  // Network / offline / paused project
  if (
    /failed to fetch|fetch failed|networkerror|network error|load failed|timed out|err_connection|econnrefused/i.test(
      combined,
    )
  ) {
    return AUTH_ERROR_MESSAGES.networkFailure;
  }

  // Email validation
  if (
    /unable to validate email|invalid email|email address.*invalid|email_address_invalid/i.test(
      combined,
    )
  ) {
    return AUTH_ERROR_MESSAGES.invalidEmail;
  }

  // Email not verified
  if (/email not confirmed|email_not_confirmed/i.test(combined)) {
    return AUTH_ERROR_MESSAGES.emailNotVerified;
  }

  // Invalid credentials (no email enumeration)
  if (
    /invalid login credentials|invalid_credentials|invalid grant|wrong password/i.test(
      combined,
    )
  ) {
    return AUTH_ERROR_MESSAGES.invalidCredentials;
  }

  // Existing user / duplicate registration (neutral to prevent enumeration)
  if (
    /user already registered|already been registered|user_already_exists|email_exists/i.test(
      combined,
    )
  ) {
    return AUTH_ERROR_MESSAGES.accountConflictGeneric;
  }

  // Weak password / same password
  if (/same_password|should be different from the old password/i.test(combined)) {
    return AUTH_ERROR_MESSAGES.samePassword;
  }
  if (
    /weak_password|password should be at least|password is too weak|password.*characters/i.test(
      combined,
    )
  ) {
    return AUTH_ERROR_MESSAGES.weakPassword;
  }

  // Expired / invalid OTP or email verification links
  if (/otp_expired|token has expired|link.*expired/i.test(combined)) {
    return AUTH_ERROR_MESSAGES.expiredVerificationLink;
  }

  // OAuth cancelled or provider disabled
  if (/provider is not enabled|provider_disabled|unsupported provider/i.test(combined)) {
    return AUTH_ERROR_MESSAGES.googleUnavailable;
  }
  if (/access_denied|cancel/i.test(combined)) {
    return AUTH_ERROR_MESSAGES.googleCancelled;
  }

  // Invitation messages
  if (/invitation has expired/i.test(combined)) {
    return AUTH_ERROR_MESSAGES.expiredInvitation;
  }
  if (/invitation not found|already been redeemed|invalid invitation/i.test(combined)) {
    return AUTH_ERROR_MESSAGES.invalidInvitation;
  }

  // Explicit 5xx
  if (status !== undefined && status >= 500) {
    return AUTH_ERROR_MESSAGES.serverError;
  }

  return AUTH_ERROR_MESSAGES.serverError;
}

export function isEmailNotVerifiedError(err: ErrorLike): boolean {
  const msg =
    typeof err === "string"
      ? err
      : typeof err?.message === "string"
        ? err.message
        : "";
  const code =
    typeof err === "object" && err !== null && typeof err.code === "string"
      ? err.code
      : "";
  return /email not confirmed|email_not_confirmed/i.test(`${code} ${msg}`);
}
