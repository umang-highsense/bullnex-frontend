"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  KeyRound,
  LogOut,
  Menu,
  Palette,
  Search,
  Siren,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useClickOutside } from "@/components/ui/select";
import { ThemeToggle } from "./theme-toggle";
import { useSidebar } from "./sidebar-context";
import { Tooltip } from "@/components/ui/tooltip";
import { useViewer } from "@/components/providers/viewer-provider";
import { useToast } from "@/components/providers/toast-provider";
import { VIEWER_ROLES } from "@/lib/mock/users";

const notifications = [
  { id: 1, title: "MTM alert: client C-1042 reached 80% loss", time: "2 min ago", unread: true },
  { id: 2, title: "NIFTY expiry rolled over to next series", time: "1 hour ago", unread: true },
  { id: 3, title: "Holiday added: MCX closed on 25 Dec", time: "Yesterday", unread: false },
];

export function Header() {
  const { setMobileOpen } = useSidebar();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur-md sm:px-6">
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="flex size-10 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-fg lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </button>

      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
        <input
          type="search"
          placeholder="Search clients, scripts, reports..."
          className="h-10 w-full rounded-lg border border-line bg-subtle/60 pl-9 pr-3 text-sm text-fg placeholder:text-faint focus:border-primary focus:bg-surface focus:outline-none focus:ring-4 focus:ring-ring"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="hidden items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-xs font-medium text-success sm:inline-flex">
          <span className="size-1.5 animate-pulse rounded-full bg-current" />
          Market Open
        </span>
        <ThemeToggle />
        <Notifications />
        <UserMenu />
      </div>
    </header>
  );
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false));
  const unread = notifications.filter((n) => n.unread).length;
  return (
    <div ref={ref} className="relative">
      <Tooltip content="Notifications" side="bottom">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative flex size-10 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:bg-subtle hover:text-fg"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-danger ring-2 ring-surface" />}
      </button>
      </Tooltip>
      {open && (
        <div className="fixed inset-x-4 top-[4.5rem] z-50 animate-pop-in origin-top-right rounded-xl border border-line bg-surface shadow-pop sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-fg">Notifications</p>
            <span className="text-xs text-muted">{unread} unread</span>
          </div>
          <ul className="max-h-80 divide-y divide-line overflow-y-auto">
            {notifications.map((n) => (
              <li key={n.id} className="flex gap-3 px-4 py-3 hover:bg-subtle/60">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Siren className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className={cn("text-sm", n.unread ? "font-medium text-fg" : "text-muted")}>{n.title}</p>
                  <p className="mt-0.5 text-xs text-faint">{n.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { viewer, setRole } = useViewer();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const initials = viewer.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false));
  const links = [
    { name: "Change Password", href: "/change-password", icon: KeyRound },
    { name: "Alert Setting", href: "/alert-seeting", icon: Bell },
    { name: "Appearance Settings", href: "/appearance-settings", icon: Palette },
  ];
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors hover:bg-subtle"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-fg">
          {initials}
        </span>
        <span className="hidden text-left leading-tight md:block">
          <span className="block text-sm font-medium text-fg">{viewer.name}</span>
          <span className="block text-xs text-muted">
            {viewer.loginId} · {viewer.role}
          </span>
        </span>
        <ChevronDown className="hidden size-4 text-muted md:block" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 origin-top-right animate-pop-in rounded-xl border border-line bg-surface p-1 shadow-pop">
          <div className="border-b border-line px-3 py-2.5 md:hidden">
            <p className="text-sm font-medium text-fg">{viewer.name}</p>
            <p className="text-xs text-muted">
              {viewer.loginId} · {viewer.role}
            </p>
          </div>
          <div role="group" aria-label="View as (demo)" className="border-b border-line pb-1">
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-faint">View as (demo)</p>
            {VIEWER_ROLES.map((r) => {
              const active = viewer.role === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    setOpen(false);
                    if (active) return;
                    setRole(r);
                    toast({ title: `Viewing as ${r}`, description: "Lists and reports now show this login's downline", tone: "info" });
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-subtle",
                    active ? "font-medium text-primary" : "text-fg",
                  )}
                >
                  {r}
                  {active && <Check className="size-4" />}
                </button>
              );
            })}
          </div>
          {links.map(({ name, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-fg hover:bg-subtle"
            >
              <Icon className="size-4 text-muted" />
              {name}
            </Link>
          ))}
          <div className="my-1 h-px bg-line" />
          <Link
            href="/loginIn"
            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-danger hover:bg-danger-soft"
          >
            <LogOut className="size-4" />
            Sign out
          </Link>
        </div>
      )}
    </div>
  );
}
