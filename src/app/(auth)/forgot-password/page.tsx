"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthCardShell } from "@/components/auth/auth-card-shell";
import { EmailField } from "@/components/auth/email-field";
import { Button } from "@/components/ui/button";
import { AUTH_ERROR_MESSAGES, mapAuthError } from "@/lib/auth/errors";
import { validateEmail } from "@/lib/auth/validation";

const RESET_COOLDOWN_SECONDS = 60;
const COOLDOWN_KEY = "elcolonia.auth.resetCooldownUntil";

function readCooldown(): number {
  if (typeof window === "undefined") return 0;
  try {
    const until = Number(window.localStorage.getItem(COOLDOWN_KEY) ?? "0");
    if (!Number.isFinite(until)) return 0;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

export default function ForgotPasswordPage() {
  const t = useTranslations("ForgotPasswordPage");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cooldown, setCooldown] = useState(() => readCooldown());

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || cooldown > 0) return;
    setError(null);

    const validation = validateEmail(email);
    if (!validation.valid) {
      setEmailError(validation.error);
      return;
    }
    setEmailError(null);
    setEmail(validation.normalized);

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      setError(AUTH_ERROR_MESSAGES.notConfigured);
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        validation.normalized,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
        },
      );

      if (resetErr) {
        setError(mapAuthError(resetErr));
        setLoading(false);
        return;
      }

      try {
        window.localStorage.setItem(
          COOLDOWN_KEY,
          String(Date.now() + RESET_COOLDOWN_SECONDS * 1000),
        );
      } catch {
        // ignore storage errors
      }
      setCooldown(RESET_COOLDOWN_SECONDS);
      setSuccess(true);
      setLoading(false);
    } catch (err) {
      setError(mapAuthError(err as { message?: string }));
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthCardShell>
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-status-good/25 bg-status-good/10 text-status-good">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-[20px] font-semibold text-foreground">
            {t("checkEmailTitle")}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-muted-foreground">
            If an account exists for{" "}
            <span className="font-medium text-foreground">
              {email}
            </span>
            , we&apos;ve sent a password reset link. Check your inbox and open it
            in this same browser.
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={cooldown > 0}
              onClick={() => setSuccess(false)}
              className="h-10 w-full border-border bg-card text-foreground hover:bg-muted"
            >
              {cooldown > 0
                ? `Send again in ${cooldown}s`
                : "Try another email address"}
            </Button>
            <Link href="/login">
              <Button className="h-10 w-full bg-primary text-primary-foreground hover:bg-primary/90">
                {t("backToSignIn")}
              </Button>
            </Link>
          </div>
        </div>
      </AuthCardShell>
    );
  }

  return (
    <AuthCardShell>
      <div className="mb-5">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="mt-1 text-[13.5px] text-muted-foreground">
          {t("desc")}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-[13px] text-destructive"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleReset} noValidate className="flex flex-col gap-3.5">
        <EmailField
          id="forgot-email"
          label={t("emailLabel")}
          value={email}
          onChange={(val) => {
            setEmail(val);
            if (emailError) setEmailError(null);
          }}
          error={emailError}
          placeholder="name@elcolonia.in"
          disabled={loading}
        />

        <Button
          type="submit"
          disabled={loading || cooldown > 0}
          className="mt-1 h-10 w-full bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("sending")}
            </>
          ) : cooldown > 0 ? (
            `Please wait ${cooldown}s`
          ) : (
            t("sendLink")
          )}
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-5 flex items-center justify-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        {t("backToSignIn")}
      </Link>
    </AuthCardShell>
  );
}
