"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SETTINGS_KEY, applySettingsToDom, readSettings, updateSettings, type ThemeMode, type UiSettings } from "@/lib/settings/ui-settings";

export type Theme = "light" | "dark";

/** Where the reveal circle starts (usually the clicked control's centre). */
export interface ThemeOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  /** The theme on screen now ("system" already resolved). */
  theme: Theme;
  /** True while a change is being revealed (toggles show a loader). */
  switching: boolean;
  setTheme: (theme: Theme, origin?: ThemeOrigin) => void;
  setThemeMode: (mode: ThemeMode, origin?: ThemeOrigin) => void;
  toggleTheme: (origin?: ThemeOrigin) => void;
  /** Change any settings with the same circle reveal (layout, colour...). */
  changeWithReveal: (patch: Partial<UiSettings>, origin?: ThemeOrigin) => void;
}

const ThemeContext = createContext<Omit<ThemeContextValue, "theme"> | null>(null);

// The <html> "dark" class is the single source of truth for what is on screen.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const getSnapshot = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");
const getServerSnapshot = (): Theme => "dark";

const nextFrame = () => new Promise<void>((r) => window.requestAnimationFrame(() => r()));

/** Element centre, for the reveal origin. */
export const originOf = (el: Element | null | undefined): ThemeOrigin | undefined => {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined;
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [switching, setSwitching] = useState(false);
  const busy = useRef(false);

  // "Match system": follow the OS while it changes; other tabs' changes apply here too.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const reapply = () => applySettingsToDom(readSettings());
    const onStorage = (e: StorageEvent) => e.key === SETTINGS_KEY && reapply();
    const onMedia = () => readSettings().theme_mode === "system" && reapply();
    media.addEventListener("change", onMedia);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onMedia);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const changeWithReveal = useCallback(async (patch: Partial<UiSettings>, origin?: ThemeOrigin) => {
    const root = document.documentElement;
    if (busy.current) return;
    busy.current = true;

    // Swap instantly with element transitions off, so nothing changes at its own pace.
    const swap = () => {
      root.classList.add("theme-switching");
      updateSettings(patch);
      void root.offsetWidth;
      window.requestAnimationFrame(() => root.classList.remove("theme-switching"));
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduceMotion) {
      swap();
      busy.current = false;
      return;
    }

    // 1) Loader first (one frame, no artificial wait).
    setSwitching(true);
    await nextFrame();

    // 2) Reveal origin: the clicked control (or the top-right corner).
    const x = origin?.x ?? window.innerWidth - 40;
    const y = origin?.y ?? 32;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.style.setProperty("--theme-r", `${radius}px`);

    // 3) Freeze the screen and apply in ONE synchronous step. Never await a frame inside
    //    this callback: the browser pauses rendering until it returns (deadlock ~4 s).
    try {
      const transition = document.startViewTransition(swap);
      transition.ready.catch(() => {});
      await transition.finished;
    } catch {
      // Transition skipped/aborted: the change is already applied.
    } finally {
      setSwitching(false);
      busy.current = false;
    }
  }, []);

  const setThemeMode = useCallback(
    (mode: ThemeMode, origin?: ThemeOrigin) => {
      const current = readSettings();
      if (current.theme_mode === mode) return;
      const willBeDark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      // Same colours on screen (e.g. dark -> system while the OS is dark): just save it.
      if (willBeDark === (getSnapshot() === "dark")) updateSettings({ theme_mode: mode });
      else changeWithReveal({ theme_mode: mode }, origin);
    },
    [changeWithReveal],
  );

  const setTheme = useCallback((next: Theme, origin?: ThemeOrigin) => setThemeMode(next, origin), [setThemeMode]);
  const toggleTheme = useCallback((origin?: ThemeOrigin) => setThemeMode(getSnapshot() === "dark" ? "light" : "dark", origin), [setThemeMode]);

  return (
    <ThemeContext.Provider value={{ switching, setTheme, setThemeMode, toggleTheme, changeWithReveal }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  // Read per component (not from context) so components inside Suspense hydrate with the server value.
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { ...ctx, theme };
}
