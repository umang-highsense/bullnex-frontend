"use client";

import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Header } from "./header";
import { Sidebar } from "./sidebar";
import { TickerBar } from "./ticker-bar";
import { SidebarProvider } from "./sidebar-context";

/** Page-level initial focus: the field marked data-autofocus (desktop only). */
function FocusOnNavigate() {
  const pathname = usePathname();
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const t = window.setTimeout(() => {
      document.querySelector<HTMLElement>("#main [data-autofocus]")?.focus({ preventScroll: true });
    }, 50);
    return () => window.clearTimeout(t);
  }, [pathname]);
  return null;
}

/** Same-size frame shown while the sidebar streams in on request-time routes ([id] pages). */
function SidebarPlaceholder() {
  return <div aria-hidden className="app-sidebar fixed inset-y-0 left-0 z-50 hidden w-[var(--sidebar-w)] border-r border-line bg-surface lg:block" />;
}

function ShellContent({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only z-[100] rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg shadow-pop focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      {/* usePathname() is request-time data on dynamic routes, so these stream inside Suspense. */}
      <Suspense fallback={<SidebarPlaceholder />}>
        <Sidebar />
      </Suspense>
      <Suspense fallback={null}>
        <FocusOnNavigate />
      </Suspense>
      {/* Left padding comes from the saved layout (CSS vars on <html>), so it is right before hydration. */}
      <div className="transition-[padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:pl-[var(--shell-pl)]">
        <Header />
        <TickerBar />
        <main id="main" tabIndex={-1} className="app-main mx-auto w-full max-w-[1600px] px-4 py-6 outline-none transition-[max-width] duration-300 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

/** Sidebar + header frame for every signed-in screen. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <ShellContent>{children}</ShellContent>
    </SidebarProvider>
  );
}
