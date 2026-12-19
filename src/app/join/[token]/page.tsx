'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  LogOut,
  MailCheck,
  MailX,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';

import { AuthDivider } from '@/components/auth/auth-card-shell';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { ElColoniaLogo } from '@/components/layout/elcolonia-logo';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { createClient } from '@/lib/supabase/client';
import {
  RETRYABLE_PEEK_FAIL_REASONS,
  toPeekResult,
  type PeekFailReason,
  type PeekResult,
} from '@/lib/auth/peek-result';

const FAIL_KEY: Record<
  PeekFailReason,
  'notFound' | 'used' | 'expired' | 'rateLimited' | 'serverError'
> = {
  not_found: 'notFound',
  used: 'used',
  expired: 'expired',
  rate_limited: 'rateLimited',
  server_error: 'serverError',
};

interface AuthedUserSummary {
  id: string;
  email: string | null;
  emailConfirmed: boolean;
}

export default function JoinPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const t = useTranslations('JoinPage');
  const tRoles = useTranslations('Settings.roles');

  const [peek, setPeek] = useState<PeekResult | null>(null);
  const [authedUser, setAuthedUser] = useState<AuthedUserSummary | null | undefined>(
    undefined,
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const joinPath = token ? `/join/${encodeURIComponent(token)}` : '/dashboard';

  const loadPeekAndAuth = useCallback(async () => {
    if (!token) return;
    setPeek(null);
    setAuthedUser(undefined);
    setAuthError(null);
    try {
      const [peekRes, authRes] = await Promise.all([
        fetch(`/api/invitations/${encodeURIComponent(token)}/peek`, {
          cache: 'no-store',
        }),
        createClient().auth.getUser(),
      ]);
      const peekBody = toPeekResult(
        peekRes.status,
        await peekRes.json().catch(() => null),
      );
      setPeek(peekBody);
      const user = authRes.data.user;
      setAuthedUser(
        user
          ? {
              id: user.id,
              email: user.email ?? null,
              emailConfirmed: Boolean(user.email_confirmed_at),
            }
          : null,
      );
    } catch (err) {
      console.error('[join] peek error:', err);
      setPeek({ ok: false, reason: 'server_error' });
      setAuthedUser(null);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const [peekRes, authRes] = await Promise.all([
          fetch(`/api/invitations/${encodeURIComponent(token)}/peek`, {
            cache: 'no-store',
          }),
          createClient().auth.getUser(),
        ]);
        const peekBody = toPeekResult(
          peekRes.status,
          await peekRes.json().catch(() => null),
        );
        if (cancelled) return;
        setPeek(peekBody);
        const user = authRes.data.user;
        setAuthedUser(
          user
            ? {
                id: user.id,
                email: user.email ?? null,
                emailConfirmed: Boolean(user.email_confirmed_at),
              }
            : null,
        );
      } catch (err) {
        console.error('[join] peek error:', err);
        if (cancelled) return;
        setPeek({ ok: false, reason: 'server_error' });
        setAuthedUser(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleAccept = useCallback(async () => {
    if (!token || accepting) return;
    setAccepting(true);
    setAuthError(null);
    try {
      const res = await fetch(
        `/api/invitations/${encodeURIComponent(token)}/redeem`,
        { method: 'POST' },
      );
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        if (res.status === 409) {
          setConflictMessage(payload.error || t('conflictDefault'));
        } else {
          setAuthError(payload.error || t('acceptFailed'));
        }
        setAccepting(false);
        return;
      }
      toast.success(t('welcome'));
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so AuthProvider re-fetches updated workspace
      window.location.href = '/dashboard';
    } catch (err) {
      console.error('[join] redeem error:', err);
      setAuthError(t('serverUnreachable'));
      setAccepting(false);
    }
  }, [token, accepting, t]);

  const handleSignOutAndRetry = useCallback(async () => {
    setSigningOut(true);
    try {
      await createClient().auth.signOut();
      window.location.reload();
    } catch (err) {
      console.error('[join] sign-out error:', err);
      toast.error(t('signOutFailed'));
      setSigningOut(false);
    }
  }, [t]);

  const shellWrap = (content: React.ReactNode) => (
    <div className="w-full max-w-[420px]">
      <div className="mb-6 flex justify-center">
        <ElColoniaLogo size="md" showSubtitle />
      </div>
      {content}
    </div>
  );

  // ----- Loading state -----
  if (peek === null || authedUser === undefined) {
    return shellWrap(
      <Card className="w-full border-border bg-card shadow-xs">
        <CardContent className="flex flex-col items-center gap-3 py-12">
          <Loader2 className="size-6 animate-spin text-primary" />
          <p className="text-[13.5px] text-muted-foreground">
            {t('verifying')}
          </p>
        </CardContent>
      </Card>,
    );
  }

  // ----- Peek failed -----
  if (!peek.ok) {
    const failKey = FAIL_KEY[peek.reason];
    return shellWrap(
      <Card className="w-full border-border bg-card shadow-xs">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg border border-destructive/25 bg-destructive/5">
            <MailX className="h-5 w-5 text-destructive" />
          </div>
          <CardTitle className="text-[20px] font-semibold text-foreground">
            {t(`fail.${failKey}Title`)}
          </CardTitle>
          <CardDescription className="text-[13.5px] text-muted-foreground">
            {t(`fail.${failKey}Body`)}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {RETRYABLE_PEEK_FAIL_REASONS.has(peek.reason) ? (
            <>
              <Button
                onClick={loadPeekAndAuth}
                className="h-10 w-full bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {t('tryAgain')}
              </Button>
              <Link href="/signup">
                <Button
                  variant="outline"
                  className="h-10 w-full border-border bg-card text-foreground hover:bg-muted"
                >
                  {t('createNewAccount')}
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/signup">
                <Button className="h-10 w-full bg-primary text-primary-foreground hover:bg-primary/90">
                  {t('createNewAccount')}
                </Button>
              </Link>
              <Link href="/login">
                <Button
                  variant="outline"
                  className="h-10 w-full border-border bg-card text-foreground hover:bg-muted"
                >
                  {t('signIn')}
                </Button>
              </Link>
            </>
          )}
        </CardContent>
      </Card>,
    );
  }

  const invitedEmail = peek.invited_email?.trim() || null;
  const emailMismatch = Boolean(
    authedUser &&
      invitedEmail &&
      (!authedUser.email ||
        authedUser.email.trim().toLowerCase() !== invitedEmail.toLowerCase()),
  );

  const inviteHeader = (
    <CardHeader className="items-center text-center">
      <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-muted text-primary">
        <UsersRound className="h-5 w-5" />
      </div>
      <CardTitle className="text-[20px] font-semibold text-foreground">
        {t.rich('invitedTo', {
          name: peek.account_name,
          account: (chunks) => <span className="text-primary">{chunks}</span>,
        })}
      </CardTitle>
      <CardDescription className="text-[13.5px] text-muted-foreground">
        {t.rich('joinAs', {
          role: tRoles(peek.role),
          date: new Date(peek.expires_at).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          }),
          badge: (chunks) => (
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <ShieldCheck className="size-3.5 text-primary" />
              {chunks}
            </span>
          ),
        })}
      </CardDescription>
      {invitedEmail && (
        <p className="mt-1 rounded-md border border-border bg-muted px-2.5 py-1 text-[12px] text-muted-foreground">
          Invitation reserved for{' '}
          <span className="font-medium text-foreground">
            {invitedEmail}
          </span>
        </p>
      )}
    </CardHeader>
  );

  // ----- Signed in, email unverified -----
  if (authedUser && !authedUser.emailConfirmed) {
    const verifyQs = new URLSearchParams();
    if (authedUser.email) verifyQs.set('email', authedUser.email);
    if (token) verifyQs.set('invite', token);

    return shellWrap(
      <Card className="w-full border-border bg-card shadow-xs">
        {inviteHeader}
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-start gap-2 rounded-md border border-status-warning/30 bg-status-warning/10 px-3 py-2.5 text-[13px] text-amber-800 dark:text-amber-200">
            <MailCheck className="mt-0.5 size-4 shrink-0" />
            <span>
              Verify your email address ({authedUser.email || 'current account'}) before accepting this invitation.
            </span>
          </div>
          <Link href={`/verify-email?${verifyQs.toString()}`}>
            <Button className="h-10 w-full bg-primary text-primary-foreground hover:bg-primary/90">
              Go to email verification
            </Button>
          </Link>
          <Button
            variant="outline"
            onClick={handleSignOutAndRetry}
            disabled={signingOut}
            className="h-10 w-full border-border bg-card text-foreground hover:bg-muted"
          >
            <LogOut className="size-4" />
            {signingOut ? t('signingOut') : 'Switch account'}
          </Button>
        </CardContent>
      </Card>,
    );
  }

  // ----- Signed in, wrong account for email-locked invitation -----
  if (authedUser && emailMismatch) {
    return shellWrap(
      <Card className="w-full border-border bg-card shadow-xs">
        {inviteHeader}
        <CardContent className="flex flex-col gap-3">
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-[13px] text-destructive"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              You&apos;re signed in as{' '}
              <strong>{authedUser.email || 'another account'}</strong>, which
              does not match <strong>{invitedEmail}</strong>.
            </span>
          </div>
          <GoogleSignInButton
            nextPath={joinPath}
            label="Switch Google account"
            onError={(msg) => setAuthError(msg)}
          />
          <Button
            variant="outline"
            onClick={handleSignOutAndRetry}
            disabled={signingOut}
            className="h-10 w-full border-border bg-card text-foreground hover:bg-muted"
          >
            {signingOut ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {t('signingOut')}
              </>
            ) : (
              <>
                <LogOut className="size-4" />
                Sign out &amp; switch account
              </>
            )}
          </Button>
          {authError && (
            <p role="alert" className="text-center text-[12.5px] text-destructive">
              {authError}
            </p>
          )}
        </CardContent>
      </Card>,
    );
  }

  // ----- Signed in & eligible -----
  if (authedUser) {
    return shellWrap(
      <>
        <Card className="w-full border-border bg-card shadow-xs">
          {inviteHeader}
          <CardContent className="flex flex-col gap-3">
            {authError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-[13px] text-destructive"
              >
                {authError}
              </div>
            )}

            <p className="text-center text-[12.5px] text-muted-foreground">
              Signed in as{' '}
              <span className="font-medium text-foreground">
                {authedUser.email}
              </span>
            </p>

            <Button
              onClick={handleAccept}
              disabled={accepting}
              className="h-10 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {accepting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t('accepting')}
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  {t('acceptInvitation')}
                </>
              )}
            </Button>

            <p className="text-center text-[12px] text-muted-foreground">
              {t('acceptNote', { name: peek.account_name })}
            </p>

            <button
              type="button"
              onClick={handleSignOutAndRetry}
              disabled={signingOut}
              className="mx-auto text-[12.5px] font-medium text-muted-foreground hover:text-foreground hover:underline disabled:opacity-50"
            >
              {signingOut ? t('signingOut') : 'Not you? Switch account'}
            </button>
          </CardContent>
        </Card>

        <Dialog
          open={conflictMessage !== null}
          onOpenChange={(open) => {
            if (!open) setConflictMessage(null);
          }}
        >
          <DialogContent className="border-border bg-popover sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-popover-foreground">
                <AlertTriangle className="size-4 text-status-warning" />
                {t('conflictTitle', { name: peek.account_name })}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                {conflictMessage}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2 text-[12.5px] text-muted-foreground">
              <p>
                {t.rich('conflictBody', {
                  name: peek.account_name,
                  account: (chunks) => (
                    <span className="font-medium text-popover-foreground">
                      {chunks}
                    </span>
                  ),
                })}
              </p>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setConflictMessage(null)}
                className="border-border bg-card text-foreground hover:bg-muted"
              >
                {t('staySignedIn')}
              </Button>
              <Button
                onClick={handleSignOutAndRetry}
                disabled={signingOut}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {signingOut ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {t('signingOut')}
                  </>
                ) : (
                  t('signOutSwitch')
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>,
    );
  }

  // ----- Not authed: offer Google OAuth, Signup, and Login -----
  return shellWrap(
    <Card className="w-full border-border bg-card shadow-xs">
      {inviteHeader}
      <CardContent className="flex flex-col gap-2.5">
        {authError && (
          <div
            role="alert"
            className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-[13px] text-destructive"
          >
            {authError}
          </div>
        )}

        <GoogleSignInButton
          nextPath={joinPath}
          label="Continue with Google"
          onError={(msg) => setAuthError(msg)}
        />

        <AuthDivider label="or continue with email" />

        <Link href={`/signup?invite=${encodeURIComponent(token!)}`}>
          <Button className="h-10 w-full bg-primary text-primary-foreground hover:bg-primary/90">
            {t('createAndJoin')}
          </Button>
        </Link>
        <Link href={`/login?invite=${encodeURIComponent(token!)}`}>
          <Button
            variant="outline"
            className="h-10 w-full border-border bg-card text-foreground hover:bg-muted"
          >
            {t('haveAccount')}
          </Button>
        </Link>
      </CardContent>
    </Card>,
  );
}
