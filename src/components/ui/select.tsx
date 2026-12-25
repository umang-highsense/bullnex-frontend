"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClass } from "./input";
import { Popover } from "./popover";

export interface Option {
  value: string;
  label: string;
  /** Second line / right-aligned hint (e.g. client code, segment). */
  description?: string;
  disabled?: boolean;
}

/** Accepts ["NSE","MCX"] or [{value,label}]. */
export type OptionsInput = ReadonlyArray<string | Option>;

export function toOptions(options: OptionsInput): Option[] {
  return options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
}

/** Close a popover when clicking outside of `ref`. */
export function useClickOutside<T extends HTMLElement>(onOutside: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [onOutside]);
  return ref;
}

const SEARCH_THRESHOLD = 7;

function triggerClass(size: "sm" | "md", invalid?: boolean, empty?: boolean) {
  return cn(
    controlClass,
    "group flex items-center justify-between gap-2 px-3 text-left",
    size === "sm" ? "h-8 text-xs" : "h-10",
    empty && "text-faint",
    invalid && "border-danger",
  );
}

/* ------------------------------------------------------------------ */
/* Option list with search + keyboard navigation (shared)             */
/* ------------------------------------------------------------------ */

function OptionList({
  options,
  searchable,
  isSelected,
  onPick,
  multiple,
  header,
  loading,
}: {
  options: Option[];
  searchable: boolean;
  isSelected: (v: string) => boolean;
  onPick: (o: Option) => void;
  multiple?: boolean;
  header?: React.ReactNode;
  loading?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? options.filter((o) => o.label.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q))
      : options;
  }, [options, query]);

  const active = Math.min(cursor, Math.max(0, filtered.length - 1));

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor(Math.min(active + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor(Math.max(active - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = filtered[active];
      if (o && !o.disabled) onPick(o);
    }
  }

  return (
    <div className="flex min-h-0 flex-col" onKeyDown={onKeyDown}>
      {searchable ? (
        <div className="border-b border-line p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              placeholder="Search..."
              className="h-8 w-full rounded-md border border-line bg-subtle/60 pl-8 pr-2 text-sm text-fg placeholder:text-faint focus:border-primary focus:bg-surface focus:outline-none"
              aria-controls={listId}
              aria-label="Search options"
            />
          </div>
        </div>
      ) : (
        // Hidden focus target so keyboard navigation works without a search box.
        <input autoFocus readOnly className="sr-only" aria-hidden tabIndex={-1} />
      )}
      {header}
      <ul ref={listRef} id={listId} role="listbox" aria-multiselectable={multiple} className="min-h-0 flex-1 overflow-y-auto p-1">
        {filtered.map((o, i) => {
          const selected = isSelected(o.value);
          return (
            <li key={o.value} role="option" aria-selected={selected} aria-disabled={o.disabled}>
              <button
                type="button"
                data-index={i}
                disabled={o.disabled}
                onMouseEnter={() => setCursor(i)}
                onClick={() => onPick(o)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors disabled:opacity-40",
                  i === active ? "bg-subtle" : "",
                  selected && !multiple ? "font-medium text-primary" : "text-fg",
                )}
              >
                {multiple && <CheckMark checked={selected} />}
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.description && <span className="shrink-0 text-xs text-faint">{o.description}</span>}
                {!multiple && selected && <Check className="size-4 shrink-0 text-primary" />}
              </button>
            </li>
          );
        })}
        {filtered.length === 0 &&
          (loading ? (
            <li className="flex items-center justify-center gap-2 px-2.5 py-6 text-sm text-muted">
              <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
              Loading...
            </li>
          ) : (
            <li className="px-2.5 py-6 text-center text-sm text-muted">{query ? `No results for “${query}”` : "No options"}</li>
          ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Select (single)                                                     */
/* ------------------------------------------------------------------ */

export interface SelectProps {
  options: OptionsInput;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  /** Show a search box (default: automatically when there are 7+ options). */
  searchable?: boolean;
  /** Show an × to clear the value. */
  clearable?: boolean;
  size?: "sm" | "md";
  invalid?: boolean;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  "aria-label"?: string;
  /** Give this field first focus inside a Modal / form. */
  "data-autofocus"?: boolean;
  /** Called each time the list opens (e.g. load the options only when first needed). */
  onOpen?: () => void;
  /** Options are being loaded: shows a spinner in the list. */
  loading?: boolean;
}

/**
 * The one dropdown used everywhere: searchable, keyboard friendly,
 * works inside modals and tables. Controlled (value) or uncontrolled (defaultValue).
 */
export function Select({
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Select",
  searchable,
  clearable,
  size = "md",
  invalid,
  disabled,
  id,
  name,
  className,
  "aria-label": ariaLabel,
  "data-autofocus": autoFocusField,
  onOpen,
  loading,
}: SelectProps) {
  const [open, setOpenState] = useState(false);
  const setOpen = (next: boolean | ((o: boolean) => boolean)) =>
    setOpenState((o) => {
      const v = typeof next === "function" ? next(o) : next;
      if (v && !o) queueMicrotask(() => onOpen?.());
      return v;
    });
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const anchorRef = useRef<HTMLButtonElement>(null);
  const opts = useMemo(() => toOptions(options), [options]);
  const selected = opts.find((o) => o.value === current);

  function set(v: string) {
    if (value === undefined) setInner(v);
    onChange?.(v);
  }

  return (
    <div className={cn("relative w-full", className)}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={anchorRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if ((e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={triggerClass(size, invalid, !selected)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        data-autofocus={autoFocusField || undefined}
      >
        <span className="min-w-0 truncate">{selected ? selected.label : placeholder}</span>
        <span className="flex shrink-0 items-center gap-1">
          {clearable && selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                set("");
              }}
              className="rounded p-0.5 text-faint transition-colors hover:text-fg"
              aria-label="Clear"
            >
              <X className="size-3.5" />
            </span>
          )}
          <ChevronDown className={cn("size-4 text-faint transition-transform duration-200", open && "rotate-180 text-primary")} />
        </span>
      </button>

      <Popover anchorRef={anchorRef} open={open} onClose={() => setOpen(false)}>
        <OptionList
          options={opts}
          searchable={searchable ?? opts.length >= SEARCH_THRESHOLD}
          isSelected={(v) => v === current}
          loading={loading}
          onPick={(o) => {
            set(o.value);
            setOpen(false);
            anchorRef.current?.focus();
          }}
        />
      </Popover>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MultiSelect                                                         */
/* ------------------------------------------------------------------ */

export interface MultiSelectProps {
  options: OptionsInput;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  /** Show a search box (default: automatically when there are 7+ options). */
  searchable?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "data-autofocus"?: boolean;
}

/** Checkbox dropdown for picking several values (segments, clients, scripts...). */
export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = "Select",
  searchable,
  size = "md",
  disabled,
  id,
  className,
  "aria-label": ariaLabel,
  "data-autofocus": autoFocusField,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const opts = useMemo(() => toOptions(options), [options]);
  const allSelected = opts.length > 0 && value.length === opts.length;

  const summary =
    value.length === 0
      ? placeholder
      : allSelected
        ? "All selected"
        : value.length <= 2
          ? opts.filter((o) => value.includes(o.value)).map((o) => o.label).join(", ")
          : `${value.length} selected`;

  return (
    <div className={cn("relative w-full", className)}>
      <button
        ref={anchorRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={triggerClass(size, false, value.length === 0)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        data-autofocus={autoFocusField || undefined}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{summary}</span>
          {value.length > 2 && !allSelected && (
            <span className="rounded-full bg-primary-soft px-1.5 text-[11px] font-semibold leading-[18px] text-primary">{value.length}</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {value.length > 0 && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange([]);
              }}
              className="rounded p-0.5 text-faint transition-colors hover:text-fg"
              aria-label="Clear selection"
            >
              <X className="size-3.5" />
            </span>
          )}
          <ChevronDown className={cn("size-4 text-faint transition-transform duration-200", open && "rotate-180 text-primary")} />
        </span>
      </button>

      <Popover anchorRef={anchorRef} open={open} onClose={() => setOpen(false)}>
        <OptionList
          multiple
          options={opts}
          searchable={searchable ?? opts.length >= SEARCH_THRESHOLD}
          isSelected={(v) => value.includes(v)}
          onPick={(o) => onChange(value.includes(o.value) ? value.filter((x) => x !== o.value) : [...value, o.value])}
          header={
            <div className="flex items-center justify-between border-b border-line px-3 py-1.5 text-xs">
              <button
                type="button"
                onClick={() => onChange(allSelected ? [] : opts.filter((o) => !o.disabled).map((o) => o.value))}
                className="font-medium text-primary hover:underline"
              >
                {allSelected ? "Deselect all" : "Select all"}
              </button>
              <span className="text-muted">{value.length} selected</span>
            </div>
          }
        />
      </Popover>
    </div>
  );
}

function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded border transition-colors duration-150",
        checked ? "border-primary bg-primary text-primary-fg" : "border-line-strong",
      )}
    >
      <Check className={cn("size-3 transition-transform duration-150", checked ? "scale-100" : "scale-0")} strokeWidth={3} />
    </span>
  );
}
