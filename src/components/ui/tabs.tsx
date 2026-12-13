"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  value: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** Small count/badge after the label. */
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  /** underline: section tabs; pill: compact filter tabs. */
  variant?: "underline" | "pill";
  className?: string;
}

/**
 * Horizontal tabs with a sliding active indicator; scroll sideways on small
 * screens. Pair with <TabPanel> so content fades in on change.
 */
export function Tabs({ items, value, onChange, variant = "underline", className }: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const firstRun = useRef(true);

  // Move the indicator by writing styles directly (no re-render needed).
  const place = useCallback(() => {
    const list = listRef.current;
    const ind = indicatorRef.current;
    const active = list?.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`);
    if (!list || !ind || !active) return;
    if (firstRun.current) ind.style.transition = "none";
    ind.style.width = `${active.offsetWidth}px`;
    ind.style.transform = `translateX(${active.offsetLeft}px)`;
    ind.style.opacity = "1";
    if (firstRun.current) {
      void ind.offsetWidth; // flush so the first placement doesn't animate
      ind.style.transition = "";
      firstRun.current = false;
    }
    active.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [value]);

  useLayoutEffect(() => {
    place();
    const ro = new ResizeObserver(place);
    if (listRef.current) ro.observe(listRef.current);
    return () => ro.disconnect();
  }, [place, items.length]);

  const pill = variant === "pill";

  // Keyboard: ←/→ move between tabs, Home/End jump to first/last (roving tabindex).
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const idx = items.findIndex((t) => t.value === value);
    const next =
      e.key === "Home" ? 0
      : e.key === "End" ? items.length - 1
      : (idx + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
    onChange(items[next].value);
    listRef.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(items[next].value)}"]`)?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      className={cn(
        "relative flex max-w-full overflow-x-auto [scrollbar-width:none]",
        pill ? "inline-flex gap-1 rounded-lg bg-subtle p-1" : "gap-1 border-b border-line",
        className,
      )}
    >
      <span
        ref={indicatorRef}
        aria-hidden
        className={cn(
          "pointer-events-none absolute left-0 opacity-0 transition-[transform,width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          pill ? "top-1 bottom-1 rounded-md bg-surface shadow-sm" : "bottom-0 h-0.5 rounded-full bg-primary",
        )}
      />
      {items.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            data-value={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.value)}
            className={cn(
              "relative z-[1] flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 shrink-0 items-center gap-1.5 text-sm font-medium transition-colors duration-200 [&_svg]:size-4",
              pill ? "rounded-md px-3 py-1.5" : "px-3 py-2.5",
              active ? (pill ? "text-fg" : "text-primary") : "text-muted hover:text-fg",
            )}
          >
            {t.icon}
            {t.label}
            {t.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[11px] leading-[18px] tabular-nums transition-colors",
                  active ? "bg-primary-soft text-primary" : "bg-subtle text-muted",
                  pill && !active && "bg-surface/60",
                )}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Content for the active tab; remounts with a soft fade/rise on change. */
export function TabPanel({ value, className, children }: { value: string; className?: string; children: React.ReactNode }) {
  return (
    <div key={value} role="tabpanel" className={cn("animate-rise-in", className)}>
      {children}
    </div>
  );
}
