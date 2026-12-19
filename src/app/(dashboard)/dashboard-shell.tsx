"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { DemoProvider, useDemo } from "@/lib/demo/demo-store";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { AccountAccessAlert } from "@/components/layout/account-access-alert";
import { PresenceHeartbeat } from "@/components/presence/presence-heartbeat";
import { BrowserNotificationsListener } from "@/components/notifications/browser-notifications-listener";
import { ConfirmDialog } from "@/components/elcolonia/confirm-dialog";

const SIDEBAR_COLLAPSE_KEY = "elcolonia.sidebar.collapsed";
const sidebarListeners = new Set<() => void>();

function subscribeSidebarCollapsed(cb: () => void) {
  sidebarListeners.add(cb);
  return () => {
    sidebarListeners.delete(cb);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerSidebarSnapshot(): boolean {
  return false;
}

function DemoModeBar() {
  const { resetDemo, exitDemo } = useDemo();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <div
        role="status"
        className="flex h-8 shrink-0 items-center justify-between gap-3 border-b border-border bg-muted/60 px-4 text-[12px] text-muted-foreground lg:px-5"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-status-warning" />
          <span className="font-medium text-foreground">Demo mode</span>
          <span className="hidden truncate sm:inline">
            · Fictional customer and order data · WhatsApp sends and live WooCommerce sync are disabled
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex h-6 items-center gap-1 rounded px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={exitDemo}
            className="inline-flex h-6 items-center gap-1 rounded px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          >
            <LogOut className="h-3 w-3" />
            Exit demo
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demo data?"
        description="This restores all sample customers, orders, carts, conversations, and settings back to the default El Colonia dataset. Any edits made in this browser will be cleared."
        confirmLabel="Reset demo data"
        destructive
        onConfirm={() => {
          resetDemo();
          setConfirmReset(false);
        }}
      />
    </>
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
  const collapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    getServerSidebarSnapshot,
  );

  const toggleCollapsed = useCallback(() => {
    const next = !getSidebarCollapsedSnapshot();
    try {
      localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? "1" : "0");
    } catch {
      // ignore storage errors
    }
    sidebarListeners.forEach((fn) => fn());
  }, []);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {!demoMode && <PresenceHeartbeat />}
      {!demoMode && <BrowserNotificationsListener />}
      <Sidebar
        open={sidebarOpen}
        onClose={closeSidebar}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {demoMode && <DemoModeBar />}
        <Header
          onOpenSidebar={() => setSidebarOpen(true)}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
        />
        <main className="flex-1 overflow-y-auto px-4 py-5 lg:px-6">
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
    } else if (!loading && user && !user.email_confirmed_at) {
      const qs = user.email ? `?email=${encodeURIComponent(user.email)}` : "";
      router.push(`/verify-email${qs}`);
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
          <p className="text-[13px] text-muted-foreground">{t("loading")}</p>
        </div>
      </div>
    );
  }

  if (!user || !user.email_confirmed_at) return null;

  return <ShellLayout demoMode={false}>{children}</ShellLayout>;
}

function DashboardShellRouter({ children }: { children: React.ReactNode }) {
  const { isDemo, ready } = useDemo();

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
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
