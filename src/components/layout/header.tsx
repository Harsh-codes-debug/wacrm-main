"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShoppingBag,
  ShoppingCart,
  User,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useDemo } from "@/lib/demo/demo-store";
import { computeNeedsAttention } from "@/lib/demo/metrics";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ModeToggle } from "@/components/layout/mode-toggle";

interface BreadcrumbMeta {
  group: string;
  label: string;
}

const routeBreadcrumbs: Record<string, BreadcrumbMeta> = {
  "/dashboard": { group: "Workspace", label: "Overview" },
  "/inbox": { group: "Workspace", label: "Inbox" },
  "/notifications": { group: "Workspace", label: "Notifications" },
  "/orders": { group: "Commerce", label: "Orders" },
  "/customers": { group: "Commerce", label: "Customers" },
  "/contacts": { group: "Commerce", label: "Customers" },
  "/products": { group: "Commerce", label: "Products" },
  "/abandoned-carts": { group: "Commerce", label: "Abandoned Carts" },
  "/pipelines": { group: "Commerce", label: "Orders Pipeline" },
  "/campaigns": { group: "Marketing", label: "Campaigns" },
  "/broadcasts": { group: "Marketing", label: "Campaigns" },
  "/automations": { group: "Marketing", label: "Automations" },
  "/flows": { group: "Marketing", label: "Automations" },
  "/templates": { group: "Marketing", label: "Templates" },
  "/analytics": { group: "Management", label: "Analytics" },
  "/agents": { group: "Management", label: "AI Assistant" },
  "/integrations": { group: "Management", label: "Integrations" },
  "/team": { group: "Management", label: "Team" },
  "/settings": { group: "Management", label: "Settings" },
};

const searchablePages = [
  { href: "/dashboard", label: "Overview", group: "Workspace" },
  { href: "/inbox", label: "Inbox", group: "Workspace" },
  { href: "/orders", label: "Orders", group: "Commerce" },
  { href: "/customers", label: "Customers", group: "Commerce" },
  { href: "/products", label: "Products", group: "Commerce" },
  { href: "/abandoned-carts", label: "Abandoned Carts", group: "Commerce" },
  { href: "/campaigns", label: "Campaigns", group: "Marketing" },
  { href: "/automations", label: "Automations", group: "Marketing" },
  { href: "/templates", label: "Templates", group: "Marketing" },
  { href: "/analytics", label: "Analytics", group: "Management" },
  { href: "/agents", label: "AI Assistant", group: "Management" },
  { href: "/integrations", label: "Integrations", group: "Management" },
  { href: "/team", label: "Team", group: "Management" },
  { href: "/settings", label: "Settings", group: "Management" },
];

function getBreadcrumb(pathname: string): BreadcrumbMeta {
  if (routeBreadcrumbs[pathname]) return routeBreadcrumbs[pathname];
  const match = Object.entries(routeBreadcrumbs).find(([path]) =>
    pathname.startsWith(path),
  );
  return match ? match[1] : { group: "Workspace", label: "Overview" };
}

