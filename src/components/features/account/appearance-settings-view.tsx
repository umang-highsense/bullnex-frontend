"use client";

import { useState } from "react";
import { Check, Laptop, Moon, Palette, RotateCcw, Save, Sun, Type } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Field,
  PageHeader,
  SegmentedControl,
  Switch,
  Tooltip,
  useSimulatedAction,
} from "@/components/ui";
import { useTheme, type Theme } from "@/components/providers/theme-provider";
import { useToast } from "@/components/providers/toast-provider";
import { cn } from "@/lib/utils";

type Accent = "primary" | "info" | "success" | "warning" | "danger";
type ButtonStyle = "solid" | "soft" | "outline";
type HeadingTone = "default" | "accent";
type TextSize = "sm" | "md" | "lg";
type Density = "comfortable" | "compact";

interface Prefs {
  accent: Accent;
  buttonStyle: ButtonStyle;
  headingTone: HeadingTone;
  textSize: TextSize;
  density: Density;
  reduceMotion: boolean;
}

const DEFAULTS: Prefs = { accent: "primary", buttonStyle: "solid", headingTone: "default", textSize: "md", density: "comfortable", reduceMotion: false };

const ACCENTS: { value: Accent; label: string; solid: string; soft: string; text: string; border: string }[] = [
  { value: "primary", label: "Midnight blue", solid: "bg-primary text-primary-fg", soft: "bg-primary-soft text-primary", text: "text-primary", border: "border-primary" },
  { value: "info", label: "Sky", solid: "bg-info text-white", soft: "bg-info-soft text-info", text: "text-info", border: "border-info" },
  { value: "success", label: "Emerald", solid: "bg-success text-white", soft: "bg-success-soft text-success", text: "text-success", border: "border-success" },
  { value: "warning", label: "Amber", solid: "bg-warning text-white", soft: "bg-warning-soft text-warning", text: "text-warning", border: "border-warning" },
  { value: "danger", label: "Ruby", solid: "bg-danger text-white", soft: "bg-danger-soft text-danger", text: "text-danger", border: "border-danger" },
];

const textSizeClass: Record<TextSize, string> = { sm: "text-xs", md: "text-sm", lg: "text-base" };

