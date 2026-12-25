import { useSyncExternalStore } from "react";
import { api, authToken } from "@/lib/api/client";
import { DEFAULT_SETTINGS, LEGACY_THEME_KEY, SETTINGS_KEY, THEME_COLORS, type ThemeMode, type UiSettings } from "./defaults";

export * from "./defaults";

const ALLOWED: { [K in keyof UiSettings]: readonly UiSettings[K][] } = {
  theme_mode: ["light", "dark", "system"],
  layout: ["vertical", "horizontal"],
  theme_color: THEME_COLORS.map((c) => c.value),
  sidebar_collapsed: [true, false],
  font_size: ["sm", "md", "lg"],
  content_width: ["boxed", "full"],
};

const EVENT = "bullnex:settings";

/** Keeps only known fields with allowed values; anything else falls back to the default. */
function normalize(input: unknown): UiSettings {
  const src = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const k of Object.keys(ALLOWED) as (keyof UiSettings)[]) {
    if ((ALLOWED[k] as readonly unknown[]).includes(src[k])) out[k] = src[k];
  }
  return out as unknown as UiSettings;
}

let cache: { raw: string | null; value: UiSettings } | null = null;

function getSnapshot(): UiSettings {
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (cache && cache.raw === raw) return cache.value;
  let parsed: unknown = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    /* broken value: defaults */
  }
  // Older builds kept only the theme under its own key.
  if (!parsed) {
    const legacy = localStorage.getItem(LEGACY_THEME_KEY);
    if (legacy === "light" || legacy === "dark") parsed = { theme_mode: legacy };
  }
  cache = { raw, value: normalize(parsed) };
  return cache.value;
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key === SETTINGS_KEY && onChange();
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function readSettings() {
  return getSnapshot();
}

/** The current settings (defaults during the server render, then this browser's saved ones). */
export function useUiSettings(): UiSettings {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_SETTINGS);
}

export const prefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
export const resolveDark = (mode: ThemeMode) => mode === "dark" || (mode === "system" && prefersDark());

/** Puts the settings on <html>: the dark class plus data-* attributes that globals.css reads. */
export function applySettingsToDom(s: UiSettings) {
  const root = document.documentElement;
  root.classList.toggle("dark", resolveDark(s.theme_mode));
  root.dataset.layout = s.layout;
  root.dataset.color = s.theme_color;
  root.dataset.collapsed = String(s.sidebar_collapsed);
  root.dataset.font = s.font_size;
  root.dataset.width = s.content_width;
}

function writeLocal(s: UiSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    localStorage.removeItem(LEGACY_THEME_KEY);
  } catch {
    /* storage unavailable: still applied for this page */
  }
  applySettingsToDom(s);
  window.dispatchEvent(new Event(EVENT));
}

/* ---------------- Saving to the account ---------------- */

export type SyncStatus = "idle" | "saving" | "saved" | "error";
let syncStatus: SyncStatus = "idle";
const SYNC_EVENT = "bullnex:settings-sync";
const setSyncStatus = (s: SyncStatus) => {
  syncStatus = s;
  window.dispatchEvent(new Event(SYNC_EVENT));
};

/** Whether the last change reached the backend (the panel shows it). */
export function useSettingsSync(): SyncStatus {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(SYNC_EVENT, cb);
      return () => window.removeEventListener(SYNC_EVENT, cb);
    },
    () => syncStatus,
    () => "idle" as SyncStatus,
  );
}

const SAVE_DELAY_MS = 600;
let pending: Partial<UiSettings> = {};
let timer: number | undefined;

// Several quick changes (e.g. clicking through colours) go out as one PATCH with only the changed fields.
async function flush() {
  const changes = pending;
  pending = {};
  if (!Object.keys(changes).length) return;
  setSyncStatus("saving");
  try {
    await api<UiSettings>("/api/user-settings", { method: "PATCH", body: changes });
    if (!Object.keys(pending).length) setSyncStatus("saved");
  } catch {
    pending = { ...changes, ...pending }; // retried with the next change
    setSyncStatus("error");
  }
}

/** Change one or more settings: applied at once, kept in this browser, then saved to the account. */
export function updateSettings(patch: Partial<UiSettings>) {
  const current = getSnapshot();
  const next = normalize({ ...current, ...patch });
  const changed = (Object.keys(patch) as (keyof UiSettings)[]).filter((k) => next[k] !== current[k]);
  if (!changed.length) return;
  writeLocal(next);
  if (!authToken.get()) return;
  for (const k of changed) (pending as Record<string, unknown>)[k] = next[k];
  window.clearTimeout(timer);
  timer = window.setTimeout(flush, SAVE_DELAY_MS);
}

/** Settings that came from the backend (login response): applied as they are, nothing is sent back. */
export function setSettingsFromServer(s: Partial<UiSettings> | null | undefined) {
  pending = {};
  window.clearTimeout(timer);
  writeLocal(normalize({ ...DEFAULT_SETTINGS, ...s }));
  setSyncStatus("idle");
}
