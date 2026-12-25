"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Check, CloudCheck, Laptop, Loader2, Moon, RotateCcw, Settings2, Sun, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { originOf, useTheme } from "@/components/providers/theme-provider";
import { Tooltip } from "@/components/ui/tooltip";
import { usePresence } from "@/components/ui/use-presence";
import { useFocusTrap } from "@/components/ui/focus";
import { authToken } from "@/lib/api/client";
import { useIsClient } from "@/lib/api/auth";
import {
  DEFAULT_SETTINGS,
  THEME_COLORS,
  updateSettings,
  useSettingsSync,
  useUiSettings,
  type ContentWidth,
  type FontSize,
  type LayoutMode,
  type ThemeMode,
  type UiSettings,
} from "@/lib/settings/ui-settings";

/** Header button: opens the theme settings drawer. */
export function ThemeSettingsButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip content="Theme settings" side="bottom">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Theme settings"
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn(
            "group flex size-10 items-center justify-center rounded-lg border border-line text-muted transition-all duration-200 hover:bg-subtle hover:text-fg active:scale-95",
            open && "border-primary/40 bg-primary-soft text-primary",
          )}
        >
          <Settings2 className="size-[18px] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-90" />
        </button>
      </Tooltip>
      <ThemeSettingsDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function ThemeSettingsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { mounted, closing } = usePresence(open, 180);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(panelRef, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <div className={cn("absolute inset-0 bg-overlay/40", closing ? "animate-fade-out" : "animate-fade-in")} onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-[380px] flex-col border-l border-line bg-surface shadow-pop outline-none",
          closing ? "animate-drawer-out" : "animate-drawer-in",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-fg">Theme settings</h2>
            <p className="mt-0.5 text-sm text-muted">Applied instantly and saved to your account.</p>
          </div>
          <Tooltip content="Close" shortcut="Esc" side="left">
            <button type="button" onClick={onClose} className="-mr-1 rounded-lg p-1.5 text-faint transition-colors hover:bg-subtle hover:text-fg" aria-label="Close">
              <X className="size-5" />
            </button>
          </Tooltip>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <ThemeSettingsForm />
        </div>
        <SettingsFooter />
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- The settings themselves (drawer and Appearance page) ---------------- */

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Card-style radio option with a small picture of the result. */
function OptionCard({ active, disabled, label, onClick, children }: { active: boolean; disabled?: boolean; label: React.ReactNode; onClick: (el: HTMLElement) => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      disabled={disabled}
      onClick={(e) => onClick(e.currentTarget)}
      className={cn(
        "group rounded-xl border-2 p-1.5 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        active ? "border-primary bg-primary-soft/40" : "border-line enabled:hover:-translate-y-0.5 enabled:hover:border-line-strong",
      )}
    >
      {children}
      <span className="mt-1.5 flex items-center justify-between gap-1 px-1 pb-0.5">
        <span className={cn("flex items-center gap-1.5 text-xs [&_svg]:size-3.5", active ? "font-semibold text-fg" : "font-medium text-muted")}>{label}</span>
        <span className={cn("flex size-4 items-center justify-center rounded-full transition-all duration-200", active ? "scale-100 bg-primary text-primary-fg" : "scale-75 bg-subtle text-transparent")}>
          <Check className="size-2.5" strokeWidth={3} />
        </span>
      </span>
    </button>
  );
}

/** Small segmented choice (font size, width...). */
function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid rounded-lg border border-line bg-subtle p-0.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-2 py-1.5 text-xs font-medium transition-all duration-200",
            value === o.value ? "bg-surface text-fg shadow-card ring-1 ring-line" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Mini screen picture used by the mode and layout options. */
function MiniScreen({ className, layout = "vertical", collapsed }: { className?: string; layout?: LayoutMode; collapsed?: boolean }) {
  return (
    <div className={cn(className, "overflow-hidden rounded-lg border border-line bg-canvas")}>
      {layout === "vertical" ? (
        <div className="flex h-14">
          <div className={cn("space-y-1 border-r border-line bg-surface p-1.5", collapsed ? "w-3.5 px-1" : "w-1/4")}>
            <span className="block h-1.5 rounded-sm bg-primary" />
            <span className="block h-1 rounded-sm bg-subtle" />
            <span className="block h-1 rounded-sm bg-subtle" />
            <span className="block h-1 rounded-sm bg-subtle" />
          </div>
          <div className="flex-1 space-y-1.5 p-1.5">
            <span className="block h-1.5 w-1/2 rounded-sm bg-fg/60" />
            <div className="grid grid-cols-2 gap-1">
              <span className="h-5 rounded border border-line bg-surface" />
              <span className="h-5 rounded border border-line bg-surface" />
            </div>
          </div>
        </div>
      ) : (
        <div className="h-14">
          <div className="flex items-center gap-1 border-b border-line bg-surface px-1.5 py-1">
            <span className="h-1.5 w-3 rounded-sm bg-primary" />
            <span className="h-1 w-3 rounded-sm bg-subtle" />
            <span className="h-1 w-3 rounded-sm bg-subtle" />
            <span className="h-1 w-3 rounded-sm bg-subtle" />
          </div>
          <div className="space-y-1.5 p-1.5">
            <span className="block h-1.5 w-1/2 rounded-sm bg-fg/60" />
            <div className="grid grid-cols-3 gap-1">
              <span className="h-4 rounded border border-line bg-surface" />
              <span className="h-4 rounded border border-line bg-surface" />
              <span className="h-4 rounded border border-line bg-surface" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ThemeSettingsForm({ className }: { className?: string }) {
  const s = useUiSettings();
  const { setThemeMode, changeWithReveal } = useTheme();

  const modes: { value: ThemeMode; label: string; icon: React.ReactNode; preview: string }[] = [
    { value: "light", label: "Light", icon: <Sun />, preview: "light" },
    { value: "dark", label: "Dark", icon: <Moon />, preview: "dark" },
    { value: "system", label: "System", icon: <Laptop />, preview: "" },
  ];
  const reveal = (patch: Partial<UiSettings>, el: HTMLElement) => changeWithReveal(patch, originOf(el));

  return (
    <div className={cn("space-y-6", className)}>
      <Section title="Theme mode">
        <div role="radiogroup" aria-label="Theme mode" className="grid grid-cols-3 gap-2">
          {modes.map((m) => (
            <OptionCard key={m.value} active={s.theme_mode === m.value} label={<>{m.icon}{m.label}</>} onClick={(el) => setThemeMode(m.value, originOf(el))}>
              {m.value === "system" ? (
                <div className="relative">
                  <MiniScreen className="light" />
                  <MiniScreen className="dark absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
                </div>
              ) : (
                <MiniScreen className={m.preview} />
              )}
            </OptionCard>
          ))}
        </div>
      </Section>

      <Section title="Theme colour" hint="Buttons, links, active menu and highlights.">
        <div role="radiogroup" aria-label="Theme colour" className="grid grid-cols-8 gap-2">
          {THEME_COLORS.map((c) => {
            const active = s.theme_color === c.value;
            return (
              <Tooltip key={c.value} content={c.label}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={c.label}
                  onClick={(e) => !active && reveal({ theme_color: c.value }, e.currentTarget)}
                  style={{ backgroundColor: c.hex }}
                  className={cn(
                    "flex aspect-square w-full items-center justify-center rounded-full text-white ring-offset-2 ring-offset-surface transition-all duration-200",
                    active ? "scale-105 ring-2 ring-fg/50" : "hover:scale-110",
                  )}
                >
                  <Check className={cn("size-3.5 transition-all duration-200", active ? "scale-100 opacity-100" : "scale-50 opacity-0")} strokeWidth={3} />
                </button>
              </Tooltip>
            );
          })}
        </div>
      </Section>

      <Section title="Menu layout" hint="Phones always use the slide-out menu.">
        <div role="radiogroup" aria-label="Menu layout" className="grid grid-cols-2 gap-2">
          {(["vertical", "horizontal"] as LayoutMode[]).map((l) => (
            <OptionCard key={l} active={s.layout === l} label={l === "vertical" ? "Vertical" : "Horizontal"} onClick={(el) => s.layout !== l && reveal({ layout: l }, el)}>
              <MiniScreen layout={l} />
            </OptionCard>
          ))}
        </div>
      </Section>

      <Section title="Sidebar" hint={s.layout === "horizontal" ? "Only used with the vertical layout." : undefined}>
        <div role="radiogroup" aria-label="Sidebar" className="grid grid-cols-2 gap-2">
          {[false, true].map((c) => (
            <OptionCard
              key={String(c)}
              active={s.sidebar_collapsed === c}
              disabled={s.layout === "horizontal"}
              label={c ? "Icons only" : "Expanded"}
              onClick={() => updateSettings({ sidebar_collapsed: c })}
            >
              <MiniScreen collapsed={c} />
            </OptionCard>
          ))}
        </div>
      </Section>

      <Section title="Font size">
        <Segments<FontSize>
          label="Font size"
          value={s.font_size}
          onChange={(v) => updateSettings({ font_size: v })}
          options={[
            { value: "sm", label: "Small" },
            { value: "md", label: "Default" },
            { value: "lg", label: "Large" },
          ]}
        />
      </Section>

      <Section title="Content width" hint="Boxed keeps wide screens easy to read.">
        <Segments<ContentWidth>
          label="Content width"
          value={s.content_width}
          onChange={(v) => updateSettings({ content_width: v })}
          options={[
            { value: "boxed", label: "Boxed" },
            { value: "full", label: "Full width" },
          ]}
        />
      </Section>
    </div>
  );
}

/** Save state + reset. */
export function SettingsFooter({ className }: { className?: string }) {
  const s = useUiSettings();
  const sync = useSettingsSync();
  const isClient = useIsClient();
  const { changeWithReveal } = useTheme();
  const signedIn = isClient && !!authToken.get();
  const isDefault = JSON.stringify(s) === JSON.stringify(DEFAULT_SETTINGS);

  const status = !signedIn
    ? { icon: <Laptop />, text: "Saved on this device", tone: "text-muted" }
    : sync === "saving"
      ? { icon: <Loader2 className="animate-spin" />, text: "Saving…", tone: "text-muted" }
      : sync === "error"
        ? { icon: <AlertTriangle />, text: "Couldn't reach the server. Kept on this device; retried on the next change.", tone: "text-warning" }
        : { icon: <CloudCheck />, text: sync === "saved" ? "Saved to your account" : "Synced with your account", tone: sync === "saved" ? "text-success" : "text-muted" };

  return (
    <div className={cn("flex items-center justify-between gap-3 border-t border-line px-5 py-3.5", className)}>
      <p aria-live="polite" className={cn("flex min-w-0 items-center gap-1.5 text-xs transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0", status.tone)}>
        {status.icon}
        <span key={status.text} className="animate-fade-in">{status.text}</span>
      </p>
      <button
        type="button"
        disabled={isDefault}
        onClick={(e) => changeWithReveal(DEFAULT_SETTINGS, originOf(e.currentTarget))}
        className="flex shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-fg transition-all duration-200 hover:bg-subtle active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RotateCcw className="size-3.5" />
        Reset
      </button>
    </div>
  );
}
