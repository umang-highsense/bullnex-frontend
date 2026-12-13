"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { VIEWER_ROLES, viewerFor, type Viewer, type ViewerRole } from "@/lib/mock/users";

/**
 * Demo login: which role the panel is being viewed as. Drives what each screen
 * shows (own downline only) and which account types can be created.
 * Static UI only: saved in localStorage, switchable from the account menu.
 */

const STORAGE_KEY = "bullnex-demo-role";
const EVENT = "bullnex-demo-role";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
function getSnapshot(): ViewerRole {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return VIEWER_ROLES.find((r) => r === v) ?? "Super Admin";
  } catch {
    return "Super Admin";
  }
}
const getServerSnapshot = (): ViewerRole => "Super Admin";

interface ViewerContextValue {
  viewer: Viewer;
  setRole: (role: ViewerRole) => void;
}

const ViewerContext = createContext<ViewerContextValue | null>(null);

export function ViewerProvider({ children }: { children: React.ReactNode }) {
  const role = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setRole = useCallback((next: ViewerRole) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  const value = useMemo(() => ({ viewer: viewerFor(role), setRole }), [role, setRole]);
  return <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>;
}

export function useViewer() {
  const ctx = useContext(ViewerContext);
  if (!ctx) throw new Error("useViewer must be used inside <ViewerProvider>");
  return ctx;
}
