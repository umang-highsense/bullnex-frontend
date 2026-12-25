"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useClickOutside } from "@/components/ui/select";
import { isActivePath, navSections, type NavSection } from "./nav-config";

const sectionActive = (section: NavSection, pathname: string) =>
  section.items.some((i) => (i.href ? isActivePath(pathname, i.href) : i.children?.some((c) => isActivePath(pathname, c.href))));

/**
 * Horizontal layout menu (desktop): one button per sidebar section; each opens a panel
 * with its pages, groups shown as columns. Hover or click opens it; keyboard: Enter / ↓
 * opens and focuses the first link, ← → move between menus, Esc closes.
 */
export function TopNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState<number | null>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverTimer = useRef<number | undefined>(undefined);
  const wrapRef = useClickOutside<HTMLDivElement>(() => setOpen(null));

  // Close on navigation (state adjusted during render).
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(null);
  }

  const activeIndex = navSections.findIndex((s) => sectionActive(s, pathname));

  // Underline slides to the current section.
  useLayoutEffect(() => {
    const measure = () => {
      const el = buttons.current[activeIndex];
      const bar = barRef.current?.getBoundingClientRect();
      const r = el?.getBoundingClientRect();
      setIndicator(r && bar && r.width ? { left: r.left - bar.left, width: r.width } : null);
    };
    measure();
    // Also when the menu appears (layout switch) or the font size changes the buttons' width.
    const observer = new ResizeObserver(measure);
    if (barRef.current) observer.observe(barRef.current);
    buttons.current.forEach((b) => b && observer.observe(b));
    return () => observer.disconnect();
  }, [activeIndex]);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  const hoverOpen = (i: number) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpen(i), open === null ? 120 : 0);
  };
  const hoverClose = () => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpen(null), 180);
  };

  const focusFirstLink = (i: number) =>
    window.requestAnimationFrame(() => document.getElementById(`topnav-panel-${i}`)?.querySelector<HTMLElement>("a")?.focus());

  const onButtonKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(i);
      focusFirstLink(i);
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = (i + (e.key === "ArrowRight" ? 1 : -1) + navSections.length) % navSections.length;
      buttons.current[next]?.focus();
      if (open !== null) setOpen(next);
    } else if (e.key === "Escape") {
      setOpen(null);
    }
  };

  const onPanelKey = (e: React.KeyboardEvent<HTMLDivElement>, i: number) => {
    const links = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a"));
    const at = links.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      links[(at + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length]?.focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      setOpen(null);
      buttons.current[i]?.focus();
    }
  };

  return (
    <div ref={wrapRef} className="border-t border-line">
      <nav aria-label="Main navigation" className="relative mx-auto flex h-12 items-stretch gap-1 px-4 sm:px-6" ref={barRef}>
        {navSections.map((section, i) => {
          const active = i === activeIndex;
          const isOpen = open === i;
          const Icon = section.items[0].icon;
          return (
            <div key={section.title} className="relative flex items-center" onMouseEnter={() => hoverOpen(i)} onMouseLeave={hoverClose}>
              <button
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                aria-expanded={isOpen}
                aria-haspopup="true"
                aria-controls={`topnav-panel-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                onKeyDown={(e) => onButtonKey(e, i)}
                className={cn(
                  "group flex h-9 items-center gap-2 rounded-lg px-3 text-sm transition-all duration-200",
                  active ? "font-semibold text-fg" : "font-medium text-muted hover:text-fg",
                  isOpen ? "bg-subtle text-fg" : "hover:bg-subtle",
                )}
              >
                <Icon className={cn("size-4 transition-colors", active ? "text-primary" : "text-faint group-hover:text-fg")} strokeWidth={active ? 2.25 : 1.9} />
                {section.title}
                <ChevronDown className={cn("size-3.5 text-faint transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]", isOpen && "rotate-180")} />
              </button>
              {isOpen && <TopNavPanel id={`topnav-panel-${i}`} section={section} pathname={pathname} onKeyDown={(e) => onPanelKey(e, i)} />}
            </div>
          );
        })}
        {/* Active section: accent underline that slides between menus */}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute bottom-0 h-0.5 rounded-full bg-primary transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            indicator ? "opacity-100" : "opacity-0",
          )}
          style={indicator ? { left: indicator.left + 10, width: indicator.width - 20 } : undefined}
        />
      </nav>
    </div>
  );
}

function TopNavPanel({ id, section, pathname, onKeyDown }: { id: string; section: NavSection; pathname: string; onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const links = section.items.filter((i) => i.href);
  const groups = section.items.filter((i) => i.children?.length);
  const cols = Math.min(groups.length, 3);

  // Keep the panel inside the window.
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect();
    if (r && r.right > window.innerWidth - 16) setShift(window.innerWidth - 16 - r.right);
  }, []);

  return (
    <div
      ref={ref}
      id={id}
      onKeyDown={onKeyDown}
      style={{ transform: `translateX(${shift}px)` }}
      className="absolute left-0 top-full z-50 pt-1.5"
    >
      <div
        className={cn(
          "origin-top-left animate-pop-in rounded-xl border border-line bg-surface p-2 shadow-pop",
          cols >= 3 ? "w-[720px]" : cols === 2 ? "w-[500px]" : "w-64",
        )}
      >
        {links.length > 0 && (
          <ul className={cn("space-y-0.5", groups.length > 0 && "mb-2 border-b border-line pb-2")}>
            {links.map((item) => {
              const active = isActivePath(pathname, item.href!);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href!}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm outline-none transition-all duration-150 focus-visible:bg-subtle",
                      active ? "bg-primary-soft font-semibold text-primary" : "text-fg hover:bg-subtle",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-7 items-center justify-center rounded-md transition-colors",
                        active ? "bg-primary text-primary-fg" : "bg-subtle text-muted group-hover:text-fg",
                      )}
                    >
                      <item.icon className="size-4" />
                    </span>
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {groups.length > 0 && (
          <div className={cn("grid gap-x-2 gap-y-3", cols >= 3 ? "grid-cols-3" : cols === 2 ? "grid-cols-2" : "grid-cols-1")}>
            {groups.map((g) => {
              const groupActive = !!g.children?.some((c) => isActivePath(pathname, c.href));
              return (
                <div key={g.name} className="min-w-0">
                  <p className="flex items-center gap-2 px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                    <g.icon className={cn("size-3.5", groupActive ? "text-primary" : "text-faint")} />
                    {g.name}
                  </p>
                  <ul className={cn("ml-3.5 space-y-0.5 border-l pl-2", groupActive ? "border-primary/30" : "border-line")}>
                    {g.children!.map((c) => {
                      const active = isActivePath(pathname, c.href);
                      return (
                        <li key={c.href} className="relative">
                          {active && <span aria-hidden className="absolute -left-[9.5px] inset-y-1.5 w-0.5 rounded-full bg-primary" />}
                          <Link
                            href={c.href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "block truncate rounded-md px-2.5 py-1.5 text-[13px] outline-none transition-all duration-150 focus-visible:bg-subtle focus-visible:text-fg",
                              active ? "font-semibold text-primary" : "text-muted hover:translate-x-0.5 hover:bg-subtle hover:text-fg",
                            )}
                          >
                            {c.name}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
