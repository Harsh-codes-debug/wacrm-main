// ============================================================
// Shared client + server auth validation helpers.
//
// Pure functions with zero framework/DOM dependencies so they can
// run identically in React forms, Next.js Route Handlers, and Vitest.
// ============================================================

export const INVALID_EMAIL_MESSAGE = "Please enter a valid email address.";
export const MIN_PASSWORD_LENGTH = 8;

const COMMON_DOMAIN_TYPOS: Readonly<Record<string, string>> = {
  "gamil.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmali.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cmo": "gmail.com",
  "gmail.om": "gmail.com",
  "gamil.co": "gmail.com",
  "googlemial.com": "googlemail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yaoo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yahoo.co": "yahoo.com",
  "ymail.con": "ymail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotamil.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outloook.com": "outlook.com",
  "outlook.con": "outlook.com",
  "outook.com": "outlook.com",
  "live.con": "live.com",
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
  "icloud.con": "icloud.com",
  "protonmial.com": "protonmail.com",
  "protonmail.con": "protonmail.com",
  "elcolonia.con": "elcolonia.in",
  "elcolonia.com": "elcolonia.in",
};

const TLD_TYPOS: Readonly<Record<string, string>> = {
  con: "com",
  cmo: "com",
  ocm: "com",
  cm: "com",
  om: "com",
  rog: "org",
  ogr: "org",
  ent: "net",
  nte: "net",
};

// Practical RFC-5322 subset: single @, non-empty local part without spaces
// or consecutive dots, domain with at least one dot and a 2+ letter TLD.
const EMAIL_REGEX =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export interface EmailValidationResult {
  valid: boolean;
  normalized: string;
  error: string | null;
  suggestion: string | null;
}

/**
 * Suggest a corrected email address for common domain/TLD typos.
 * Returns null when no high-confidence typo is detected.
 */
export function suggestEmailTypo(raw: string): string | null {
  const normalized = normalizeEmail(raw);
  const atIndex = normalized.lastIndexOf("@");
  if (atIndex <= 0 || atIndex === normalized.length - 1) return null;

  const local = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);
  if (!domain.includes(".")) return null;

  const directMatch = COMMON_DOMAIN_TYPOS[domain];
  if (directMatch && directMatch !== domain) {
    return `${local}@${directMatch}`;
  }

  const parts = domain.split(".");
  const lastLabel = parts[parts.length - 1];
  const fixedTld = TLD_TYPOS[lastLabel];
  if (fixedTld && fixedTld !== lastLabel) {
    parts[parts.length - 1] = fixedTld;
    const candidate = `${local}@${parts.join(".")}`;
    return candidate !== normalized ? candidate : null;
  }

  return null;
}

/**
 * Validate email syntax and detect common typos without claiming
 * whether an address exists in the database.
 */
export function validateEmail(raw: unknown): EmailValidationResult {
  if (typeof raw !== "string") {
    return {
      valid: false,
      normalized: "",
      error: INVALID_EMAIL_MESSAGE,
      suggestion: null,
    };
  }

  const normalized = normalizeEmail(raw);
  if (!normalized || normalized.length > 254) {
    return {
      valid: false,
      normalized,
      error: INVALID_EMAIL_MESSAGE,
      suggestion: null,
    };
  }

  const [local, domain, extra] = normalized.split("@");
  if (
    !local ||
    !domain ||
    extra !== undefined ||
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    domain.includes("..") ||
    /\s/.test(normalized) ||
    !EMAIL_REGEX.test(normalized)
  ) {
    return {
      valid: false,
      normalized,
      error: INVALID_EMAIL_MESSAGE,
      suggestion: null,
    };
  }

  return {
    valid: true,
    normalized,
    error: null,
    suggestion: suggestEmailTypo(normalized),
  };
}

export type PasswordStrengthLabel = "Weak" | "Fair" | "Good" | "Strong";

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: PasswordStrengthLabel;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
  acceptable: boolean;
  feedback: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks = {
    minLength: password.length >= MIN_PASSWORD_LENGTH,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  const variety = [
    checks.hasUpper,
    checks.hasLower,
    checks.hasNumber,
    checks.hasSymbol,
  ].filter(Boolean).length;

  let rawScore = 0;
  if (password.length >= MIN_PASSWORD_LENGTH) rawScore += 1;
  if (password.length >= 12) rawScore += 1;
  if (variety >= 2) rawScore += 1;
  if (variety >= 3) rawScore += 1;

  const score = Math.min(4, Math.max(0, rawScore)) as 0 | 1 | 2 | 3 | 4;
  const label: PasswordStrengthLabel =
    score >= 4 ? "Strong" : score === 3 ? "Good" : score === 2 ? "Fair" : "Weak";

  const missing: string[] = [];
  if (!checks.minLength) missing.push(`${MIN_PASSWORD_LENGTH}+ characters`);
  if (!checks.hasUpper || !checks.hasLower) missing.push("upper & lower case letters");
  if (!checks.hasNumber) missing.push("a number");
  if (!checks.hasSymbol && score < 4) missing.push("a symbol");

  const acceptable = checks.minLength && variety >= 2;
  const feedback =
    password.length === 0
      ? `Use at least ${MIN_PASSWORD_LENGTH} characters with a mix of letters and numbers.`
      : missing.length === 0
        ? "Strong password."
        : `Add ${missing.join(", ")}.`;

  return { score, label, checks, acceptable, feedback };
}
