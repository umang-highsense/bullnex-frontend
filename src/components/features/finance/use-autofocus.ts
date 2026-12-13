"use client";

import { useEffect } from "react";

/**
 * Focuses the [data-autofocus] element inside `ref` once on mount (or the first
 * button/input inside it, when the marker sits on a wrapper around a kit control
 * such as Select). Used by the fast data-entry forms.
 */
export function useAutofocus(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const marker = ref.current?.querySelector<HTMLElement>("[data-autofocus]");
    if (!marker) return;
    const target = marker.matches("input, textarea, button")
      ? marker
      : marker.querySelector<HTMLElement>("input, textarea, button");
    target?.focus({ preventScroll: true });
  }, [ref]);
}
