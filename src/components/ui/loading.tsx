"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner } from "./states";
import { Tooltip } from "./tooltip";

/* ------------------------------------------------------------------ */
/* Simulated async work (static UI: stands in for API calls)           */
/* ------------------------------------------------------------------ */

/**
 * Component-level pending state. `run(fn)` shows loading for `ms`, then runs
 * `fn`. Each component owns its own instance, so only that section shows a loader.
 *   const refresh = useSimulatedAction(800);
 *   <Card loading={refresh.pending}> ... <RefreshButton onClick={() => refresh.run()} spinning={refresh.pending} />
 */
export function useSimulatedAction(ms = 700) {
  const [pending, setPending] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const run = useCallback(
    (fn?: () => void, duration = ms) => {
      window.clearTimeout(timer.current);
      setPending(true);
      timer.current = window.setTimeout(() => {
        fn?.();
        setPending(false);
      }, duration);
    },
    [ms],
  );
  return { pending, run };
}

/**
 * True for a short moment after mount: use it to show skeletons on first
 * render, simulating initial data load.
 */
export function useInitialLoad(ms = 600) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), ms);
    return () => window.clearTimeout(t);
  }, [ms]);
  return loading;
}

/* ------------------------------------------------------------------ */
/* Visual pieces                                                       */
/* ------------------------------------------------------------------ */

/**
 * Sits over a section (parent must be `relative`). Content stays in place
 * (no layout shift), dimmed, with a spinner; the rest of the page stays usable.
 */
export function LoadingOverlay({ show, label, className }: { show: boolean; label?: string; className?: string }) {
  return (
    <div
      aria-hidden={!show}
      className={cn(
        "absolute inset-0 z-[5] flex items-center justify-center rounded-[inherit] bg-surface/55 backdrop-blur-[1.5px] transition-opacity duration-200",
        show ? "opacity-100" : "pointer-events-none opacity-0",
        className,
      )}
    >
      {show && (
        <span role="status" className="flex animate-pop-in items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted shadow-card">
          <Spinner className="size-3.5" />
          {label ?? "Updating..."}
        </span>
      )}
    </div>
  );
}

/** Thin indeterminate bar along the top edge of a section. */
export function TopProgress({ show, className }: { show: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 z-[6] h-0.5 overflow-hidden rounded-t-[inherit] transition-opacity duration-200",
        show ? "opacity-100" : "opacity-0",
        className,
      )}
    >
      <div className="h-full w-2/5 animate-progress rounded-full bg-primary" />
    </div>
  );
}

/** Placeholder lines/blocks with a shimmer. */
export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-md", className)} />;
}

/** Table-shaped skeleton: keeps the table's height while rows load. */
export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="divide-y divide-line" role="status" aria-label="Loading rows">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-3.5">
          {Array.from({ length: cols }).map((_, c) => (
            <SkeletonBlock
              key={c}
              className={cn("h-3.5", c === 0 ? "w-1/4" : "flex-1", r % 2 === 1 && c > 0 && "opacity-70")}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Icon button that spins while its section refreshes. */
export function RefreshButton({
  onClick,
  spinning,
  label = "Refresh",
  className,
}: {
  onClick: () => void;
  spinning?: boolean;
  label?: string;
  className?: string;
}) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        onClick={onClick}
        disabled={spinning}
        aria-label={label}
        className={cn(
          "flex size-8 items-center justify-center rounded-lg text-muted transition-all duration-150 hover:bg-subtle hover:text-fg active:scale-95 disabled:cursor-progress",
          className,
        )}
      >
        <RefreshCw className={cn("size-4", spinning && "animate-spin text-primary")} />
      </button>
    </Tooltip>
  );
}
