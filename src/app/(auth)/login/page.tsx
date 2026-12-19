"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isDemoModeEnabledByEnv } from "@/lib/demo/mode";
import { AuthCardShell, AuthDivider } from "@/components/auth/auth-card-shell";
import { EmailField } from "@/components/auth/email-field";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  AUTH_ERROR_MESSAGES,
  isEmailNotVerifiedError,
  mapAuthError,
} from "@/lib/auth/errors";
import { validateEmail } from "@/lib/auth/validation";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageInner />
    </Suspense>
  );
}

function LoginPageInner() {
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite");
  const t = useTranslations("LoginPage");
  const linkError = searchParams.get("error");
  const linkErrorMessage =
    linkError === "link_expired"
      ? AUTH_ERROR_MESSAGES.expiredVerificationLink
      : linkError === "google_cancelled"
        ? AUTH_ERROR_MESSAGES.googleCancelled
        : linkError === "oauth_disabled"
          ? AUTH_ERROR_MESSAGES.googleUnavailable
          : linkError === "email_unverified"
            ? AUTH_ERROR_MESSAGES.emailNotVerified
            : linkError === "link_invalid"
              ? AUTH_ERROR_MESSAGES.invalidVerificationLink
              : null;

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsVerifyEmail, setNeedsVerifyEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const demoAvailable = isDemoModeEnabledByEnv();

  const nextPath = inviteToken
    ? `/join/${encodeURIComponent(inviteToken)}`
    : "/dashboard";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setNeedsVerifyEmail(null);

    const validation = validateEmail(email);
    let hasError = false;
    if (!validation.valid) {
      setEmailError(validation.error);
      hasError = true;
    } else {
      setEmailError(null);
      setEmail(validation.normalized);
    }

    if (!password) {
      setPasswordError("Please enter your password.");
      hasError = true;
    } else {
      setPasswordError(null);
    }

    if (hasError) return;

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      setError(
        "Live authentication is not configured on this demo deployment. Click “Explore demo mode” below to preview El Colonia CRM with sample data.",
      );
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
      const { data, error: authErr } = await supabase.auth.signInWithPassword({
        email: validation.normalized,
        password,
      });

      if (authErr) {
        if (isEmailNotVerifiedError(authErr)) {
          setNeedsVerifyEmail(validation.normalized);
          setError(AUTH_ERROR_MESSAGES.emailNotVerified);
        } else {
          setError(mapAuthError(authErr));
        }
        setPassword("");
        setLoading(false);
        return;
      }

      if (data.user && !data.user.email_confirmed_at) {
        const params = new URLSearchParams({ email: validation.normalized });
        if (inviteToken) params.set("invite", inviteToken);
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so auth cookies reach middleware
        window.location.href = `/verify-email?${params.toString()}`;
        return;
      }
    } catch (err) {
      setError(mapAuthError(err as { message?: string }));
      setLoading(false);
      return;
    }

    window.location.href = nextPath;
  };

  const handleEnterDemo = async () => {
    if (demoLoading) return;
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/demo/enter", { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Demo mode is not available.");
      }
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so demo cookie reaches middleware
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not enter demo mode.");
      setDemoLoading(false);
    }
  };

  const verifyLinkHref = needsVerifyEmail
    ? `/verify-email?email=${encodeURIComponent(needsVerifyEmail)}${
        inviteToken ? `&invite=${encodeURIComponent(inviteToken)}` : ""
      }`
    : null;

  return (
    <AuthCardShell>
      <div className="mb-5">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B] dark:text-foreground">
          {inviteToken ? t("titleAccept") : "Sign in"}
        </h1>
        <p className="mt-1 text-[13.5px] text-[#52525B] dark:text-muted-foreground">
          {inviteToken
            ? t("descAccept")
            : "Access your El Colonia CRM workspace"}
        </p>
      </div>

      {linkErrorMessage && !error && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-[#D97706]/30 bg-[#D97706]/10 px-3 py-2.5 text-[13px] text-[#92400E] dark:text-amber-300"
        >
          {linkErrorMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 space-y-2 rounded-md border border-[#DC2626]/25 bg-[#DC2626]/5 px-3 py-2.5 text-[13px] text-[#DC2626]"
        >
          <p>{error}</p>
          {verifyLinkHref && (
            <Link
              href={verifyLinkHref}
              className="inline-block font-medium text-[#2563EB] underline underline-offset-2 hover:text-[#1D4ED8]"
            >
              Resend verification email
            </Link>
          )}
        </div>
      )}

      <GoogleSignInButton
        nextPath={nextPath}
        disabled={loading || demoLoading}
        onError={(msg) => setError(msg)}
      />

      {process.env.NEXT_PUBLIC_ENABLE_APPLE_OAUTH === "true" && (
        <Button
          type="button"
          variant="outline"
          disabled={loading || demoLoading}
          className="mt-2 h-10 w-full border-[#E4E4E7] bg-white text-[#18181B] hover:bg-[#F7F8FA]"
          onClick={async () => {
            try {
              const supabase = createClient();
              const { error: appleErr } = await supabase.auth.signInWithOAuth({
                provider: "apple",
                options: {
                  redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
                },
              });
              if (appleErr) setError(mapAuthError(appleErr));
            } catch (err) {
              setError(mapAuthError(err as { message?: string }));
            }
          }}
        >
          Continue with Apple
        </Button>
      )}

      <AuthDivider label="or continue with email" />

      <form onSubmit={handleLogin} noValidate className="flex flex-col gap-3.5">
        <EmailField
          id="login-email"
          label={t("emailLabel")}
          value={email}
          onChange={(val) => {
            setEmail(val);
            if (emailError) setEmailError(null);
            if (needsVerifyEmail) setNeedsVerifyEmail(null);
          }}
          error={emailError}
          placeholder="name@elcolonia.in"
          disabled={loading}
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="login-password"
              className="text-[13px] font-medium text-[#18181B] dark:text-foreground"
            >
              {t("passwordLabel")}
            </Label>
            <Link
              href="/forgot-password"
              className="text-[12.5px] font-medium text-[#2563EB] hover:underline"
            >
              {t("forgotPassword")}
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={(val) => {
              setPassword(val);
              if (passwordError) setPasswordError(null);
            }}
            placeholder={t("passwordPlaceholder")}
            autoComplete="current-password"
            disabled={loading}
            error={passwordError}
          />
        </div>

        <Button
          type="submit"
          disabled={loading || demoLoading}
          className="mt-1 h-10 w-full bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("signingIn")}
            </>
          ) : (
            t("signIn")
          )}
        </Button>
      </form>

      {demoAvailable && !inviteToken && (
        <>
          <AuthDivider label="demo preview" />
          <Button
            type="button"
            variant="outline"
            disabled={demoLoading || loading}
            onClick={handleEnterDemo}
            className="h-10 w-full border-[#E4E4E7] text-[#18181B] hover:bg-[#F7F8FA] dark:border-border dark:text-foreground dark:hover:bg-muted"
          >
            {demoLoading ? "Opening demo…" : "Explore demo mode"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <p className="mt-2 text-center text-[12px] text-[#52525B] dark:text-muted-foreground">
            Fictional sample data · Live WhatsApp &amp; WooCommerce disabled
          </p>
        </>
      )}

      <p className="mt-5 text-center text-[13px] text-[#52525B] dark:text-muted-foreground">
        {t("noAccount")}{" "}
        <Link
          href={
            inviteToken
              ? `/signup?invite=${encodeURIComponent(inviteToken)}`
              : "/signup"
          }
          className="font-medium text-[#2563EB] hover:underline"
        >
          {t("createAccount")}
        </Link>
      </p>
    </AuthCardShell>
  );
}
