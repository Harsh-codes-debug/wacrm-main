"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, FlaskConical } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isDemoModeEnabledByEnv } from "@/lib/demo/mode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ElColoniaLogoMark } from "@/components/layout/elcolonia-logo";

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
        "Live authentication is not configured on this demo deployment. Click “Explore Demo Mode” above to preview El Colonia with sample data.",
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
            ? "Could not reach Supabase (the project may be paused or offline). Click “Explore Demo Mode” above to preview El Colonia with sample data, or restore your Supabase project in the dashboard."
            : authErr.message,
        );
        setLoading(false);
        return;
      }
    } catch {
      setError(
        "Could not reach Supabase (the project may be paused or offline). Click “Explore Demo Mode” above to preview El Colonia with sample data, or restore your Supabase project in the dashboard.",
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
      setError(err instanceof Error ? err.message : "Could not enter Demo Mode.");
      setDemoLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-xl border border-border bg-card shadow-sm lg:grid-cols-[1.05fr_1fr]">
        {/* Editorial Brand Panel */}
        <div className="flex flex-col justify-between border-b border-border bg-[#18130e] p-8 text-[#fbf4e9] lg:border-r lg:border-b-0 lg:p-10">
          <div className="flex items-center gap-3">
            <ElColoniaLogoMark className="h-10 w-10 border-[#a67c2e]/50" />
            <div>
              <p className="font-serif text-xl font-semibold tracking-[0.16em] text-[#fbf4e9]">
                ELCOLONIA
              </p>
              <p className="text-xs tracking-[0.08em] text-[#dfbd76]">
                Commerce CRM
              </p>
            </div>
          </div>

          <div className="my-8 lg:my-0">
            <h1 className="font-serif text-3xl font-semibold leading-tight text-[#fbf4e9] sm:text-4xl">
              Exquisite Indian Jewellery &amp; Attars
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#d7cfc2]">
              Unified customer care, WhatsApp Business automation, order tracking,
              abandoned cart recovery, and WooCommerce sync readiness built for
              El Colonia.
            </p>
          </div>

          <div className="border-t border-[#342b21] pt-5 text-xs text-[#aba194]">
            <p>Elcolonia Shan Private Limited · New Delhi</p>
            <p className="mt-1">Official storefront: elcolonia.in</p>
          </div>
        </div>

        {/* Auth Form Panel */}
        <Card className="rounded-none border-0 bg-card shadow-none">
          <CardHeader className="px-6 pt-8 pb-4 sm:px-8">
            <CardTitle className="text-xl font-semibold text-foreground">
              {inviteToken ? t("titleAccept") : t("titleWelcome")}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {inviteToken ? t("descAccept") : "Sign in to your El Colonia workspace"}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-8 sm:px-8">
            {demoAvailable && !inviteToken && (
              <div className="mb-5 rounded-lg border border-primary/25 bg-primary-soft p-3.5">
                <div className="flex items-start gap-2.5">
                  <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground">
                      Client Presentation Preview
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      Explore sample orders, carts, automations, and inbox with fictional data. Outbound messaging is disabled.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={demoLoading}
                      onClick={handleEnterDemo}
                      className="mt-2.5 h-8 border-primary/40 bg-card text-xs font-medium text-primary hover:bg-primary-soft-2"
                    >
                      {demoLoading ? "Opening Demo..." : "Explore Demo Mode"}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              {linkErrorMessage && !error && (
                <div className="rounded-md border border-status-warning/30 bg-status-warning/10 px-3.5 py-2.5 text-xs text-status-warning">
                  {linkErrorMessage}
                </div>
              )}
              {error && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email" className="text-foreground">
                  {t("emailLabel")}
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@elcolonia.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-background"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-foreground">
                    {t("passwordLabel")}
                  </Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-primary hover:underline"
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
                  className="bg-background"
                />
              </div>

              <Button type="submit" disabled={loading} className="mt-1 w-full">
                {loading ? t("signingIn") : t("signIn")}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              {t("noAccount")}{" "}
              <Link
                href={
                  inviteToken
                    ? `/signup?invite=${encodeURIComponent(inviteToken)}`
                    : "/signup"
                }
                className="font-medium text-primary hover:underline"
              >
                {t("createAccount")}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
