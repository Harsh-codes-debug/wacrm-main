"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, LogOut, FlaskConical } from "lucide-react";
import { useTranslations } from "next-intl";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { DemoProvider, useDemo } from "@/lib/demo/demo-store";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { AccountAccessAlert } from "@/components/layout/account-access-alert";
import { PresenceHeartbeat } from "@/components/presence/presence-heartbeat";
import { BrowserNotificationsListener } from "@/components/notifications/browser-notifications-listener";

function DemoModeBanner() {
  const { resetDemo, exitDemo } = useDemo();
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/25 bg-primary-soft px-4 py-1.5 text-xs text-foreground lg:px-6"
    >
      <div className="flex min-w-0 items-center gap-2">
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="font-semibold tracking-wide text-primary">
          DEMO MODE
        </span>
        <span className="truncate text-muted-foreground">
          Fictional El Colonia sample data · Outbound WhatsApp sends and live WooCommerce sync are disabled
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={resetDemo}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 font-medium text-foreground transition-colors hover:bg-muted"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
        <button
          type="button"
          onClick={exitDemo}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 font-medium text-foreground transition-colors hover:bg-muted"
        >
          <LogOut className="h-3 w-3" />
          Exit Demo
        </button>
      </div>
    </div>
  );
}

function ShellLayout({
  children,
  demoMode,
}: {
  children: React.ReactNode;
  demoMode: boolean;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {!demoMode && <PresenceHeartbeat />}
      {!demoMode && <BrowserNotificationsListener />}
      <Sidebar open={sidebarOpen} onClose={closeSidebar} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {demoMode && <DemoModeBanner />}
        <Header onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {!demoMode && <AccountAccessAlert />}
          {children}
        </main>
      </div>
    </div>
  );
}

function LiveDashboardGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const t = useTranslations("DashboardShell");

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return <ShellLayout demoMode={false}>{children}</ShellLayout>;
}

function DashboardShellRouter({ children }: { children: React.ReactNode }) {
  const { isDemo, ready } = useDemo();

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (isDemo) {
    return <ShellLayout demoMode>{children}</ShellLayout>;
  }

  return (
    <AuthProvider>
      <LiveDashboardGate>{children}</LiveDashboardGate>
    </AuthProvider>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <DemoProvider>
      <DashboardShellRouter>{children}</DashboardShellRouter>
    </DemoProvider>
  );
}
