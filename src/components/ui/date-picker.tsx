"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClass } from "./input";
import { Popover } from "./popover";

/* ------------------------------------------------------------------ */
/* Date helpers. Values are plain strings:                            */
/*   date "2026-12-11", time "09:15", datetime "2026-12-11T09:15"      */
/* ------------------------------------------------------------------ */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(s?: string): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** "2026-12-11" -> "11 Dec 2026" */
export function formatDate(s?: string) {
  const d = parseISODate(s);
  return d ? `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : "";
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date | null, b: Date | null) => !!a && !!b && toISODate(a) === toISODate(b);

function triggerClass(size: "sm" | "md", empty: boolean, open: boolean, invalid?: boolean) {
  return cn(
    controlClass,
    "group flex items-center gap-2 px-3 text-left",
    size === "sm" ? "h-8 text-xs" : "h-10",
    empty && "text-faint",
    open && "border-primary ring-4 ring-ring",
    invalid && "border-danger",
  );
}

function ClearButton({ onClear }: { onClear: () => void }) {
  return (
    <span
      role="button"
      tabIndex={-1}
      onClick={(e) => {
        e.stopPropagation();
        onClear();
      }}
      className="ml-auto rounded p-0.5 text-faint transition-colors hover:text-fg"
      aria-label="Clear"
    >
      <X className="size-3.5" />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Calendar                                                            */
/* ------------------------------------------------------------------ */

export interface CalendarProps {
  value?: string;
  onSelect: (iso: string) => void;
  /** Range highlight (DateRangePicker). */
  rangeStart?: string;
  rangeEnd?: string;
  min?: string;
  max?: string;
  /** Month shown first (defaults to the value or today). */
  initialMonth?: string;
}

export function Calendar({ value, onSelect, rangeStart, rangeEnd, min, max, initialMonth }: CalendarProps) {
  const start = parseISODate(initialMonth ?? value ?? rangeStart) ?? new Date();
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const [mode, setMode] = useState<"days" | "months">("days");
  const [hover, setHover] = useState<string | null>(null);
  const [dir, setDir] = useState<"left" | "right" | null>(null);

  const today = new Date();
  const selected = parseISODate(value);
  const minD = parseISODate(min);
  const maxD = parseISODate(max);
  const rs = parseISODate(rangeStart);
  const reEnd = parseISODate(rangeEnd ?? (rangeStart && !rangeEnd ? (hover ?? undefined) : undefined));

  const days = useMemo(() => {
    const first = new Date(view.y, view.m, 1);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const gridStart = addDays(first, -offset);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  }, [view]);

  const move = (delta: number) => {
    setDir(delta > 0 ? "right" : "left");
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };

  const navBtn = "flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-fg";

  return (
    <div className="w-[17.5rem] select-none p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className={navBtn} onClick={() => (mode === "days" ? move(-1) : setView((v) => ({ ...v, y: v.y - 1 })))} aria-label="Previous">
          <ChevronLeft className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => setMode((m) => (m === "days" ? "months" : "days"))}
          className="rounded-lg px-2.5 py-1 text-sm font-semibold text-fg transition-colors hover:bg-subtle"
        >
          {mode === "days" ? `${MONTHS[view.m]} ${view.y}` : view.y}
        </button>
        <button type="button" className={navBtn} onClick={() => (mode === "days" ? move(1) : setView((v) => ({ ...v, y: v.y + 1 })))} aria-label="Next">
          <ChevronRight className="size-4" />
        </button>
      </div>

      {mode === "months" ? (
        <div className="grid animate-fade-in grid-cols-3 gap-1.5 py-1">
          {MONTHS.map((name, i) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setView((v) => ({ ...v, m: i }));
                setMode("days");
              }}
              className={cn(
                "rounded-lg py-2.5 text-sm transition-colors",
                i === view.m ? "bg-primary text-primary-fg" : "text-fg hover:bg-subtle",
              )}
            >
              {name}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium uppercase text-faint">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>
          <div
            key={`${view.y}-${view.m}`}
            className={cn(
              "grid grid-cols-7 gap-y-0.5",
              dir === "right" && "animate-[rise-in_0.2s_ease-out]",
              dir === "left" && "animate-[rise-in_0.2s_ease-out]",
            )}
            onMouseLeave={() => setHover(null)}
          >
            {days.map((d) => {
              const iso = toISODate(d);
              const outside = d.getMonth() !== view.m;
              const disabled = (minD && d < minD) || (maxD && d > maxD);
              const isSel = sameDay(d, selected) || sameDay(d, rs) || (!!rangeEnd && sameDay(d, reEnd));
              const lo = rs && reEnd ? (rs < reEnd ? rs : reEnd) : null;
              const hi = rs && reEnd ? (rs < reEnd ? reEnd : rs) : null;
              const inRange = lo && hi && d > lo && d < hi;
              return (
                <div key={iso} className={cn("flex justify-center", inRange && "bg-primary-soft")}>
                  <button
                    type="button"
                    disabled={!!disabled}
                    onMouseEnter={() => setHover(iso)}
                    onClick={() => onSelect(iso)}
                    className={cn(
                      "relative flex size-9 items-center justify-center rounded-lg text-sm tabular-nums transition-all duration-150 disabled:pointer-events-none disabled:opacity-30",
                      outside ? "text-faint" : "text-fg",
                      isSel ? "bg-primary font-semibold text-primary-fg shadow-sm" : "hover:bg-subtle",
                      !isSel && sameDay(d, today) && "font-semibold text-primary ring-1 ring-inset ring-primary/40",
                    )}
                  >
                    {d.getDate()}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DatePicker                                                          */
/* ------------------------------------------------------------------ */

export interface DatePickerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  clearable?: boolean;
  size?: "sm" | "md";
  invalid?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  /** Give this field first focus inside a Modal / form. */
  "data-autofocus"?: boolean;
}

/** Calendar date field. Value is "YYYY-MM-DD"; shows "11 Dec 2026". */
export function DatePicker({
  value,
  defaultValue,
  onChange,
  placeholder = "Select date",
  min,
  max,
  clearable = true,
  size = "md",
  invalid,
  disabled,
  id,
  className,
  "aria-label": ariaLabel,
  "data-autofocus": autoFocusField,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const anchorRef = useRef<HTMLButtonElement>(null);

  const set = (v: string) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
  };

  return (
    <div className={cn("relative w-full", className)}>
      <button
        ref={anchorRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={triggerClass(size, !current, open, invalid)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        data-autofocus={autoFocusField || undefined}
      >
        <CalendarDays className={cn("size-4 shrink-0 transition-colors", open ? "text-primary" : "text-faint")} />
        <span className="truncate tabular-nums">{current ? formatDate(current) : placeholder}</span>
        {clearable && current && !disabled && <ClearButton onClear={() => set("")} />}
      </button>
      <Popover anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} width="auto">
        <Calendar
          value={current}
          min={min}
          max={max}
          onSelect={(iso) => {
            set(iso);
            setOpen(false);
          }}
        />
        <div className="flex items-center justify-between border-t border-line px-3 py-2">
          <button type="button" className="text-xs font-medium text-muted transition-colors hover:text-fg" onClick={() => { set(""); setOpen(false); }}>
            Clear
          </button>
          <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => { set(toISODate(new Date())); setOpen(false); }}>
            Today
          </button>
        </div>
      </Popover>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DateRangePicker                                                     */
/* ------------------------------------------------------------------ */

export interface DateRange {
  from: string;
  to: string;
}

const PRESETS: { label: string; range: () => DateRange }[] = [
  { label: "Today", range: () => { const t = toISODate(new Date()); return { from: t, to: t }; } },
  { label: "Yesterday", range: () => { const y = toISODate(addDays(new Date(), -1)); return { from: y, to: y }; } },
  { label: "Last 7 days", range: () => ({ from: toISODate(addDays(new Date(), -6)), to: toISODate(new Date()) }) },
  {
    label: "This week",
    range: () => {
      const t = new Date();
      return { from: toISODate(addDays(t, -((t.getDay() + 6) % 7))), to: toISODate(t) };
    },
  },
  {
    label: "This month",
    range: () => {
      const t = new Date();
      return { from: toISODate(new Date(t.getFullYear(), t.getMonth(), 1)), to: toISODate(t) };
    },
  },
  { label: "Last 30 days", range: () => ({ from: toISODate(addDays(new Date(), -29)), to: toISODate(new Date()) }) },
];

export interface DateRangePickerProps {
  value?: DateRange;
  defaultValue?: DateRange;
  onChange?: (range: DateRange) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  /** Give this field first focus inside a Modal / form. */
  "data-autofocus"?: boolean;
}

/** From–To date field with quick presets (Today, This week, Last 30 days...). */
export function DateRangePicker({
  value,
  defaultValue,
  onChange,
  placeholder = "Select date range",
  min,
  max,
  size = "md",
  disabled,
  className,
  id,
  "aria-label": ariaLabel,
  "data-autofocus": autoFocusField,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState<DateRange>(defaultValue ?? { from: "", to: "" });
  const current = value ?? inner;
  const [draft, setDraft] = useState<DateRange>(current);
  const anchorRef = useRef<HTMLButtonElement>(null);

  const commit = (r: DateRange) => {
    if (value === undefined) setInner(r);
    onChange?.(r);
  };

  const openPicker = () => {
    setDraft(current);
    setOpen((o) => !o);
  };

  const pick = (iso: string) => {
    if (!draft.from || draft.to) {
      setDraft({ from: iso, to: "" });
    } else {
      const r = iso < draft.from ? { from: iso, to: draft.from } : { from: draft.from, to: iso };
      setDraft(r);
      commit(r);
      setOpen(false);
    }
  };

  const label = current.from
    ? current.to && current.to !== current.from
      ? `${formatDate(current.from)} – ${formatDate(current.to)}`
      : formatDate(current.from)
    : placeholder;

  return (
    <div className={cn("relative w-full", className)}>
      <button
        ref={anchorRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={openPicker}
        className={triggerClass(size, !current.from, open)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        data-autofocus={autoFocusField || undefined}
      >
        <CalendarDays className={cn("size-4 shrink-0 transition-colors", open ? "text-primary" : "text-faint")} />
        <span className="truncate tabular-nums">{label}</span>
        {current.from && !disabled && <ClearButton onClear={() => commit({ from: "", to: "" })} />}
      </button>
      <Popover anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} width="auto">
        <div className="flex flex-col sm:flex-row">
          <div className="flex gap-1 overflow-x-auto border-b border-line p-2 sm:w-36 sm:flex-col sm:border-b-0 sm:border-r">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  const r = p.range();
                  setDraft(r);
                  commit(r);
                  setOpen(false);
                }}
                className="shrink-0 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-muted transition-colors hover:bg-subtle hover:text-fg sm:text-sm"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div>
            <Calendar rangeStart={draft.from} rangeEnd={draft.to || undefined} min={min} max={max} onSelect={pick} />
            <p className="border-t border-line px-3 py-2 text-xs text-muted">
              {!draft.from || draft.to ? "Pick a start date" : `From ${formatDate(draft.from)}: pick an end date`}
            </p>
          </div>
        </div>
      </Popover>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TimePicker                                                          */
/* ------------------------------------------------------------------ */

function TimeColumns({
  value,
  onChange,
  minuteStep,
  withSeconds,
}: {
  value: string;
  onChange: (v: string) => void;
  minuteStep: number;
  withSeconds?: boolean;
}) {
  const [h = "", m = "", s = "00"] = value ? value.split(":") : [];
  const hours = Array.from({ length: 24 }, (_, i) => pad(i));
  const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => pad(i * minuteStep));
  const seconds = Array.from({ length: 60 }, (_, i) => pad(i));

  const cols: { key: string; items: string[]; current: string; set: (v: string) => void }[] = [
    { key: "HH", items: hours, current: h, set: (v) => onChange([v, m || "00", ...(withSeconds ? [s] : [])].join(":")) },
    { key: "MM", items: minutes, current: m, set: (v) => onChange([h || "00", v, ...(withSeconds ? [s] : [])].join(":")) },
    ...(withSeconds
      ? [{ key: "SS", items: seconds, current: s, set: (v: string) => onChange([h || "00", m || "00", v].join(":")) }]
      : []),
  ];

  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    refs.current.forEach((col) => col?.querySelector<HTMLElement>("[data-active=true]")?.scrollIntoView({ block: "center" }));
  }, []);

  return (
    <div className="flex divide-x divide-line">
      {cols.map((c, ci) => (
        <div key={c.key} className="w-16">
          <p className="border-b border-line py-1.5 text-center text-[11px] font-semibold text-faint">{c.key}</p>
          <div ref={(el) => { refs.current[ci] = el; }} className="h-52 overflow-y-auto p-1 [scrollbar-width:none]">
            {c.items.map((v) => (
              <button
                key={v}
                type="button"
                data-active={v === c.current}
                onClick={(e) => {
                  c.set(v);
                  e.currentTarget.scrollIntoView({ block: "center", behavior: "smooth" });
                }}
                className={cn(
                  "w-full rounded-md py-1.5 text-sm tabular-nums transition-colors",
                  v === c.current ? "bg-primary font-semibold text-primary-fg" : "text-fg hover:bg-subtle",
                )}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export interface TimePickerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (time: string) => void;
  placeholder?: string;
  /** Minute list step, e.g. 5 -> 00, 05, 10... */
  minuteStep?: number;
  withSeconds?: boolean;
  clearable?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  /** Give this field first focus inside a Modal / form. */
  "data-autofocus"?: boolean;
}

/** 24-hour time field ("09:15" or "09:15:00"). */
export function TimePicker({
  value,
  defaultValue,
  onChange,
  placeholder = "Select time",
  minuteStep = 1,
  withSeconds,
  clearable = true,
  size = "md",
  disabled,
  className,
  id,
  "aria-label": ariaLabel,
  "data-autofocus": autoFocusField,
}: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const anchorRef = useRef<HTMLButtonElement>(null);
  const set = (v: string) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
  };

  return (
    <div className={cn("relative w-full", className)}>
      <button
        ref={anchorRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={triggerClass(size, !current, open)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        data-autofocus={autoFocusField || undefined}
      >
        <Clock className={cn("size-4 shrink-0 transition-colors", open ? "text-primary" : "text-faint")} />
        <span className="truncate tabular-nums">{current || placeholder}</span>
        {clearable && current && !disabled && <ClearButton onClear={() => set("")} />}
      </button>
      <Popover anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} width="auto">
        <TimeColumns value={current} onChange={set} minuteStep={minuteStep} withSeconds={withSeconds} />
        <div className="flex items-center justify-between border-t border-line px-3 py-2">
          <button
            type="button"
            className="text-xs font-medium text-muted transition-colors hover:text-fg"
            onClick={() => {
              const d = new Date();
              set([pad(d.getHours()), pad(d.getMinutes()), ...(withSeconds ? [pad(d.getSeconds())] : [])].join(":"));
            }}
          >
            Now
          </button>
          <button type="button" className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-fg transition-colors hover:bg-primary-hover" onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
      </Popover>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DateTimePicker                                                      */
/* ------------------------------------------------------------------ */

export interface DateTimePickerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  minuteStep?: number;
  min?: string;
  max?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  /** Give this field first focus inside a Modal / form. */
  "data-autofocus"?: boolean;
}

/** Date + time in one field. Value "YYYY-MM-DDTHH:mm". */
export function DateTimePicker({
  value,
  defaultValue,
  onChange,
  placeholder = "Select date & time",
  minuteStep = 1,
  min,
  max,
  size = "md",
  disabled,
  className,
  id,
  "aria-label": ariaLabel,
  "data-autofocus": autoFocusField,
}: DateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [date = "", time = ""] = current ? current.split("T") : [];

  const set = (d: string, t: string) => {
    const v = d ? `${d}T${t || "09:15"}` : "";
    if (value === undefined) setInner(v);
    onChange?.(v);
  };

  return (
    <div className={cn("relative w-full", className)}>
      <button
        ref={anchorRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={triggerClass(size, !current, open)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        data-autofocus={autoFocusField || undefined}
      >
        <CalendarDays className={cn("size-4 shrink-0 transition-colors", open ? "text-primary" : "text-faint")} />
        <span className="truncate tabular-nums">{current ? `${formatDate(date)}, ${time}` : placeholder}</span>
        {current && !disabled && <ClearButton onClear={() => set("", "")} />}
      </button>
      <Popover anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} width="auto">
        <div className="flex flex-col sm:flex-row">
          <Calendar value={date} min={min} max={max} onSelect={(d) => set(d, time)} />
          <div className="border-t border-line sm:border-l sm:border-t-0">
            <TimeColumns value={time} onChange={(t) => set(date || toISODate(new Date()), t)} minuteStep={minuteStep} />
          </div>
        </div>
        <div className="flex justify-end border-t border-line px-3 py-2">
          <button type="button" className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-fg transition-colors hover:bg-primary-hover" onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
      </Popover>
    </div>
  );
}
