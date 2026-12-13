"use client";

import { cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export type TooltipSide = "top" | "bottom" | "left" | "right";

export interface TooltipProps {
  /** Tooltip text (or small rich content). Nothing renders when empty. */
  content: React.ReactNode;
  side?: TooltipSide;
  /** Hover delay before showing, ms. Keyboard focus shows immediately. */
  delay?: number;
  /** Optional keyboard shortcut shown on the right, e.g. "Ctrl K". */
  shortcut?: string;
  disabled?: boolean;
  /** The trigger: one element (button, icon, text). */
  children: React.ReactElement;
  /** Classes for the tooltip bubble. */
  className?: string;
  /** Classes for the wrapper around the trigger (default inline-flex), e.g. "flex w-full". */
  triggerClassName?: string;
}

const GAP = 8;
const MARGIN = 8;
const opposite: Record<TooltipSide, TooltipSide> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/**
 * The one tooltip design for the whole app. Shows on hover (after `delay`)
 * and on keyboard focus, hides on leave / blur / Esc, flips to stay on screen.
 * Use it for every icon-only button and for any hint text, instead of `title=`.
 */
export function Tooltip({ content, side = "top", delay = 300, shortcut, disabled, children, className, triggerClassName }: TooltipProps) {
  const id = useId();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);

  const show = (immediate?: boolean) => {
    if (disabled || !content) return;
    window.clearTimeout(timer.current);
    if (immediate) setOpen(true);
    else timer.current = window.setTimeout(() => setOpen(true), delay);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setOpen(false);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Position by writing styles directly (no state, no extra render).
  const place = useCallback(() => {
    const trigger = triggerRef.current;
    const tip = tipRef.current;
    if (!trigger || !tip) return;
    const r = trigger.getBoundingClientRect();
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const fits = (s: TooltipSide) =>
      s === "top" ? r.top - GAP - th >= MARGIN
      : s === "bottom" ? r.bottom + GAP + th <= vh - MARGIN
      : s === "left" ? r.left - GAP - tw >= MARGIN
      : r.right + GAP + tw <= vw - MARGIN;
    const final = fits(side) || !fits(opposite[side]) ? side : opposite[side];

    let top: number;
    let left: number;
    if (final === "top" || final === "bottom") {
      top = final === "top" ? r.top - GAP - th : r.bottom + GAP;
      left = r.left + r.width / 2 - tw / 2;
    } else {
      top = r.top + r.height / 2 - th / 2;
      left = final === "left" ? r.left - GAP - tw : r.right + GAP;
    }
    left = Math.max(MARGIN, Math.min(left, vw - tw - MARGIN));
    top = Math.max(MARGIN, Math.min(top, vh - th - MARGIN));
    tip.style.top = `${top}px`;
    tip.style.left = `${left}px`;
    tip.dataset.side = final;
  }, [side]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  const trigger = isValidElement<{ "aria-describedby"?: string }>(children)
    ? cloneElement(children, { "aria-describedby": open ? id : children.props["aria-describedby"] })
    : children;

  return (
    <>
      <span
        ref={triggerRef}
        // Disabled buttons swallow mouse events; let the wrapper receive them instead.
        className={cn("inline-flex [&>:disabled]:pointer-events-none", triggerClassName)}
        onMouseEnter={() => show()}
        onMouseLeave={hide}
        onFocus={(e) => {
          // Only keyboard focus (not mouse clicks) shows instantly.
          if ((e.target as HTMLElement).matches(":focus-visible")) show(true);
        }}
        onBlur={hide}
        onPointerDown={hide}
      >
        {trigger}
      </span>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tipRef}
            id={id}
            role="tooltip"
            style={{ top: -9999, left: -9999 }}
            className={cn(
              "pointer-events-none fixed z-[90] flex max-w-xs animate-pop-in items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium shadow-pop",
              "bg-fg text-surface",
              className,
            )}
          >
            <span className="leading-snug">{content}</span>
            {shortcut && (
              <kbd className="rounded border border-surface/25 px-1 font-sans text-[10px] font-semibold text-surface/70">{shortcut}</kbd>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
