"use client";

import { createContext, useCallback, useContext, useRef, useState, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

/** Where the reveal circle starts (usually the clicked toggle's centre). */
export interface ThemeOrigin {
  x: number;
  y: number;
}

const STORAGE_KEY = "bullnex-theme";

interface ThemeContextValue {
  theme: Theme;
  /** True while a theme switch is being prepared/animated (toggles show a loader). */
  switching: boolean;
  setTheme: (theme: Theme, origin?: ThemeOrigin) => void;
  toggleTheme: (origin?: ThemeOrigin) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Runs before first paint (injected in the root layout) so the saved
 * theme is applied without a flash. Default for first-time visitors: dark.
 */
export const themeInitScript = `(function(){try{if(localStorage.getItem("${STORAGE_KEY}")!=="light")document.documentElement.classList.add("dark")}catch(e){document.documentElement.classList.add("dark")}})();`;

// The <html> "dark" class is the single source of truth.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const getSnapshot = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");
const getServerSnapshot = (): Theme => "dark";

const nextFrame = () => new Promise<void>((r) => window.requestAnimationFrame(() => r()));

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [switching, setSwitching] = useState(false);
  const busy = useRef(false);

  const setTheme = useCallback(async (next: Theme, origin?: ThemeOrigin) => {
    const root = document.documentElement;
    if (busy.current || (next === "dark") === root.classList.contains("dark")) return;
    busy.current = true;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }

    // Swap instantly with element transitions off, so nothing changes at its own pace.
    const swap = () => {
      root.classList.add("theme-switching");
      root.classList.toggle("dark", next === "dark");
      void root.offsetWidth;
      window.requestAnimationFrame(() => root.classList.remove("theme-switching"));
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduceMotion) {
      swap();
      busy.current = false;
      return;
    }

    // 1) Loader first: the toggle buttons show a spinner (one frame, no artificial wait).
    setSwitching(true);
    await nextFrame();

    // 2) Reveal origin: the clicked toggle (or the top-right corner).
    const x = origin?.x ?? window.innerWidth - 40;
    const y = origin?.y ?? 32;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.style.setProperty("--theme-r", `${radius}px`);

    // 3) Freeze the current screen and swap the theme in ONE synchronous step.
    //    Never await a frame inside this callback: the browser pauses rendering
    //    until it returns, so waiting for requestAnimationFrame deadlocks until
    //    the transition times out (~4 s). The new layer is live, so charts that
    //    recolour a moment later still show correctly during the reveal.
    try {
      const transition = document.startViewTransition(swap);
      transition.ready.catch(() => {}); // aborted switches must not surface as errors
      await transition.finished;
    } catch {
      // Transition skipped/aborted: the theme is already applied.
    } finally {
      setSwitching(false);
      busy.current = false;
    }
  }, []);

  const toggleTheme = useCallback(
    (origin?: ThemeOrigin) => setTheme(getSnapshot() === "dark" ? "light" : "dark", origin),
    [setTheme],
  );

  return (
    <ThemeContext.Provider value={{ theme, switching, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