interface HeaderProps {
  onOpenSidebar?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  const t = useTranslations("Header");
  const pathname = usePathname();
  const router = useRouter();
  const { isDemo, state: demoState, exitDemo } = useDemo();
  const { profile, signOut } = useAuth();
  const crumb = getBreadcrumb(pathname);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => inputRef.current?.focus(), 20);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const attention = useMemo(
    () => (isDemo ? computeNeedsAttention(demoState) : null),
    [isDemo, demoState],
  );
  const totalAlerts = attention
    ? attention.unreadMessages +
      attention.ordersAwaitingFulfilment +
      attention.abandonedCarts +
      attention.failedAutomations
    : 0;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = searchablePages
      .filter(
        (p) =>
          !q ||
          p.label.toLowerCase().includes(q) ||
          p.group.toLowerCase().includes(q),
      )
      .slice(0, q ? 4 : 6);

    if (!isDemo || !q) {
      return { pages, orders: [], customers: [], products: [] };
    }

    const orders = demoState.orders
      .filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q),
      )
      .slice(0, 4);
    const customers = demoState.customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q),
      )
      .slice(0, 4);
    const products = demoState.products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      )
      .slice(0, 3);

    return { pages, orders, customers, products };
  }, [isDemo, demoState, query]);

  const navigate = (href: string) => {
    setSearchOpen(false);
    setQuery("");
    router.push(href);
  };

  const displayName = isDemo
    ? "Demo Admin"
    : (profile?.full_name ?? t("defaultUser"));
  const displayEmail = isDemo
    ? "demo@elcolonia.in"
    : (profile?.email ?? "");
  const initial = displayName.charAt(0).toUpperCase() || "E";

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label={t("openMenu")}
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <span className="hidden text-muted-foreground sm:inline">
            {crumb.group}
          </span>
          <ChevronRight className="hidden h-3.5 w-3.5 text-muted-foreground/60 sm:inline" />
          <span className="truncate font-medium text-foreground">
            {crumb.label}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-1.5">
        <Popover open={searchOpen} onOpenChange={setSearchOpen}>
          <PopoverTrigger
            aria-label="Global search"
            className="flex h-8 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-[12.5px] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground sm:w-56"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden flex-1 text-left sm:inline">Search…</span>
            <kbd className="hidden rounded border border-border bg-card px-1 text-[10px] font-medium text-muted-foreground sm:inline">
              Ctrl K
            </kbd>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0 sm:w-96">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search orders, customers, products, pages…"
                className="w-full bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                autoFocus
              />
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5 text-[13px]">
              {searchResults.pages.length > 0 && (
                <div className="mb-1">
                  <p className="px-2 py-1 text-[11px] font-medium text-muted-foreground">
                    Pages
                  </p>
                  {searchResults.pages.map((p) => (
                    <button
                      key={p.href}
                      type="button"
                      onClick={() => navigate(p.href)}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-muted"
                    >
                      <span className="text-foreground">{p.label}</span>
                      <span className="text-[11px] text-muted-foreground">{p.group}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.orders.length > 0 && (
                <div className="mb-1">
                  <p className="px-2 py-1 text-[11px] font-medium text-muted-foreground">
                    Orders
                  </p>
                  {searchResults.orders.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => navigate(`/orders?q=${encodeURIComponent(o.orderNumber)}`)}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-muted"
                    >
                      <span className="font-medium text-foreground">{o.orderNumber}</span>
                      <span className="truncate text-[11px] text-muted-foreground">{o.customerName}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.customers.length > 0 && (
                <div className="mb-1">
                  <p className="px-2 py-1 text-[11px] font-medium text-muted-foreground">
                    Customers
                  </p>
                  {searchResults.customers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => navigate(`/customers?q=${encodeURIComponent(c.name)}`)}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-muted"
                    >
                      <span className="text-foreground">{c.name}</span>
                      <span className="text-[11px] text-muted-foreground">{c.phone}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.products.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[11px] font-medium text-muted-foreground">
                    Products
                  </p>
                  {searchResults.products.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(`/products?q=${encodeURIComponent(p.sku)}`)}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-muted"
                    >
                      <span className="truncate text-foreground">{p.name}</span>
                      <span className="ml-2 text-[11px] text-muted-foreground">{p.sku}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.pages.length === 0 &&
                searchResults.orders.length === 0 &&
                searchResults.customers.length === 0 &&
                searchResults.products.length === 0 && (
                  <p className="px-2 py-6 text-center text-[12px] text-muted-foreground">
                    No matching results for “{query}”.
                  </p>
                )}
            </div>
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger
            aria-label="Notifications"
            className="relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Bell className="h-4 w-4" />
            {totalAlerts > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-status-critical" />
            )}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-0">
            <div className="border-b border-border px-3 py-2">
              <p className="text-[13px] font-medium text-foreground">Needs attention</p>
            </div>
            {attention ? (
              <div className="divide-y divide-border text-[13px]">
                <Link
                  href="/inbox?filter=unread"
                  className="flex items-center justify-between px-3 py-2.5 hover:bg-muted/60"
                >
                  <span className="flex items-center gap-2 text-foreground">
                    <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                    Unread messages
                  </span>
                  <span className="tabular-nums text-[12px] font-medium text-foreground">
                    {attention.unreadMessages}
                  </span>
                </Link>
                <Link
                  href="/orders?status=awaiting"
                  className="flex items-center justify-between px-3 py-2.5 hover:bg-muted/60"
                >
                  <span className="flex items-center gap-2 text-foreground">
                    <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground" />
                    Awaiting fulfilment
                  </span>
                  <span className="tabular-nums text-[12px] font-medium text-foreground">
                    {attention.ordersAwaitingFulfilment}
                  </span>
                </Link>
                <Link
                  href="/abandoned-carts"
                  className="flex items-center justify-between px-3 py-2.5 hover:bg-muted/60"
                >
                  <span className="flex items-center gap-2 text-foreground">
                    <ShoppingCart className="h-3.5 w-3.5 text-muted-foreground" />
                    Abandoned carts
                  </span>
                  <span className="tabular-nums text-[12px] font-medium text-foreground">
                    {attention.abandonedCarts}
                  </span>
                </Link>
                <Link
                  href="/automations?filter=failed"
                  className="flex items-center justify-between px-3 py-2.5 hover:bg-muted/60"
                >
                  <span className="flex items-center gap-2 text-foreground">
                    <AlertTriangle className="h-3.5 w-3.5 text-status-warning" />
                    Failed automations
                  </span>
                  <span className="tabular-nums text-[12px] font-medium text-foreground">
                    {attention.failedAutomations}
                  </span>
                </Link>
              </div>
            ) : (
              <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">
                <Link href="/notifications" className="underline underline-offset-2 hover:text-foreground">
                  View notification center
                </Link>
              </div>
            )}
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Quick actions"
            className="flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden md:inline">New</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={6} className="min-w-44">
            <DropdownMenuItem render={<Link href="/orders?new=1" />}>
              <ShoppingBag className="size-4" />
              New order
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/customers?new=1" />}>
              <Users className="size-4" />
              Add customer
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/campaigns?new=1" />}>
              <Megaphone className="size-4" />
              Create campaign
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/products?new=1" />}>
              <Package className="size-4" />
              Add product
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <ModeToggle className="h-8 w-8" />

        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex h-8 items-center gap-2 rounded-md px-1 transition-colors hover:bg-muted focus:outline-none"
            aria-label={t("openAccountMenu")}
          >
            <Avatar className="size-7">
              {!isDemo && profile?.avatar_url ? (
                <AvatarImage src={profile.avatar_url} alt={displayName} />
              ) : null}
              <AvatarFallback className="bg-muted text-[11px] font-semibold text-foreground">
                {initial}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={6} className="min-w-52">
            <div className="px-2 py-1.5">
              <p className="truncate text-[13px] font-medium text-foreground">
                {displayName}
              </p>
              <p className="truncate text-[12px] text-muted-foreground">
                {displayEmail}
              </p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/settings?tab=profile" />}>
              <User className="size-4" />
              {t("menuProfile")}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/settings" />}>
              <SettingsIcon className="size-4" />
              {t("menuSettings")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={isDemo ? exitDemo : signOut}>
              <LogOut className="size-4" />
              {isDemo ? "Exit demo mode" : t("menuSignOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
