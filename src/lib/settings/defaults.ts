// No React here: the root layout (server) imports the init script from this file.
// Each user's look-and-feel. Saved on the backend (user_settings, by user_id), sent back on login,
// and kept in this browser so the saved look is applied before the first paint.
export type ThemeMode = "light" | "dark" | "system";
export type LayoutMode = "vertical" | "horizontal";
export type ThemeColor = "blue" | "indigo" | "violet" | "fuchsia" | "cyan" | "teal" | "orange" | "slate";
export type FontSize = "sm" | "md" | "lg";
export type ContentWidth = "boxed" | "full";

export interface UiSettings {
  theme_mode: ThemeMode;
  layout: LayoutMode;
  theme_color: ThemeColor;
  sidebar_collapsed: boolean;
  font_size: FontSize;
  content_width: ContentWidth;
}

export const DEFAULT_SETTINGS: UiSettings = { theme_mode: "dark", layout: "vertical", theme_color: "blue", sidebar_collapsed: false, font_size: "md", content_width: "boxed" };

/** Swatch colours for the picker (the real colours live in globals.css, per light / dark). */
export const THEME_COLORS: { value: ThemeColor; label: string; hex: string }[] = [
  { value: "blue", label: "Midnight Blue", hex: "#2563eb" },
  { value: "indigo", label: "Indigo", hex: "#4f46e5" },
  { value: "violet", label: "Violet", hex: "#7c3aed" },
  { value: "fuchsia", label: "Fuchsia", hex: "#c026d3" },
  { value: "cyan", label: "Cyan", hex: "#0891b2" },
  { value: "teal", label: "Teal", hex: "#0d9488" },
  { value: "orange", label: "Orange", hex: "#ea580c" },
  { value: "slate", label: "Slate", hex: "#475569" },
];

export const SETTINGS_KEY = "bullnex.settings";
export const LEGACY_THEME_KEY = "bullnex-theme";

/**
 * Same steps as applySettingsToDom, as a script that runs before the first paint
 * (root layout), so a reload never flashes the default look.
 */
export const settingsInitScript = `(function(){var d=document.documentElement,D=${JSON.stringify(DEFAULT_SETTINGS)},s={};try{s=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")||"null")||{};if(!s.theme_mode){var l=localStorage.getItem("${LEGACY_THEME_KEY}");if(l)s.theme_mode=l}}catch(e){}function g(k){return s[k]==null?D[k]:s[k]}var m=g("theme_mode");if(m==="dark"||(m==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");d.dataset.layout=g("layout");d.dataset.color=g("theme_color");d.dataset.collapsed=String(!!g("sidebar_collapsed"));d.dataset.font=g("font_size");d.dataset.width=g("content_width")})();`;
