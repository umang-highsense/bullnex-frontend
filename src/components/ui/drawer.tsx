"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePresence } from "./use-presence";
import { useFocusTrap } from "./focus";
import { Tooltip } from "./tooltip";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Sticky bottom row (buttons, status). */
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  children?: React.ReactNode;
  className?: string;
}

const widths = { sm: "max-w-[380px]", md: "max-w-[480px]", lg: "max-w-[640px]" };

/** Right-side off-canvas panel. Esc and the backdrop close it; Tab stays inside; focus returns to the opener. */
export function Drawer({ open, onClose, title, description, footer, size = "md", children, className }: DrawerProps) {
  const { mounted, closing } = usePresence(open, 180);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(panelRef, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <div className={cn("absolute inset-0 bg-overlay/40", closing ? "animate-fade-out" : "animate-fade-in")} onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full flex-col border-l border-line bg-surface shadow-pop outline-none",
          widths[size],
          closing ? "animate-drawer-out" : "animate-drawer-in",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-fg">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <Tooltip content="Close" shortcut="Esc" side="left">
            <button type="button" onClick={onClose} className="-mr-1 rounded-lg p-1.5 text-faint transition-colors hover:bg-subtle hover:text-fg" aria-label="Close">
              <X className="size-5" />
            </button>
          </Tooltip>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
