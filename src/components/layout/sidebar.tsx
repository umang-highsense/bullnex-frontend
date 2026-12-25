"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { ChevronDown, ChevronsLeft, LogOut, Search, X } from "lucide-react";
import { signOut, useAuthUser, useIsClient } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { isActivePath, navItems, navSections, type NavItem } from "./nav-config";
import { useSidebar } from "./sidebar-context";
import { ThemeToggle } from "./theme-toggle";
import { Tooltip } from "@/components/ui/tooltip";

interface Flyout {
  item: NavItem;
  top: number;
  /** The rail button that opened it (focus returns here). */
  anchor: HTMLElement;
}

export function Sidebar() {
  const pathname = usePathname();
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  const user = useAuthUser();
  const isClient = useIsClient();

  const activeGroup = navItems.find((n) => n.children?.some((c) => isActivePath(pathname, c.href)))?.name;
  const [openGroup, setOpenGroup] = useState<string | undefined>(activeGroup);
  const [query, setQuery] = useState("");
  const [flyout, setFlyout] = useState<Flyout | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const flyoutRef = useRef<HTMLDivElement>(null);

  // Follow navigation: open the group of the current page (adjusting state during render).
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpenGroup(activeGroup);
    setFlyout(null);
  }

  // On the desktop rail the labels are hidden; on mobile the drawer is always full width.
  const rail = collapsed && !mobileOpen;

  const closeOnLink = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("a")) {
      setMobileOpen(false);
      setQuery("");
    }
  };

  const showFlyout = (item: NavItem, el: HTMLElement) => {
    window.clearTimeout(hideTimer.current);
    setFlyout({ item, top: el.getBoundingClientRect().top, anchor: el });
  };
  const hideFlyout = () => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setFlyout(null), 160);
  };
  /** Keyboard: open the flyout and move focus into its first link. */
  const openFlyoutWithKeyboard = (item: NavItem, el: HTMLElement) => {
    showFlyout(item, el);
    window.requestAnimationFrame(() => flyoutRef.current?.querySelector<HTMLElement>("a")?.focus());
  };
  const closeFlyoutToAnchor = () => {
    const anchor = flyout?.anchor;
    setFlyout(null);
    anchor?.focus();
  };
  // Arrow keys inside the flyout; Esc / ← go back to the rail icon.
  const onFlyoutKeyDown = (e: React.KeyboardEvent) => {
    const links = Array.from(flyoutRef.current?.querySelectorAll<HTMLElement>("a") ?? []);
    const i = links.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      links[(i + 1) % links.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      links[(i - 1 + links.length) % links.length]?.focus();
    } else if (e.key === "Escape" || e.key === "ArrowLeft") {
      e.preventDefault();
      closeFlyoutToAnchor();
    } else if (e.key === "Tab") {
      e.preventDefault();
      closeFlyoutToAnchor();
    }
  };

  // Quick find: flat list of matching pages.
  const q = query.trim().toLowerCase();
  const results = q
    ? navItems.flatMap((item) =>
        item.href
          ? item.name.toLowerCase().includes(q)
            ? [{ name: item.name, href: item.href, group: "", icon: item.icon }]
            : []
          : (item.children ?? [])
              .filter((c) => c.name.toLowerCase().includes(q) || item.name.toLowerCase().includes(q))
              .map((c) => ({ ...c, group: item.name, icon: item.icon })),
      )
    : [];

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-overlay backdrop-blur-sm transition-opacity duration-300 lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setMobileOpen(false)}
        aria-hidden
      />

      <aside
        className={cn(
          "app-sidebar fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-line bg-surface lg:w-[var(--sidebar-w)]",
          "transition-[transform,width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          mobileOpen ? "translate-x-0 shadow-pop" : "-translate-x-full lg:translate-x-0",
        )}
        aria-label="Main navigation"
      >
        {/* Brand */}
        <div className={cn("flex h-16 shrink-0 items-center gap-2 px-5", rail && "lg:justify-center lg:px-0")}>
          <Link href="/" aria-label="Bullnex home" className="min-w-0">
            <Logo collapsed={rail} />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="ml-auto rounded-lg p-1.5 text-muted transition-colors hover:bg-subtle hover:text-fg lg:hidden"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Desktop collapse handle on the edge */}
        <div className="absolute -right-3 top-[22px] z-10 hidden lg:block">
          <Tooltip content={collapsed ? "Expand sidebar" : "Collapse sidebar"} side="right">
            <button
              type="button"
              onClick={toggleCollapsed}
              className="flex size-6 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-card transition-all duration-200 hover:scale-110 hover:text-primary"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <ChevronsLeft className={cn("size-3.5 transition-transform duration-300", collapsed && "rotate-180")} />
            </button>
          </Tooltip>
        </div>

        {/* Quick find */}
        {!rail && (
          <div className="px-4 pb-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a page..."
                className="h-9 w-full rounded-lg border border-line bg-subtle/70 pl-9 pr-8 text-sm text-fg placeholder:text-faint transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-4 focus:ring-ring"
                aria-label="Find a page"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:text-fg"
                  aria-label="Clear search"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-2" onClick={closeOnLink}>
          {q ? (
            <ul key="results" className="animate-fade-in space-y-0.5">
              {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No pages match “{query}”</li>}
              {results.map((r) => {
                const Icon = r.icon;
                const active = isActivePath(pathname, r.href);
                return (
                  <li key={r.href}>
                    <Link
                      href={r.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                        active ? "bg-primary-soft text-primary" : "text-fg hover:bg-subtle",
                      )}
                    >
                      <Icon className="size-4 shrink-0 text-muted" />
                      <span className="min-w-0 flex-1 truncate">{r.name}</span>
                      {r.group && <span className="shrink-0 text-xs text-faint">{r.group}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            navSections.map((section) => (
              <div key={section.title} className="mb-3 last:mb-0">
                {rail ? (
                  <div className="mx-auto mb-2 mt-1 h-px w-8 bg-line first:hidden" />
                ) : (
                  <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">{section.title}</p>
                )}
                <ul className="space-y-0.5">
                  {section.items.map((item) => (
                    <SidebarItem
                      key={item.name}
                      item={item}
                      pathname={pathname}
                      rail={rail}
                      open={openGroup === item.name}
                      onToggle={() => setOpenGroup((g) => (g === item.name ? undefined : item.name))}
                      onHover={showFlyout}
                      onLeave={hideFlyout}
                      onKeyboardOpen={openFlyoutWithKeyboard}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}
        </nav>

        {/* Profile */}
        <div className="shrink-0 border-t border-line p-3">
          <div className={cn("flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-subtle", rail && "lg:justify-center lg:p-1")}>
            <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563eb] to-[#06b6d4] text-sm font-semibold text-white">
              {(user?.role_name ?? user?.account_code ?? "?").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
              <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-success" />
            </span>
            {!rail && (
              <>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-semibold text-fg">{!isClient ? "…" : (user?.role_name ?? "Not signed in")}</p>
                  <p className="truncate text-xs text-muted">{!isClient ? "…" : (user?.account_code ?? "—")}</p>
                </div>
                <ThemeToggle className="size-8 border-0" />
                <Tooltip content="Sign out">
                  <Link
                    href="/sign-in"
                    onClick={signOut}
                    className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    aria-label="Sign out"
                  >
                    <LogOut className="size-4" />
                  </Link>
                </Tooltip>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Rail flyout (fixed, so the scrolling nav can't clip it). Hover or keyboard (Enter / →). */}
      {rail && flyout?.item.children && (
        <div
          ref={flyoutRef}
          role="menu"
          aria-label={flyout.item.name}
          className="fixed left-[84px] z-[60] hidden origin-left animate-pop-in lg:block"
          style={{ top: flyout.top - 6 }}
          onMouseEnter={() => window.clearTimeout(hideTimer.current)}
          onMouseLeave={hideFlyout}
          onKeyDown={onFlyoutKeyDown}
          onClick={closeOnLink}
        >
          <div className="min-w-56 rounded-xl border border-line bg-surface p-1.5 shadow-pop">
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-1.5">
              <flyout.item.icon className="size-4 text-primary" />
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{flyout.item.name}</p>
            </div>
            <div className="relative ml-3.5 border-l border-line pl-2">
              {flyout.item.children.map((c) => {
                const active = isActivePath(pathname, c.href);
                return (
                  <Link
                    key={c.href}
                    href={c.href}
                    role="menuitem"
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative block rounded-md px-2.5 py-1.5 text-sm outline-none transition-all duration-150 focus-visible:bg-subtle focus-visible:text-fg",
                      active ? "font-semibold text-primary" : "text-muted hover:translate-x-0.5 hover:bg-subtle hover:text-fg",
                    )}
                  >
                    {active && <span className="absolute -left-[9.5px] inset-y-1.5 w-0.5 rounded-full bg-primary" />}
                    {c.name}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SidebarItem({
  item,
  pathname,
  rail,
  open,
  onToggle,
  onHover,
  onLeave,
  onKeyboardOpen,
}: {
  item: NavItem;
  pathname: string;
  rail: boolean;
  open: boolean;
  onToggle: () => void;
  onHover: (item: NavItem, el: HTMLElement) => void;
  onLeave: () => void;
  onKeyboardOpen: (item: NavItem, el: HTMLElement) => void;
}) {
  const Icon = item.icon;
  const groupActive = !!item.children?.some((c) => isActivePath(pathname, c.href));
  const active = item.href ? isActivePath(pathname, item.href) : groupActive;

  /*
   * States (never colour alone):
   *  default: muted text, plain icon
   *  hover:   subtle background, full-contrast text and icon
   *  active:  accent bar + tinted icon tile + semibold text + soft fading background
   */
  const row = cn(
    "group relative flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-all duration-200",
    rail && "lg:justify-center lg:px-0",
    active
      ? "bg-gradient-to-r from-primary-soft to-transparent font-semibold text-fg"
      : "font-medium text-muted hover:bg-subtle hover:text-fg",
  );

  const iconBox = (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200",
        active
          ? "bg-primary-soft text-primary ring-1 ring-inset ring-primary/25"
          : "text-muted group-hover:bg-surface group-hover:text-fg group-hover:shadow-card",
      )}
    >
      <Icon className={cn("size-[18px] transition-transform duration-200", !active && "group-hover:scale-110")} strokeWidth={active ? 2.25 : 1.9} />
    </span>
  );

  // Accent bar on the sidebar's left edge.
  const accent = (
    <span
      aria-hidden
      className={cn(
        "absolute -left-3 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-primary transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
        active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0",
      )}
    />
  );

  if (item.href) {
    const link = (
      <Link href={item.href} className={row} aria-current={active ? "page" : undefined} aria-label={rail ? item.name : undefined}>
        {accent}
        {iconBox}
        {!rail && <span className="truncate">{item.name}</span>}
      </Link>
    );
    return (
      <li>
        {rail ? (
          <Tooltip content={item.name} side="right" delay={80} triggerClassName="flex w-full">
            {link}
          </Tooltip>
        ) : (
          link
        )}
      </li>
    );
  }

  if (rail) {
    return (
      <li>
        <button
          type="button"
          className={row}
          aria-label={item.name}
          aria-haspopup="menu"
          onMouseEnter={(e) => onHover(item, e.currentTarget)}
          onMouseLeave={onLeave}
          onClick={(e) => onKeyboardOpen(item, e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              onKeyboardOpen(item, e.currentTarget);
            }
          }}
        >
          {accent}
          {iconBox}
          {groupActive && <span aria-hidden className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />}
        </button>
      </li>
    );
  }

  return (
    <li>
      <button type="button" onClick={onToggle} className={row} aria-expanded={open}>
        {accent}
        {iconBox}
        <span className="truncate">{item.name}</span>
        <ChevronDown
          className={cn(
            "ml-auto size-4 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            open && "rotate-180",
            groupActive ? "text-primary" : "text-faint",
          )}
        />
      </button>
      <div className="reveal" data-open={open}>
        <div>
          {/* Guide line ties children to the parent; the active child lights its segment. */}
          <ul className={cn("relative my-1 ml-[23px] space-y-0.5 border-l pl-3", groupActive ? "border-primary/25" : "border-line")}>
            {item.children?.map((c, i) => {
              const childActive = isActivePath(pathname, c.href);
              return (
                <li
                  key={c.href}
                  className={cn("relative", open && "animate-rise-in")}
                  style={open ? { animationDelay: `${i * 18}ms` } : undefined}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute -left-[13.5px] inset-y-1 w-[2px] rounded-full bg-primary transition-all duration-300",
                      childActive ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0",
                    )}
                  />
                  <Link
                    href={c.href}
                    tabIndex={open ? undefined : -1}
                    aria-current={childActive ? "page" : undefined}
                    className={cn(
                      "block truncate rounded-md px-2.5 py-1.5 text-[13px] transition-all duration-200",
                      childActive
                        ? "font-semibold text-primary"
                        : "text-muted hover:translate-x-0.5 hover:bg-subtle hover:text-fg",
                    )}
                  >
                    {c.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </li>
  );
}
