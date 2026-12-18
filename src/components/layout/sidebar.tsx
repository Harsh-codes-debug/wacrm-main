"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useDemo } from "@/lib/demo/demo-store";
import { useTheme } from "@/hooks/use-theme";
import { useTotalUnread } from "@/hooks/use-total-unread";
import {
  BarChart3,
  Bot,
  ChevronsUpDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Sun,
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
  label: string;
  icon: typeof LayoutDashboard;
  matchAlso?: string[];
}

const navGroups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/inbox", label: "Inbox", icon: MessageSquare },
    ],
  },
  {
    label: "Commerce",
    items: [
      { href: "/orders", label: "Orders", icon: ShoppingBag },
      {
        href: "/customers",
        label: "Customers",
        icon: Users,
        matchAlso: ["/contacts"],
      },
      { href: "/products", label: "Products", icon: Package },
      { href: "/abandoned-carts", label: "Abandoned Carts", icon: ShoppingCart },
    ],
  },
  {
    label: "Marketing",
    items: [
      {
        href: "/campaigns",
        label: "Campaigns",
        icon: Megaphone,
        matchAlso: ["/broadcasts"],
      },
      {
        href: "/automations",
        label: "Automations",
        icon: Zap,
        matchAlso: ["/flows"],
      },
      { href: "/templates", label: "Templates", icon: FileText },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/agents", label: "AI Assistant", icon: Bot },
      { href: "/integrations", label: "Integrations", icon: Plug },
      { href: "/team", label: "Team", icon: UsersRound },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  open = false,
  onClose,
  collapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const t = useTranslations("Sidebar");
  const pathname = usePathname();
  const { isDemo, state: demoState, exitDemo } = useDemo();
  const { profile, signOut } = useAuth();
  const { mode, toggleMode } = useTheme();
  const liveUnread = useTotalUnread(!isDemo);

  const demoUnread = demoState.conversations.reduce(
    (sum, c) => sum + c.unreadCount,
    0,
  );
  const totalUnread = isDemo ? demoUnread : liveUnread;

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
    ? demoState.settings.businessName
    : (profile?.full_name ?? t("defaultUser"));
  const displayEmail = isDemo
    ? "demo@elcolonia.in"
    : (profile?.email ?? "");
  const initial = displayName.charAt(0).toUpperCase() || "E";

  return (
    <>
      <button
        type="button"
        aria-label={t("closeMenu")}
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-30 bg-black/40 transition-opacity lg:hidden",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-full w-[232px] flex-col border-r border-sidebar-border bg-sidebar",
          "transition-transform duration-200 ease-out will-change-transform",
          open ? "translate-x-0" : "-translate-x-full",
          "lg:static lg:z-0 lg:translate-x-0 lg:transition-[width] lg:duration-150",
          collapsed ? "lg:w-[64px]" : "lg:w-[232px]",
        )}
        aria-label={t("primaryNav")}
      >
        <div
          className={cn(
            "flex h-12 shrink-0 items-center border-b border-sidebar-border",
            collapsed ? "justify-center px-2 lg:px-2" : "justify-between px-3.5",
          )}
        >
          <Link
            href="/dashboard"
            className="flex min-w-0 items-center"
            title="El Colonia CRM"
          >
            <ElColoniaLogo collapsed={collapsed} size="sm" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeMenu")}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-2.5 py-3">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p
                className={cn(
                  "mb-1 px-2 text-[11px] font-medium text-muted-foreground",
                  collapsed && "lg:hidden",
                )}
              >
                {group.label}
              </p>
              {collapsed && (
                <div className="mx-auto mb-1.5 hidden h-px w-6 bg-sidebar-border lg:block" />
              )}
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(item.href)) ||
                    Boolean(
                      item.matchAlso?.some((alt) => pathname.startsWith(alt)),
                    );

                  const showUnread = item.href === "/inbox" && totalUnread > 0;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "relative flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13.5px] transition-colors",
                          collapsed && "lg:justify-center lg:px-0 lg:py-2",
                          isActive
                            ? "bg-sidebar-accent font-medium text-foreground"
                            : "font-normal text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
                        )}
                      >
                        <item.icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive
                              ? "text-foreground"
                              : "text-muted-foreground",
                          )}
                          strokeWidth={isActive ? 2 : 1.75}
                        />
                        <span
                          className={cn(
                            "flex-1 truncate",
                            collapsed && "lg:hidden",
                          )}
                        >
                          {item.label}
                        </span>
                        {showUnread && !collapsed && (
                          <span
                            aria-label={t("unreadConversations", {
                              count: totalUnread,
                            })}
                            className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-whatsapp px-1 text-[10px] font-semibold tabular-nums text-white"
                          >
                            {totalUnread > 99 ? "99+" : totalUnread}
                          </span>
                        )}
                        {showUnread && collapsed && (
                          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-whatsapp lg:block" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-sidebar-border p-2.5">
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "mb-1.5 hidden w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12px] text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground lg:flex",
                collapsed && "justify-center px-0",
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4 shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4 shrink-0" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent focus:outline-none",
                collapsed && "lg:justify-center lg:px-0",
              )}
            >
              <Avatar className="size-7 shrink-0">
                {!isDemo && profile?.avatar_url ? (
                  <AvatarImage src={profile.avatar_url} alt={displayName} />
                ) : null}
                <AvatarFallback className="bg-muted text-[11px] font-semibold text-foreground">
                  {initial}
                </AvatarFallback>
              </Avatar>
              <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
                <p className="truncate text-[13px] font-medium leading-tight text-foreground">
                  {displayName}
                </p>
                <p className="truncate text-[11px] leading-tight text-muted-foreground">
                  {displayEmail}
                </p>
              </div>
              <ChevronsUpDown
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-muted-foreground",
                  collapsed && "lg:hidden",
                )}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              side="top"
              sideOffset={6}
              className="min-w-52 bg-popover text-popover-foreground ring-border"
            >
              <DropdownMenuItem
                render={
                  <Link href="/settings?tab=profile" onClick={onClose} />
                }
              >
                <User className="size-4" />
                {t("menuProfile")}
              </DropdownMenuItem>
              <DropdownMenuItem
                render={<Link href="/settings" onClick={onClose} />}
              >
                <Settings className="size-4" />
                {t("menuSettings")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleMode}>
                {mode === "dark" ? (
                  <Sun className="size-4" />
                ) : (
                  <Moon className="size-4" />
                )}
                {mode === "dark" ? "Light mode" : "Dark mode"}
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem onClick={isDemo ? exitDemo : signOut}>
                <LogOut className="size-4" />
                {isDemo ? "Exit demo mode" : t("menuSignOut")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    </>
  );
}
