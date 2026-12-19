"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isDemoModeEnabledByEnv } from "@/lib/demo/mode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ElColoniaLogo } from "@/components/layout/elcolonia-logo";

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
      ? t("linkExpired")
      : linkError === "link_invalid"
        ? t("linkInvalid")
        : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const demoAvailable = isDemoModeEnabledByEnv();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      setError(
        "Live authentication is not configured on this demo deployment. Click “Explore demo mode” below to preview El Colonia CRM with sample data.",
      );
      setLoading(false);
      return;
    }

    const supabase = createClient();

    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authErr) {
        const isNetworkErr =
          /failed to fetch|fetch failed|network/i.test(authErr.message);
        setError(
          isNetworkErr
            ? "Could not reach Supabase (the project may be paused or offline). Click “Explore demo mode” below or restore your Supabase project."
            : authErr.message,
        );
        setLoading(false);
        return;
      }
    } catch {
      setError(
        "Could not reach Supabase (the project may be paused or offline). Click “Explore demo mode” below or restore your Supabase project.",
      );
      setLoading(false);
      return;
    }

    const destination = inviteToken
      ? `/join/${encodeURIComponent(inviteToken)}`
      : "/dashboard";
    window.location.href = destination;
  };

  const handleEnterDemo = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/demo/enter", { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Demo mode is not available.");
      }
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not enter demo mode.");
      setDemoLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex justify-center">
          <ElColoniaLogo size="md" />
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <div className="mb-5">
            <h1 className="text-[20px] font-semibold tracking-tight text-foreground">
              {inviteToken ? t("titleAccept") : "Sign in"}
            </h1>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {inviteToken ? t("descAccept") : "Access your El Colonia CRM workspace"}
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-3.5">
            {linkErrorMessage && !error && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                {linkErrorMessage}
              </div>
            )}
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-[13px]">
                {t("emailLabel")}
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@elcolonia.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-[13px]">
                  {t("passwordLabel")}
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-[12px] text-muted-foreground hover:text-foreground hover:underline"
                >
                  {t("forgotPassword")}
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                placeholder={t("passwordPlaceholder")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" disabled={loading} className="mt-1 w-full">
              {loading ? t("signingIn") : t("signIn")}
            </Button>
          </form>

          {demoAvailable && !inviteToken && (
            <>
              <div className="my-4 flex items-center gap-3 text-[11.5px] text-muted-foreground">
                <div className="h-px flex-1 bg-border" />
                <span>or</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={demoLoading}
                onClick={handleEnterDemo}
                className="w-full"
              >
                {demoLoading ? "Opening demo…" : "Explore demo mode"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              <p className="mt-2 text-center text-[11.5px] text-muted-foreground">
                Fictional sample data · Live WhatsApp & WooCommerce disabled
              </p>
            </>
          )}

          <p className="mt-5 text-center text-[12.5px] text-muted-foreground">
            {t("noAccount")}{" "}
            <Link
              href={
                inviteToken
                  ? `/signup?invite=${encodeURIComponent(inviteToken)}`
                  : "/signup"
              }
              className="font-medium text-foreground hover:underline"
            >
              {t("createAccount")}
            </Link>
          </p>

          {(process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === "true" ||
            process.env.NEXT_PUBLIC_ENABLE_APPLE_OAUTH === "true") && (
            <div className="mt-4 space-y-2 border-t border-border pt-4">
              {process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === "true" && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    const supabase = createClient();
                    await supabase.auth.signInWithOAuth({
                      provider: "google",
                      options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
                    });
                  }}
                >
                  Continue with Google
                </Button>
              )}
              {process.env.NEXT_PUBLIC_ENABLE_APPLE_OAUTH === "true" && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    const supabase = createClient();
                    await supabase.auth.signInWithOAuth({
                      provider: "apple",
                      options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
                    });
                  }}
                >
                  Continue with Apple
                </Button>
              )}
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-[11.5px] text-muted-foreground">
          Elcolonia Shan Private Limited · elcolonia.in
        </p>
      </div>
    </div>
  );
}
