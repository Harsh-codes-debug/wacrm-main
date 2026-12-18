"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useDemo } from "@/lib/demo/demo-store";
import { useTotalUnread } from "@/hooks/use-total-unread";
import {
  BarChart3,
  Bot,
  FileText,
  Gem,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  Plug,
  Settings,
  ShoppingBag,
  ShoppingCart,
  User,
  Users,
  UsersRound,
  X,
  Zap,
} from "lucide-react";
import { ElColoniaLogo } from "@/components/layout/elcolonia-logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavItem {
  href: string;
  labelKey: string;
  icon: typeof LayoutDashboard;
  matchAlso?: string[];
}

const commerceItems: NavItem[] = [
  { href: "/dashboard", labelKey: "overview", icon: LayoutDashboard },
  { href: "/inbox", labelKey: "inbox", icon: MessageSquare },
  {
    href: "/customers",
    labelKey: "customers",
    icon: Users,
    matchAlso: ["/contacts"],
  },
  { href: "/orders", labelKey: "orders", icon: ShoppingBag },
  { href: "/products", labelKey: "products", icon: Gem },
  { href: "/abandoned-carts", labelKey: "abandonedCarts", icon: ShoppingCart },
];

const growthItems: NavItem[] = [
  {
    href: "/campaigns",
    labelKey: "campaigns",
    icon: Megaphone,
    matchAlso: ["/broadcasts"],
  },
  {
    href: "/automations",
    labelKey: "automations",
    icon: Zap,
    matchAlso: ["/flows"],
  },
  { href: "/templates", labelKey: "templates", icon: FileText },
  { href: "/agents", labelKey: "aiAgents", icon: Bot },
  { href: "/analytics", labelKey: "analytics", icon: BarChart3 },
];

const adminItems: NavItem[] = [
  { href: "/integrations", labelKey: "integrations", icon: Plug },
  { href: "/team", labelKey: "team", icon: UsersRound },
  { href: "/settings", labelKey: "settings", icon: Settings },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function Sidebar({ open = false, onClose }: SidebarProps) {
  const t = useTranslations("Sidebar");
  const pathname = usePathname();
  const { isDemo, state: demoState, exitDemo } = useDemo();
  const { profile, signOut } = useAuth();
  const liveUnread = useTotalUnread(!isDemo);

  const demoUnread = demoState.conversations.reduce(
    (sum, c) => sum + c.unreadCount,
    0,
  );
  const totalUnread = isDemo ? demoUnread : liveUnread;

  const activeCarts = isDemo
    ? demoState.abandonedCarts.filter(
        (c) => c.recoveryStatus === "abandoned" || c.recoveryStatus === "reminded",
      ).length
    : 0;

  useEffect(() => {
    onClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const displayName = isDemo
    ? "Store Owner (Demo)"
    : (profile?.full_name ?? t("defaultUser"));
  const displayEmail = isDemo
    ? "demo@elcolonia.in"
    : (profile?.email ?? "");
  const initial = displayName.charAt(0).toUpperCase() || "E";

  const renderGroup = (items: NavItem[], groupLabel: string) => (
    <div>
      <p className="mb-1.5 px-3 text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {groupLabel}
      </p>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href)) ||
            Boolean(item.matchAlso?.some((alt) => pathname.startsWith(alt)));

          const showUnreadBadge = item.href === "/inbox" && totalUnread > 0;
          const showCartBadge = item.href === "/abandoned-carts" && activeCarts > 0;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors lg:py-1.5",
                  isActive
                    ? "bg-primary-soft text-primary"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                )}
              >
                <item.icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-primary" : "text-muted-foreground",
                  )}
                />
                <span className="flex-1 truncate">
                  {t(item.labelKey as string)}
                </span>
                {showUnreadBadge && (
                  <span
                    aria-label={t("unreadConversations", {
                      count: totalUnread,
                    })}
                    className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold tabular-nums text-primary-foreground"
                  >
                    {totalUnread > 99 ? "99+" : totalUnread}
                  </span>
                )}
                {showCartBadge && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full border border-primary/30 bg-primary-soft px-1.5 text-[10px] font-semibold tabular-nums text-primary">
                    {activeCarts}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <>
      <button
        type="button"
        aria-label={t("closeMenu")}
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-30 bg-background/70 backdrop-blur-sm transition-opacity lg:hidden",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar",
          "transition-transform duration-200 ease-out will-change-transform",
          open ? "translate-x-0" : "-translate-x-full",
          "lg:static lg:z-0 lg:w-60 lg:translate-x-0 lg:transition-none",
        )}
        aria-label={t("primaryNav")}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-4">
          <Link href="/dashboard" className="flex min-w-0 items-center">
            <ElColoniaLogo showSubtitle size="sm" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeMenu")}
            className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
          {renderGroup(commerceItems, "Commerce")}
          {renderGroup(growthItems, "Engagement")}
          {renderGroup(adminItems, "Workspace")}
        </nav>

        <div className="shrink-0 border-t border-sidebar-border p-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-sidebar-accent focus:bg-sidebar-accent focus:outline-none">
              <Avatar className="size-8 shrink-0">
                {!isDemo && profile?.avatar_url ? (
                  <AvatarImage
                    src={profile.avatar_url}
                    alt={displayName}
                  />
                ) : null}
                <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary">
                  {initial}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-foreground">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {displayEmail}
                </p>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              side="top"
              sideOffset={6}
              className="min-w-56 bg-popover text-popover-foreground ring-border"
            >
              <DropdownMenuItem
                render={
                  <Link
                    href="/settings?tab=profile"
                    onClick={onClose}
                    className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
                  />
                }
              >
                <User className="size-4" />
                {t("menuProfile")}
              </DropdownMenuItem>
              <DropdownMenuItem
                render={
                  <Link
                    href="/settings"
                    onClick={onClose}
                    className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
                  />
                }
              >
                <Settings className="size-4" />
                {t("menuSettings")}
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem
                onClick={isDemo ? exitDemo : signOut}
                className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
              >
                <LogOut className="size-4" />
                {isDemo ? "Exit Demo Mode" : t("menuSignOut")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    </>
  );
}
