"use client";

import { Loader2, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";

/**
 * Theme switch button (header and sidebar footer). While a switch is in
 * progress every toggle shows a spinner; the new theme is revealed in a
 * circle growing from the clicked button.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme, switching } = useTheme();
  const dark = theme === "dark";
  const label = switching ? "Switching theme..." : dark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <Tooltip content={label}>
      <button
        type="button"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }}
        disabled={switching}
        aria-busy={switching || undefined}
        aria-label={label}
        className={cn(
          "relative flex size-10 items-center justify-center overflow-hidden rounded-lg border border-line text-muted transition-all duration-200 hover:bg-subtle hover:text-fg active:scale-95 disabled:cursor-progress",
          switching && "border-primary/40 bg-primary-soft text-primary",
          className,
        )}
      >
        {/* Icons cross-fade/rotate into the spinner */}
        <Sun
          className={cn(
            "absolute size-[18px] transition-all duration-300",
            dark && !switching ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0",
          )}
        />
        <Moon
          className={cn(
            "absolute size-[18px] transition-all duration-300",
            !dark && !switching ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-50 opacity-0",
          )}
        />
        <Loader2
          className={cn(
            "absolute size-[18px] animate-spin transition-all duration-200",
            switching ? "scale-100 opacity-100" : "scale-50 opacity-0",
          )}
        />
      </button>
    </Tooltip>
  );
}
