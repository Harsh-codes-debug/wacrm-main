"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthCardShell, AuthDivider } from "@/components/auth/auth-card-shell";
import { EmailField } from "@/components/auth/email-field";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AUTH_ERROR_MESSAGES, mapAuthError } from "@/lib/auth/errors";
import {
  evaluatePasswordStrength,
  validateEmail,
} from "@/lib/auth/validation";

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupPageInner />
    </Suspense>
  );
}

function SignupPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite");
  const t = useTranslations("SignupPage");

  const [fullName, setFullName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const nextPath = inviteToken
    ? `/join/${encodeURIComponent(inviteToken)}`
    : "/dashboard";

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    let hasError = false;
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setNameError("Please enter your full name.");
      hasError = true;
    } else {
      setNameError(null);
      setFullName(trimmedName);
    }

    const emailResult = validateEmail(email);
    if (!emailResult.valid) {
      setEmailError(emailResult.error);
      hasError = true;
    } else {
      setEmailError(null);
      setEmail(emailResult.normalized);
    }

    const strength = evaluatePasswordStrength(password);
    if (!strength.acceptable) {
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

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      setError(
        "Live account creation is not configured on this demo deployment. Use Explore demo mode on the Sign in page.",
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: emailResult.normalized,
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
          emailRedirectTo,
        },
      });

      if (signUpErr) {
        setError(mapAuthError(signUpErr));
        setLoading(false);
        return;
      }

      if (data.session && data.user?.email_confirmed_at) {
        window.location.href = nextPath;
        return;
      }

      // Redirect to Check Your Email screen (also persists email safely for resend).
      const params = new URLSearchParams({ email: emailResult.normalized });
      if (inviteToken) params.set("invite", inviteToken);
      router.push(`/verify-email?${params.toString()}`);
    } catch (err) {
      setError(mapAuthError(err as { message?: string }));
      setLoading(false);
    }
  };

  return (
    <AuthCardShell>
      <div className="mb-5">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B] dark:text-foreground">
          {inviteToken ? t("titleJoin") : t("title")}
        </h1>
        <p className="mt-1 text-[13.5px] text-[#52525B] dark:text-muted-foreground">
          {inviteToken ? t("descJoin") : t("desc")}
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

      <GoogleSignInButton
        nextPath={nextPath}
        disabled={loading}
        onError={(msg) => setError(msg)}
      />

      <AuthDivider label="or sign up with email" />

      <form onSubmit={handleSignup} noValidate className="flex flex-col gap-3.5">
        <div className="space-y-1.5">
          <Label
            htmlFor="signup-full-name"
            className="text-[13px] font-medium text-[#18181B] dark:text-foreground"
          >
            {t("fullNameLabel")}
          </Label>
          <Input
            id="signup-full-name"
            type="text"
            autoComplete="name"
            placeholder={t("fullNamePlaceholder")}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (nameError) setNameError(null);
            }}
            disabled={loading}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "signup-full-name-error" : undefined}
            className="h-10 border-[#E4E4E7] bg-white text-[#18181B] placeholder:text-[#71717A] focus-visible:border-[#2563EB] focus-visible:ring-[#2563EB]/30 dark:border-border dark:bg-card dark:text-foreground"
          />
          {nameError && (
            <p
              id="signup-full-name-error"
              role="alert"
              className="text-[12px] font-medium text-[#DC2626]"
            >
              {nameError}
            </p>
          )}
        </div>

        <EmailField
          id="signup-email"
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

        <div className="space-y-1.5">
          <Label
            htmlFor="signup-password"
            className="text-[13px] font-medium text-[#18181B] dark:text-foreground"
          >
            {t("passwordLabel")}
          </Label>
          <PasswordInput
            id="signup-password"
            value={password}
            onChange={(val) => {
              setPassword(val);
              if (passwordError) setPasswordError(null);
              if (confirmError && val === confirmPassword) setConfirmError(null);
            }}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            disabled={loading}
            error={passwordError}
            showStrength
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="signup-confirm-password"
            className="text-[13px] font-medium text-[#18181B] dark:text-foreground"
          >
            {t("confirmPasswordLabel")}
          </Label>
          <PasswordInput
            id="signup-confirm-password"
            value={confirmPassword}
            onChange={(val) => {
              setConfirmPassword(val);
              if (confirmError) setConfirmError(null);
            }}
            placeholder={t("confirmPasswordPlaceholder")}
            autoComplete="new-password"
            disabled={loading}
            error={confirmError}
          />
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="mt-1 h-10 w-full bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("creating")}
            </>
          ) : (
            t("submit")
          )}
        </Button>
      </form>

      <p className="mt-5 text-center text-[13px] text-[#52525B] dark:text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link
          href={
            inviteToken
              ? `/login?invite=${encodeURIComponent(inviteToken)}`
              : "/login"
          }
          className="font-medium text-[#2563EB] hover:underline"
        >
          {t("signIn")}
        </Link>
      </p>
    </AuthCardShell>
  );
}
