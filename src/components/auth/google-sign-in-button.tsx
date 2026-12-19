"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AUTH_ERROR_MESSAGES, mapAuthError } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/callback";
import { Button } from "@/components/ui/button";

function GoogleGlyph() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.64v3h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

interface GoogleSignInButtonProps {
  nextPath?: string;
  label?: string;
  disabled?: boolean;
  onError?: (message: string) => void;
  className?: string;
}

export function GoogleSignInButton({
  nextPath = "/dashboard",
  label = "Continue with Google",
  disabled = false,
  onError,
  className = "",
}: GoogleSignInButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (loading || disabled) return;

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      onError?.(AUTH_ERROR_MESSAGES.notConfigured);
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const target = safeNextPath(nextPath, "/dashboard");
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(target)}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          // Always show account chooser so invited teammates who pick the
          // wrong Google account can switch without clearing cookies.
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) {
        onError?.(mapAuthError(error));
        setLoading(false);
      }
      // On success Supabase redirects the browser to Google; keep spinner locked.
    } catch (err) {
      onError?.(mapAuthError(err as { message?: string }));
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      disabled={disabled || loading}
      onClick={handleClick}
      className={`h-10 w-full justify-center gap-2.5 border-[#E4E4E7] bg-white text-[13.5px] font-medium text-[#18181B] hover:bg-[#F7F8FA] hover:text-[#18181B] dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted ${className}`}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-[#52525B]" />
      ) : (
        <GoogleGlyph />
      )}
      <span>{loading ? "Redirecting to Google..." : label}</span>
    </Button>
  );
}
