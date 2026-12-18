"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LogOut, Menu, Settings as SettingsIcon, User } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useDemo } from "@/lib/demo/demo-store";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ModeToggle } from "@/components/layout/mode-toggle";

const pageTitles: Record<string, string> = {
  "/dashboard": "dashboard",
  "/inbox": "inbox",
  "/notifications": "notifications",
  "/customers": "customers",
  "/contacts": "contacts",
  "/orders": "orders",
  "/products": "products",
  "/abandoned-carts": "abandonedCarts",
  "/campaigns": "campaigns",
  "/broadcasts": "broadcasts",
  "/pipelines": "pipelines",
  "/automations": "automations",
  "/templates": "templates",
  "/agents": "aiAgents",
  "/analytics": "analytics",
  "/integrations": "integrations",
  "/team": "team",
  "/settings": "settings",
};

function getPageTitleKey(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname];
  const match = Object.entries(pageTitles).find(([path]) =>
    pathname.startsWith(path),
  );
  return match ? match[1] : "dashboard";
}

interface HeaderProps {
  onOpenSidebar?: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  const t = useTranslations("Header");
  const pathname = usePathname();
  const { isDemo, exitDemo } = useDemo();
  const { profile, signOut } = useAuth();
  const titleKey = getPageTitleKey(pathname);

  const displayName = isDemo
    ? "Store Owner (Demo)"
    : (profile?.full_name ?? t("defaultUser"));
  const displayEmail = isDemo
    ? "demo@elcolonia.in"
    : (profile?.email ?? "");
  const initial = displayName.charAt(0).toUpperCase() || "E";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label={t("openMenu")}
          className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-[17px] font-semibold tracking-tight text-foreground">
          {t(titleKey as string)}
        </h1>
        {isDemo && (
          <span className="hidden rounded-full border border-primary/30 bg-primary-soft px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-primary uppercase sm:inline-flex">
            Demo Data
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        <ModeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex items-center gap-2 rounded-md px-1 py-1 transition-colors hover:bg-muted/70 focus:bg-muted/70 focus:outline-none sm:gap-2.5 sm:pl-1 sm:pr-2.5"
            aria-label={t("openAccountMenu")}
          >
            <Avatar className="size-8">
              {!isDemo && profile?.avatar_url ? (
                <AvatarImage src={profile.avatar_url} alt={displayName} />
              ) : null}
              <AvatarFallback className="bg-primary-soft text-xs font-semibold text-primary">
                {initial}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-sm font-medium text-foreground sm:inline">
              {displayName}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="min-w-56 bg-popover text-popover-foreground ring-border"
          >
            <div className="px-2 py-1.5">
              <p className="truncate text-sm font-medium text-foreground">
                {displayName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {displayEmail}
              </p>
            </div>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem
              render={
                <Link
                  href="/settings?tab=profile"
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
                  className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
                />
              }
            >
              <SettingsIcon className="size-4" />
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
    </header>
  );
}
