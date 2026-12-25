"use client";

import { useMemo, useSyncExternalStore } from "react";
import { AUTH_EVENT, USER_KEY, api, authToken } from "./client";
import { setSettingsFromServer, type UiSettings } from "@/lib/settings/ui-settings";

export interface AuthUser {
  id: number;
  account_code: string;
  username: string;
  email: string;
  role_id: number;
  role_name: string | null;
}

export async function signIn(account_code: string, password: string, remember: boolean) {
  const { data } = await api<{ user: AuthUser; settings: UiSettings; token: string }>("/api/auth/login", { method: "POST", body: { account_code, password } });
  authToken.set(data.token, remember);
  (remember ? localStorage : sessionStorage).setItem(USER_KEY, JSON.stringify(data.user));
  // This user's saved theme / layout (from user_settings) is applied right away.
  setSettingsFromServer(data.settings);
  window.dispatchEvent(new Event(AUTH_EVENT));
  return data.user;
}

// Ends this session on the server (other devices stay signed in), then clears this browser.
export function signOut() {
  if (authToken.get()) void api("/api/auth/logout", { method: "POST" }).catch(() => {});
  authToken.clear();
}

const readUser = () => localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);
const subscribe = (onChange: () => void) => {
  window.addEventListener(AUTH_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(AUTH_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

/** The signed-in user (null when signed out). Updates on sign in / sign out, also from other tabs. */
export function useAuthUser(): AuthUser | null {
  const raw = useSyncExternalStore(subscribe, readUser, () => null);
  return useMemo(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }, [raw]);
}

const noop = () => () => {};
/** false during the server render, true in the browser: show a placeholder until the saved user is read. */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}
