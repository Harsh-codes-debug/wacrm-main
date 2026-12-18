"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CheckCircle, Loader2, MailX } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ElColoniaLogo } from "@/components/layout/elcolonia-logo";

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
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!HAS_SUPABASE_ENV) return;
    let cancelled = false;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!cancelled) setStatus(user ? "ready" : "expired");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError(t("passwordsMismatch"));
      return;
    }
    if (password.length < 6) {
      setError(t("passwordTooShort"));
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }
    setStatus("done");
  };

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t("checking")}
        </div>
      </div>
    );
  }

  if (status === "expired") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
        <div className="w-full max-w-[400px] rounded-lg border border-border bg-card p-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-status-warning dark:border-amber-900/60 dark:bg-amber-950/40">
            <MailX className="h-5 w-5" />
          </div>
          <h1 className="text-[18px] font-semibold text-foreground">
            {t("expiredTitle")}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {t("expiredDesc")}
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Link href="/forgot-password">
              <Button className="w-full">{t("requestNewLink")}</Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" className="w-full">
                {t("backToSignIn")}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
        <div className="w-full max-w-[400px] rounded-lg border border-border bg-card p-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-status-good dark:border-emerald-900/60 dark:bg-emerald-950/40">
            <CheckCircle className="h-5 w-5" />
          </div>
          <h1 className="text-[18px] font-semibold text-foreground">
            {t("successTitle")}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {t("successDesc")}
          </p>
          <Button
            className="mt-5 w-full"
            onClick={() => {
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so auth cookies reach middleware
              window.location.href = "/dashboard";
            }}
          >
            {t("continueToDashboard")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex justify-center">
          <ElColoniaLogo size="md" />
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <div className="mb-5">
            <h1 className="text-[20px] font-semibold tracking-tight text-foreground">
              {t("title")}
            </h1>
            <p className="mt-1 text-[13px] text-muted-foreground">{t("desc")}</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-[13px]">
                {t("passwordLabel")}
              </Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                placeholder={t("passwordPlaceholder")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-[13px]">
                {t("confirmPasswordLabel")}
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder={t("confirmPasswordPlaceholder")}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" disabled={saving} className="mt-1 w-full">
              {saving ? t("saving") : t("submit")}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
