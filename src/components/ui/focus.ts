"use client";

import { useEffect } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']",
].join(",");

/** Visible, tabbable elements inside `container`, in DOM order. */
export function getFocusable(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute("aria-hidden") && el.getClientRects().length > 0,
  );
}

/**
 * Keeps Tab / Shift+Tab inside `ref` while `active`, focuses the first field
 * (or [data-autofocus]) on open, and gives focus back to the element that
 * opened it on close. Used by Modal; use it for any custom dialog or drawer.
 */
export function useFocusTrap(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const container = ref.current;
    if (!container) return;
    const previous = document.activeElement as HTMLElement | null;

    // Initial focus: [data-autofocus], else first form field, else first focusable, else the container.
    const first =
      container.querySelector<HTMLElement>("[data-autofocus]") ??
      getFocusable(container).find((el) => el.matches("input, textarea, select, [role='combobox']")) ??
      getFocusable(container)[0];
    (first ?? container).focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = getFocusable(container);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const current = document.activeElement as HTMLElement | null;
      const inside = current && container.contains(current);
      if (e.shiftKey && (current === firstEl || !inside)) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && (current === lastEl || !inside)) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      // Restore focus to the opener if it is still on the page.
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [ref, active]);
}

/**
 * Enter moves to the next field (like Tab) inside a form container: handy for
 * fast data entry screens (manual trading, cash entry). Textareas and buttons
 * keep their normal Enter behaviour. Attach the returned handler to onKeyDown.
 */
export function enterToNextField(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey) return;
  const target = e.target as HTMLElement;
  if (!target.matches("input:not([type='checkbox']):not([type='radio'])")) return;
  const items = getFocusable(e.currentTarget);
  const idx = items.indexOf(target);
  if (idx >= 0 && idx < items.length - 1) {
    e.preventDefault();
    items[idx + 1].focus();
  }
}
