"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2, MailX } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthCardShell } from "@/components/auth/auth-card-shell";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AUTH_ERROR_MESSAGES, mapAuthError } from "@/lib/auth/errors";
import { evaluatePasswordStrength } from "@/lib/auth/validation";

type Status = "checking" | "ready" | "expired" | "done";

const HAS_SUPABASE_ENV = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export default function ResetPasswordPage() {
  const t = useTranslations("ResetPasswordPage");

  const [status, setStatus] = useState<Status>(
    HAS_SUPABASE_ENV ? "checking" : "expired",
  );
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!HAS_SUPABASE_ENV) return;
    let cancelled = false;
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data: { user } }) => {
        if (!cancelled) setStatus(user ? "ready" : "expired");
      })
      .catch(() => {
        if (!cancelled) setStatus("expired");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    let hasError = false;
    if (!evaluatePasswordStrength(password).acceptable) {
      setPasswordError(AUTH_ERROR_MESSAGES.weakPassword);
      hasError = true;
    } else {
      setPasswordError(null);
    }

    if (password !== confirmPassword) {
      setConfirmError(AUTH_ERROR_MESSAGES.passwordMismatch);
      hasError = true;
    } else {
      setConfirmError(null);
    }

    if (hasError) return;

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });

      if (updateErr) {
        setError(mapAuthError(updateErr));
        setSaving(false);
        return;
      }
      setStatus("done");
    } catch (err) {
      setError(mapAuthError(err as { message?: string }));
    } finally {
      setSaving(false);
    }
  };

  if (status === "checking") {
    return (
      <AuthCardShell>
        <div className="flex items-center justify-center gap-2 py-8 text-[13.5px] text-[#52525B] dark:text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t("checking")}
        </div>
      </AuthCardShell>
    );
  }

  if (status === "expired") {
    return (
      <AuthCardShell>
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#D97706]/30 bg-[#D97706]/10 text-[#D97706]">
            <MailX className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-[20px] font-semibold text-[#18181B] dark:text-foreground">
            {t("expiredTitle")}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#52525B] dark:text-muted-foreground">
            {AUTH_ERROR_MESSAGES.expiredVerificationLink}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Link href="/forgot-password">
              <Button className="h-10 w-full bg-[#2563EB] text-white hover:bg-[#1D4ED8]">
                {t("requestNewLink")}
              </Button>
            </Link>
            <Link href="/login">
              <Button
                variant="outline"
                className="h-10 w-full border-[#E4E4E7] text-[#18181B] hover:bg-[#F7F8FA]"
              >
                {t("backToSignIn")}
              </Button>
            </Link>
          </div>
        </div>
      </AuthCardShell>
    );
  }

  if (status === "done") {
    return (
      <AuthCardShell>
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#16A34A]/25 bg-[#16A34A]/10 text-[#16A34A]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-[20px] font-semibold text-[#18181B] dark:text-foreground">
            {t("successTitle")}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#52525B] dark:text-muted-foreground">
            {t("successDesc")}
          </p>
          <Button
            className="mt-5 h-10 w-full bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            onClick={() => {
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so auth cookies reach middleware
              window.location.href = "/dashboard";
            }}
          >
            {t("continueToDashboard")}
          </Button>
        </div>
      </AuthCardShell>
    );
  }

  return (
    <AuthCardShell>
      <div className="mb-5">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B] dark:text-foreground">
          {t("title")}
        </h1>
        <p className="mt-1 text-[13.5px] text-[#52525B] dark:text-muted-foreground">
          {t("desc")}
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

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
        <div className="space-y-1.5">
          <Label
            htmlFor="reset-password"
            className="text-[13px] font-medium text-[#18181B] dark:text-foreground"
          >
            {t("passwordLabel")}
          </Label>
          <PasswordInput
            id="reset-password"
            value={password}
            onChange={(val) => {
              setPassword(val);
              if (passwordError) setPasswordError(null);
              if (confirmError && val === confirmPassword) setConfirmError(null);
            }}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            disabled={saving}
            error={passwordError}
            showStrength
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="reset-confirm-password"
            className="text-[13px] font-medium text-[#18181B] dark:text-foreground"
          >
            {t("confirmPasswordLabel")}
          </Label>
          <PasswordInput
            id="reset-confirm-password"
            value={confirmPassword}
            onChange={(val) => {
              setConfirmPassword(val);
              if (confirmError) setConfirmError(null);
            }}
            placeholder={t("confirmPasswordPlaceholder")}
            autoComplete="new-password"
            disabled={saving}
            error={confirmError}
          />
        </div>

        <Button
          type="submit"
          disabled={saving}
          className="mt-1 h-10 w-full bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("saving")}
            </>
          ) : (
            t("submit")
          )}
        </Button>
      </form>
    </AuthCardShell>
  );
}
