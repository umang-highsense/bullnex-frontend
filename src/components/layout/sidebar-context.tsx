"use client";

import { createContext, useContext, useState } from "react";
import { updateSettings, useUiSettings, type LayoutMode } from "@/lib/settings/ui-settings";

interface SidebarContextValue {
  /** Mobile/tablet: drawer open. */
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return <SidebarContext.Provider value={{ mobileOpen, setMobileOpen }}>{children}</SidebarContext.Provider>;
}

/**
 * Sidebar state. collapsed / layout are saved user settings, read here per component (not passed
 * through context) so a component inside a Suspense boundary still hydrates with the server value.
 */
export function useSidebar(): SidebarContextValue & { collapsed: boolean; toggleCollapsed: () => void; layout: LayoutMode } {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used inside <SidebarProvider>");
  const { sidebar_collapsed: collapsed, layout } = useUiSettings();
  return { ...ctx, collapsed, layout, toggleCollapsed: () => updateSettings({ sidebar_collapsed: !collapsed }) };
}
