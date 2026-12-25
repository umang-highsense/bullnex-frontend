"use client";

import { createContext, useContext } from "react";
import { viewerFor, type Viewer } from "@/lib/mock/users";

/**
 * Demo viewer for the screens that still use mock data: always Super Admin.
 * (The "View as" switch was removed; the real signed-in user comes from useAuthUser.)
 */
const value = { viewer: viewerFor("Super Admin") };

const ViewerContext = createContext<{ viewer: Viewer }>(value);

export function ViewerProvider({ children }: { children: React.ReactNode }) {
  return <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>;
}

export function useViewer() {
  return useContext(ViewerContext);
}
