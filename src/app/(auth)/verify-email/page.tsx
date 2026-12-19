"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthCardShell, AuthDivider } from "@/components/auth/auth-card-shell";
import { EmailField } from "@/components/auth/email-field";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { AUTH_ERROR_MESSAGES, mapAuthError } from "@/lib/auth/errors";
import { validateEmail } from "@/lib/auth/validation";

const RESEND_COOLDOWN_SECONDS = 60;
const COOLDOWN_KEY_PREFIX = "elcolonia.auth.verifyCooldown.";

function readRemainingCooldown(emailKey: string): number {
  if (!emailKey || typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(`${COOLDOWN_KEY_PREFIX}${emailKey}`);
    if (!raw) return 0;
    const until = Number(raw);
    if (!Number.isFinite(until)) return 0;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

function writeCooldown(emailKey: string, seconds: number): void {
  if (!emailKey || typeof window === "undefined") return;
  try {
    const until = Date.now() + seconds * 1000;
    window.localStorage.setItem(
      `${COOLDOWN_KEY_PREFIX}${emailKey}`,
      String(until),
    );
  } catch {
    // ignore storage errors
  }
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailInner />
    </Suspense>
  );
}

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const initialEmail = (searchParams.get("email") ?? "").trim();
  const inviteToken = searchParams.get("invite");

  const nextPath = inviteToken
    ? `/join/${encodeURIComponent(inviteToken)}`
    : "/dashboard";

  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(() =>
    readRemainingCooldown(initialEmail.toLowerCase()),
  );
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resending || cooldown > 0) return;
    setError(null);
    setNotice(null);

    const validation = validateEmail(email);
    if (!validation.valid) {
      setEmailError(validation.error);
      return;
    }
    setEmailError(null);
    setEmail(validation.normalized);

    const remaining = readRemainingCooldown(validation.normalized);
    if (remaining > 0) {
      setCooldown(remaining);
      return;
    }

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      setError(AUTH_ERROR_MESSAGES.notConfigured);
      return;
    }

    setResending(true);
    try {
      const supabase = createClient();
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: validation.normalized,
        options: { emailRedirectTo },
      });

      if (resendError) {
        setError(mapAuthError(resendError));
        setResending(false);
        return;
      }

      writeCooldown(validation.normalized, RESEND_COOLDOWN_SECONDS);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setNotice(
        "If an unverified account exists for this address, a fresh verification email has been sent. Please check your inbox and spam folder.",
      );
    } catch (err) {
      setError(mapAuthError(err as { message?: string }));
    } finally {
      setResending(false);
    }
  };

  const handleCheckVerified = async () => {
    if (checking) return;
    setError(null);
    setNotice(null);
    setChecking(true);
    try {
      const supabase = createClient();
      const { data, error: userErr } = await supabase.auth.getUser();
      if (userErr) {
        setError(
          "Your email is not verified yet in this browser. Click the verification link in your email, then sign in.",
        );
        setChecking(false);
        return;
      }
      if (data.user?.email_confirmed_at) {
        window.location.href = nextPath;
        return;
      }
      setNotice(
        "Still waiting for verification. Please click the confirmation link sent to your email address.",
      );
    } catch (err) {
      setError(mapAuthError(err as { message?: string }));
    } finally {
      setChecking(false);
    }
  };

  return (
    <AuthCardShell>
      <div className="mb-5 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#F7F8FA] text-[#2563EB] dark:border-border dark:bg-muted">
          <MailCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B] dark:text-foreground">
          Check your email
        </h1>
        <p className="mt-1.5 text-[13.5px] text-[#52525B] dark:text-muted-foreground">
          {initialEmail ? (
            <>
              We sent a verification link to{" "}
              <span className="font-medium text-[#18181B] dark:text-foreground">
                {initialEmail}
              </span>
              . Open it to activate your account before accessing the CRM.
            </>
          ) : (
            "Enter the email address you signed up with to resend your verification link."
          )}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-[#DC2626]/25 bg-[#DC2626]/5 px-3 py-2.5 text-[13px] text-[#DC2626]"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-md border border-[#16A34A]/25 bg-[#16A34A]/5 px-3 py-2.5 text-[13px] text-[#15803D] dark:text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleResend} noValidate className="space-y-3.5">
        <EmailField
          id="verify-email"
          label="Email address"
          value={email}
          onChange={(val) => {
            setEmail(val);
            if (emailError) setEmailError(null);
            setCooldown(readRemainingCooldown(val.trim().toLowerCase()));
          }}
          error={emailError}
          disabled={resending}
        />

        <Button
          type="submit"
          disabled={resending || cooldown > 0}
          className="h-10 w-full bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
        >
          {resending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Sending link...
            </>
          ) : cooldown > 0 ? (
            `Resend verification email (${cooldown}s)`
          ) : (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Resend verification email
            </>
          )}
        </Button>
      </form>

      <Button
        type="button"
        variant="outline"
        disabled={checking}
        onClick={handleCheckVerified}
        className="mt-2.5 h-10 w-full border-[#E4E4E7] text-[#18181B] hover:bg-[#F7F8FA] dark:border-border dark:text-foreground dark:hover:bg-muted"
      >
        {checking ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Checking status...
          </>
        ) : (
          "I’ve verified my email"
        )}
      </Button>

      <AuthDivider label="or verify instantly" />

      <GoogleSignInButton
        nextPath={nextPath}
        label="Continue with Google"
        onError={(msg) => setError(msg)}
      />

      <p className="mt-3 text-center text-[12px] text-[#52525B] dark:text-muted-foreground">
        Didn&apos;t see the email? Check your Spam/Promotions folder, or wait a minute before resending.
      </p>

      <Link
        href={
          inviteToken
            ? `/login?invite=${encodeURIComponent(inviteToken)}`
            : "/login"
        }
        className="mt-5 flex items-center justify-center gap-1.5 text-[13px] font-medium text-[#52525B] hover:text-[#18181B] dark:text-muted-foreground dark:hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to sign in
      </Link>
    </AuthCardShell>
  );
}