export function AppearanceSettingsView() {
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const [saved, setSaved] = useState<Prefs>(DEFAULTS);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const dirty = JSON.stringify(saved) !== JSON.stringify(prefs);
  const accent = ACCENTS.find((a) => a.value === prefs.accent) ?? ACCENTS[0];
  const set = (patch: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...patch }));
  // Save spinner on the Save button only; preferences commit when it ends.
  const saving = useSimulatedAction(550);

  const pickTheme = (t: Theme | "system", el?: HTMLElement) => {
    const next: Theme = t === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : t;
    const r = el?.getBoundingClientRect();
    setTheme(next, r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined);
    toast({ title: `${next === "dark" ? "Dark" : "Light"} theme applied`, description: t === "system" ? "Matched your system setting" : undefined, tone: "info" });
  };

  const themes: { value: Theme | "system"; label: string; icon: React.ReactNode; preview: string }[] = [
    { value: "light", label: "Light", icon: <Sun />, preview: "" },
    { value: "dark", label: "Dark", icon: <Moon />, preview: "dark" },
    { value: "system", label: "Match system", icon: <Laptop />, preview: "" },
  ];

  const btnClass = {
    solid: accent.solid,
    soft: accent.soft,
    outline: cn("border bg-surface", accent.border, accent.text),
  }[prefs.buttonStyle];

  return (
    <>
      <PageHeader
        title="Appearance"
        description="Change how your dashboard looks and feels."
        breadcrumbs={[{ label: "Settings" }, { label: "Appearance" }]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader icon={<Sun />} title="Theme" description="Applied instantly across the whole app." />
            <CardBody>
              <div role="radiogroup" aria-label="Theme" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {themes.map((t) => {
                  const active = t.value === theme;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={(e) => pickTheme(t.value, e.currentTarget)}
                      className={cn(
                        "group rounded-xl border-2 p-2 text-left transition-all duration-200 hover:-translate-y-0.5",
                        active ? "border-primary shadow-pop" : "border-line hover:border-line-strong",
                      )}
                    >
                      <div className={cn(t.preview, "overflow-hidden rounded-lg border border-line bg-canvas")}>
                        <div className="flex h-24">
                          <div className="w-1/4 space-y-1.5 border-r border-line bg-surface p-2">
                            <span className="block h-2 w-3/4 rounded bg-primary" />
                            <span className="block h-1.5 rounded bg-subtle" />
                            <span className="block h-1.5 rounded bg-subtle" />
                            <span className="block h-1.5 rounded bg-subtle" />
                          </div>
                          <div className="flex-1 space-y-2 p-2">
                            <span className="block h-2 w-1/2 rounded bg-fg/70" />
                            <div className="grid grid-cols-2 gap-1.5">
                              <span className="h-8 rounded-md border border-line bg-surface" />
                              <span className="h-8 rounded-md border border-line bg-surface" />
                            </div>
                            <div className="flex gap-1">
                              <span className="h-1.5 w-6 rounded bg-success" />
                              <span className="h-1.5 w-4 rounded bg-danger" />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between px-1">
                        <span className="flex items-center gap-2 text-sm font-medium text-fg [&_svg]:size-4">
                          {t.icon}
                          {t.label}
                        </span>
                        <span
                          className={cn(
                            "flex size-5 items-center justify-center rounded-full transition-all",
                            active ? "scale-100 bg-primary text-primary-fg" : "scale-75 bg-subtle text-transparent",
                          )}
                        >
                          <Check className="size-3" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader icon={<Palette />} title="Colours" description="Accent used for buttons, links and headings." />
            <CardBody className="space-y-5">
              <Field label="Theme colour">
                <div role="radiogroup" aria-label="Theme colour" className="flex flex-wrap gap-3">
                  {ACCENTS.map((a) => (
                    <Tooltip key={a.value} content={a.label}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={prefs.accent === a.value}
                        aria-label={a.label}
                        onClick={() => set({ accent: a.value })}
                        className={cn(
                          "flex size-10 items-center justify-center rounded-full ring-offset-2 ring-offset-surface transition-all",
                          a.solid,
                          prefs.accent === a.value ? "ring-2 ring-fg/40" : "hover:scale-110",
                        )}
                      >
                        {prefs.accent === a.value && <Check className="size-4" />}
                      </button>
                    </Tooltip>
                  ))}
                </div>
              </Field>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Buttons">
                  <SegmentedControl
                    options={[
                      { value: "solid", label: "Solid" },
                      { value: "soft", label: "Soft" },
                      { value: "outline", label: "Outline" },
                    ]}
                    value={prefs.buttonStyle}
                    onChange={(v) => set({ buttonStyle: v as ButtonStyle })}
                    className="w-full"
                  />
                </Field>
                <Field label="Heading colour">
                  <SegmentedControl
                    options={[
                      { value: "default", label: "Default" },
                      { value: "accent", label: "Accent" },
                    ]}
                    value={prefs.headingTone}
                    onChange={(v) => set({ headingTone: v as HeadingTone })}
                    className="w-full"
                  />
                </Field>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader icon={<Type />} title="Text & layout" description="Readability and spacing." />
            <CardBody className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Text size">
                  <SegmentedControl
                    options={[
                      { value: "sm", label: "Small" },
                      { value: "md", label: "Default" },
                      { value: "lg", label: "Large" },
                    ]}
                    value={prefs.textSize}
                    onChange={(v) => set({ textSize: v as TextSize })}
                    className="w-full"
                  />
                </Field>
                <Field label="Density">
                  <SegmentedControl
                    options={[
                      { value: "comfortable", label: "Comfortable" },
                      { value: "compact", label: "Compact" },
                    ]}
                    value={prefs.density}
                    onChange={(v) => set({ density: v as Density })}
                    className="w-full"
                  />
                </Field>
              </div>
              <Switch
                label="Reduce motion"
                description="Minimise animations such as sliding tabs and card lifts."
                checked={prefs.reduceMotion}
                onCheckedChange={(c) => set({ reduceMotion: c })}
                className="rounded-lg border border-line p-3"
              />
            </CardBody>
            <CardFooter className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted">{saving.pending ? "Saving..." : dirty ? "You have unsaved changes" : "All changes saved"}</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={saving.pending}
                  onClick={() => {
                    setPrefs(DEFAULTS);
                    toast({ title: "Defaults restored", description: "Save to keep them", tone: "info" });
                  }}
                >
                  <RotateCcw />
                  Defaults
                </Button>
                <Button
                  disabled={!dirty && !saving.pending}
                  loading={saving.pending}
                  onClick={() => {
                    const next = prefs;
                    const label = accent.label;
                    saving.run(() => {
                      setSaved(next);
                      toast({ title: "Appearance saved", description: `${label} accent · ${next.buttonStyle} buttons` });
                    });
                  }}
                >
                  {!saving.pending && <Save />}
                  Save
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>

        <div className="xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardHeader title="Live preview" description="How your choices look." actions={<Badge tone="neutral">{theme === "dark" ? "Dark" : "Light"}</Badge>} />
            <CardBody className={cn("space-y-4", textSizeClass[prefs.textSize], prefs.density === "compact" && "space-y-2 py-3")}>
              <div>
                <p className={cn("text-lg font-semibold", prefs.headingTone === "accent" ? accent.text : "text-fg")}>Portfolio overview</p>
                <p className="text-muted">Today&apos;s M2M across all segments.</p>
              </div>
              <div className={cn("grid grid-cols-2 gap-3", prefs.density === "compact" && "gap-2")}>
                <div className={cn("rounded-lg border border-line", prefs.density === "compact" ? "p-2" : "p-3")}>
                  <p className="text-muted">Net P&amp;L</p>
                  <p className="font-semibold text-success tabular-nums">+₹1,84,250</p>
                </div>
                <div className={cn("rounded-lg border border-line", prefs.density === "compact" ? "p-2" : "p-3")}>
                  <p className="text-muted">Margin used</p>
                  <p className="font-semibold text-fg tabular-nums">62%</p>
                </div>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
                <div className={cn("h-full w-3/5 rounded-full", accent.solid.split(" ")[0])} />
              </div>
              <div className="flex flex-wrap gap-2">
                <span className={cn("inline-flex h-9 items-center rounded-lg px-4 font-medium", btnClass)}>Place order</span>
                <span className={cn("inline-flex h-9 items-center rounded-lg px-3 font-medium", accent.text)}>View ledger →</span>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
