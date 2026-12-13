"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { usePresence } from "./use-presence";

export interface PopoverProps {
  /** Element the popover is attached to. */
  anchorRef: React.RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** "anchor": same width as the trigger (dropdowns); "auto": content width. */
  width?: "anchor" | "auto";
  align?: "start" | "end";
  className?: string;
}

const GAP = 6;
const MARGIN = 8;

/**
 * Floating panel rendered in a portal with fixed positioning, so it is never
 * clipped by modals, tables or scroll areas. Flips above the trigger when
 * there is no room below; follows scroll/resize; closes on outside click/Esc.
 * Shared by Select, MultiSelect, DatePicker, TimePicker and DropdownMenu.
 */
export function Popover({ anchorRef, open, onClose, children, width = "anchor", align = "start", className }: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { mounted, closing } = usePresence(open, 120);

  const position = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const r = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (width === "anchor") panel.style.minWidth = `${r.width}px`;
    const pw = panel.offsetWidth;
    const ph = panel.offsetHeight;

    let left = align === "end" ? r.right - pw : r.left;
    left = Math.max(MARGIN, Math.min(left, vw - pw - MARGIN));

    const below = vh - r.bottom - GAP - MARGIN;
    const above = r.top - GAP - MARGIN;
    const flip = ph > below && above > below;
    const top = flip ? Math.max(MARGIN, r.top - GAP - ph) : r.bottom + GAP;

    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.maxHeight = `${Math.max(160, flip ? above : below)}px`;
    panel.style.transformOrigin = `${align === "end" ? "right" : "left"} ${flip ? "bottom" : "top"}`;
  }, [anchorRef, width, align]);

  useLayoutEffect(() => {
    if (!mounted) return;
    position();
    const ro = new ResizeObserver(position);
    if (panelRef.current) ro.observe(panelRef.current);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [mounted, position]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      // Tab leaves the floating panel: close it and hand focus back to its field.
      if (e.key === "Tab" && panelRef.current?.contains(document.activeElement)) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        anchorRef.current?.focus();
        return;
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        anchorRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open, onClose, anchorRef]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={panelRef}
      className={cn(
        "fixed z-[70] flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-pop",
        closing ? "pointer-events-none animate-pop-out" : "animate-pop-in",
        className,
      )}
      style={{ top: -9999, left: -9999 }}
    >
      {children}
    </div>,
    document.body,
  );
}
