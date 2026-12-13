"use client";

import { useEffect, useState } from "react";

/**
 * Keeps an element mounted while its exit animation plays.
 * `mounted`: render it; `closing`: apply the exit animation class.
 */
export function usePresence(open: boolean, exitMs = 160) {
  const [mounted, setMounted] = useState(open);
  const [prevOpen, setPrevOpen] = useState(open);

  // Opening: mount immediately (state adjusted during render, no effect).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setMounted(true);
  }

  // Closing: unmount after the exit animation.
  useEffect(() => {
    if (open || !mounted) return;
    const t = window.setTimeout(() => setMounted(false), exitMs);
    return () => window.clearTimeout(t);
  }, [open, mounted, exitMs]);

  return { mounted: mounted || open, closing: !open && mounted };
}
