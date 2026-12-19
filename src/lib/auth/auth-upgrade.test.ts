import { describe, expect, it } from "vitest";
import {
  INVALID_EMAIL_MESSAGE,
  evaluatePasswordStrength,
  normalizeEmail,
  suggestEmailTypo,
  validateEmail,
} from "./validation";
import {
  AUTH_ERROR_MESSAGES,
  isEmailNotVerifiedError,
  mapAuthError,
} from "./errors";
import { parseSupabaseError, safeNextPath } from "./callback";

describe("email validation", () => {
  it("trims whitespace and lowercases valid addresses", () => {
    expect(normalizeEmail("  Owner@ElColonia.IN  ")).toBe("owner@elcolonia.in");
    expect(validateEmail("  owner@elcolonia.in ")).toEqual({
      valid: true,
      normalized: "owner@elcolonia.in",
      error: null,
      suggestion: null,
    });
  });

  it("rejects empty and malformed email addresses with exact error copy", () => {
    for (const bad of [
      "",
      "   ",
      "plainaddress",
      "@domain.com",
      "user@",
      "user@domain",
      "user..name@gmail.com",
      ".user@gmail.com",
      "user@domain..com",
      "user name@gmail.com",
      "user@a@b.com",
      null,
      undefined,
    ]) {
      const result = validateEmail(bad);
      expect(result.valid).toBe(false);
      expect(result.error).toBe(INVALID_EMAIL_MESSAGE);
      expect(result.error).toBe("Please enter a valid email address.");
    }
  });

  it("suggests corrections for common domain and TLD typos", () => {
    expect(suggestEmailTypo("alex@gmial.com")).toBe("alex@gmail.com");
    expect(suggestEmailTypo("alex@gamil.com")).toBe("alex@gmail.com");
    expect(suggestEmailTypo("alex@yaho.com")).toBe("alex@yahoo.com");
    expect(suggestEmailTypo("alex@hotmial.com")).toBe("alex@hotmail.com");
    expect(suggestEmailTypo("alex@outlok.com")).toBe("alex@outlook.com");
    expect(suggestEmailTypo("alex@company.con")).toBe("alex@company.com");
    expect(suggestEmailTypo("alex@gmail.com")).toBeNull();
  });
});

describe("password strength", () => {
  it("marks short or single-class passwords unacceptable", () => {
    expect(evaluatePasswordStrength("abc").acceptable).toBe(false);
    expect(evaluatePasswordStrength("abcdefgh").acceptable).toBe(false);
    expect(evaluatePasswordStrength("12345678").acceptable).toBe(false);
  });

  it("accepts 8+ character passwords with variety and scores strong passwords highest", () => {
    const good = evaluatePasswordStrength("Secure123");
    expect(good.acceptable).toBe(true);
    expect(good.score).toBeGreaterThanOrEqual(2);

    const strong = evaluatePasswordStrength("ElColonia!2026#");
    expect(strong.acceptable).toBe(true);
    expect(strong.label).toBe("Strong");
    expect(strong.score).toBe(4);
  });
});

describe("mapAuthError", () => {
  it("returns the exact rate-limit copy without disabling verification", () => {
    const expected =
      "Too many verification requests. Please wait and try again later, or continue with Google.";
    expect(mapAuthError({ message: "email rate limit exceeded" })).toBe(
      expected,
    );
    expect(mapAuthError({ code: "over_email_send_rate_limit" })).toBe(expected);
    expect(mapAuthError({ status: 429, message: "Too many requests" })).toBe(
      expected,
    );
  });

  it("maps core auth errors to friendly non-leaking messages", () => {
    expect(mapAuthError({ message: "Invalid login credentials" })).toBe(
      AUTH_ERROR_MESSAGES.invalidCredentials,
    );
    expect(mapAuthError({ message: "User already registered" })).toBe(
      AUTH_ERROR_MESSAGES.accountConflictGeneric,
    );
    expect(mapAuthError({ message: "Email not confirmed" })).toBe(
      AUTH_ERROR_MESSAGES.emailNotVerified,
    );
    expect(isEmailNotVerifiedError({ message: "Email not confirmed" })).toBe(
      true,
    );
    expect(mapAuthError({ message: "Password should be at least 6 characters" })).toBe(
      AUTH_ERROR_MESSAGES.weakPassword,
    );
    expect(mapAuthError({ message: "Failed to fetch" })).toBe(
      AUTH_ERROR_MESSAGES.networkFailure,
    );
    expect(mapAuthError({ code: "provider_disabled", message: "Unsupported provider: provider is not enabled" })).toBe(
      AUTH_ERROR_MESSAGES.googleUnavailable,
    );
    expect(mapAuthError({ message: "access_denied" })).toBe(
      AUTH_ERROR_MESSAGES.googleCancelled,
    );
    expect(mapAuthError({ message: "Invitation has expired" })).toBe(
      AUTH_ERROR_MESSAGES.expiredInvitation,
    );
    expect(mapAuthError({ message: "Invitation has already been redeemed" })).toBe(
      AUTH_ERROR_MESSAGES.invalidInvitation,
    );
    expect(mapAuthError({ status: 500, message: "internal stack trace" })).toBe(
      AUTH_ERROR_MESSAGES.serverError,
    );
  });
});

describe("callback OAuth error parsing & redirects", () => {
  it("distinguishes Google cancellation and disabled provider from expired OTP links", () => {
    expect(
      parseSupabaseError(
        new URLSearchParams(
          "error=access_denied&error_description=User+cancelled+login",
        ),
      ),
    ).toBe("google_cancelled");
    expect(
      parseSupabaseError(
        new URLSearchParams("error=access_denied&error_code=otp_expired"),
      ),
    ).toBe("link_expired");
    expect(
      parseSupabaseError(
        new URLSearchParams("error=access_denied&error_code=otp_disabled"),
      ),
    ).toBe("link_invalid");
    expect(
      parseSupabaseError(
        new URLSearchParams(
          "error=validation_failed&error_code=provider_disabled&error_description=Provider+is+not+enabled",
        ),
      ),
    ).toBe("oauth_disabled");
  });

  it("blocks open redirects while allowing invite paths", () => {
    expect(safeNextPath("/join/tok_123")).toBe("/join/tok_123");
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
  });
});
