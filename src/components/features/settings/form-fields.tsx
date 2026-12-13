"use client";

import {
  CheckboxGroup,
  DatePicker,
  DateRangePicker,
  Field,
  FormGrid,
  Input,
  MultiSelect,
  RadioGroup,
  SegmentedControl,
  Select,
  Textarea,
  TimePicker,
  formatDate,
  toOptions,
  type OptionsInput,
} from "@/components/ui";
import type { FieldValue, FormValues } from "@/lib/mock/settings";
import { cn } from "@/lib/utils";

export type { FieldValue, FormValues };

export type FieldType =
  | "text"
  | "number"
  | "select"
  | "multiselect"
  | "date"
  | "daterange"
  | "time"
  | "radio"
  | "segmented"
  | "checkboxes"
  | "textarea";

/** Config for one form or filter control. */
export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  /** Static options, or options that depend on the other values (e.g. scripts of the chosen market). */
  options?: OptionsInput | ((values: FormValues) => OptionsInput);
  placeholder?: string;
  required?: boolean;
  hint?: string;
  defaultValue?: FieldValue;
  /** Take the whole row of the grid. */
  full?: boolean;
  /** Show the field only when this returns true. */
  showIf?: (values: FormValues) => boolean;
  /** Clear these fields when this one changes (e.g. market → script). */
  resets?: string[];
  /** Number fields: minimum value. */
  min?: number;
  /** Time fields: minute step. */
  minuteStep?: number;
  /** Segmented control tones. */
  tones?: Record<string, "primary" | "success" | "danger">;
  leftIcon?: React.ReactNode;
}

export const optionsOf = (field: FieldDef, values: FormValues) =>
  toOptions(typeof field.options === "function" ? field.options(values) : (field.options ?? []));

const isArrayType = (t: FieldType) => t === "multiselect" || t === "checkboxes" || t === "daterange";

export function emptyValue(field: FieldDef): FieldValue {
  if (field.defaultValue !== undefined) return field.defaultValue;
  if (field.type === "daterange") return ["", ""];
  if (isArrayType(field.type)) return [];
  if (field.type === "radio" || field.type === "segmented") {
    const first = toOptions(typeof field.options === "function" ? field.options({}) : (field.options ?? []))[0];
    return first?.value ?? "";
  }
  return "";
}

export function emptyValues(fields: FieldDef[]): FormValues {
  return Object.fromEntries(fields.map((f) => [f.name, emptyValue(f)]));
}

const asString = (v: FieldValue | undefined) => (Array.isArray(v) ? v.join(", ") : (v ?? ""));
const asArray = (v: FieldValue | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

export const isFilled = (v: FieldValue | undefined) =>
  Array.isArray(v) ? v.some(Boolean) : v !== undefined && v.trim() !== "";

/** Required-field check; hidden fields are skipped. */
export function validateRequired(fields: FieldDef[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    if (f.showIf && !f.showIf(values)) continue;
    if (f.required && !isFilled(values[f.name])) errors[f.name] = `${f.label} is required`;
    if (f.type === "number" && isFilled(values[f.name])) {
      const n = Number(values[f.name]);
      if (Number.isNaN(n)) errors[f.name] = `${f.label} must be a number`;
      else if (f.min !== undefined && n < f.min) errors[f.name] = `${f.label} must be at least ${f.min}`;
    }
  }
  return errors;
}

/** Human-readable value for tables and previews. */
export function displayValue(field: FieldDef | undefined, value: FieldValue | undefined, values: FormValues = {}): string {
  if (!field) return asString(value);
  if (field.type === "date") return formatDate(asString(value)) || "";
  if (field.type === "daterange") {
    const [from, to] = asArray(value);
    return from || to ? `${formatDate(from)} – ${formatDate(to)}` : "";
  }
  if (field.options) {
    const opts = optionsOf(field, values);
    const labels = asArray(value).map((v) => opts.find((o) => o.value === v)?.label ?? v);
    return labels.join(", ");
  }
  return asString(value);
}

export function FieldControl({
  field,
  value,
  values,
  onChange,
  invalid,
  autoFocus,
}: {
  field: FieldDef;
  value: FieldValue | undefined;
  values: FormValues;
  onChange: (value: FieldValue) => void;
  invalid?: boolean;
  /** Marks the control with data-autofocus (only Input/Textarea forward it; others are found by id). */
  autoFocus?: boolean;
}) {
  const id = `f-${field.name}`;
  const af = autoFocus ? { "data-autofocus": true } : {};
  switch (field.type) {
    case "text":
    case "number":
      return (
        <Input
          {...af}
          id={id}
          type={field.type === "number" ? "number" : "text"}
          inputMode={field.type === "number" ? "decimal" : undefined}
          min={field.min}
          placeholder={field.placeholder}
          leftIcon={field.leftIcon}
          value={asString(value)}
          invalid={invalid}
          onWheel={field.type === "number" ? (e) => e.currentTarget.blur() : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "textarea":
      return (
        <Textarea
          {...af}
          id={id}
          rows={3}
          placeholder={field.placeholder}
          value={asString(value)}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "select":
      return (
        <Select
          id={id}
          options={optionsOf(field, values)}
          placeholder={field.placeholder ?? `Select ${field.label.toLowerCase()}`}
          value={asString(value)}
          onChange={onChange}
          invalid={invalid}
          clearable={!field.required}
        />
      );
    case "multiselect":
      return (
        <MultiSelect
          options={optionsOf(field, values)}
          placeholder={field.placeholder ?? `Select ${field.label.toLowerCase()}`}
          value={asArray(value)}
          onChange={onChange}
        />
      );
    case "checkboxes":
      return <CheckboxGroup options={optionsOf(field, values)} value={asArray(value)} onChange={onChange} className="min-h-10 items-center" />;
    case "radio":
      return (
        <RadioGroup
          options={optionsOf(field, values)}
          value={asString(value)}
          onChange={onChange}
          className="min-h-10 items-center"
        />
      );
    case "segmented":
      return (
        <SegmentedControl options={optionsOf(field, values)} value={asString(value)} onChange={onChange} tones={field.tones} />
      );
    case "date":
      return (
        <DatePicker id={id} value={asString(value)} onChange={onChange} placeholder={field.placeholder} invalid={invalid} clearable />
      );
    case "daterange": {
      const [from = "", to = ""] = asArray(value);
      return (
        <DateRangePicker
          value={{ from, to }}
          onChange={(r) => onChange([r.from, r.to])}
          placeholder={field.placeholder}
        />
      );
    }
    case "time":
      return (
        <TimePicker
          value={asString(value)}
          onChange={onChange}
          placeholder={field.placeholder}
          minuteStep={field.minuteStep ?? 5}
          clearable
        />
      );
  }
}

/** A grid of labelled controls driven by config. */
export function FieldsGrid({
  fields,
  values,
  onChange,
  errors = {},
  cols = 3,
  autoFocusFirst = true,
}: {
  fields: FieldDef[];
  values: FormValues;
  onChange: (name: string, value: FieldValue) => void;
  errors?: Record<string, string>;
  cols?: 1 | 2 | 3 | 4;
  autoFocusFirst?: boolean;
}) {
  const fullClass = { 1: "", 2: "sm:col-span-2", 3: "sm:col-span-2 lg:col-span-3", 4: "sm:col-span-2 lg:col-span-4" }[cols];
  return (
    <FormGrid cols={cols}>
      {fields
        .filter((f) => !f.showIf || f.showIf(values))
        .map((f, i) => (
          <Field
            key={f.name}
            label={f.label}
            htmlFor={`f-${f.name}`}
            required={f.required}
            hint={f.hint}
            error={errors[f.name]}
            className={cn(f.full && fullClass, f.showIf && "animate-rise-in")}
          >
            <FieldControl
              field={f}
              value={values[f.name]}
              values={values}
              invalid={!!errors[f.name]}
              autoFocus={autoFocusFirst && i === 0}
              onChange={(v) => onChange(f.name, v)}
            />
          </Field>
        ))}
    </FormGrid>
  );
}

/** Applies a change and clears dependent fields (FieldDef.resets). */
export function applyChange(fields: FieldDef[], values: FormValues, name: string, value: FieldValue): FormValues {
  const next: FormValues = { ...values, [name]: value };
  const def = fields.find((f) => f.name === name);
  def?.resets?.forEach((r) => {
    const target = fields.find((f) => f.name === r);
    if (target) next[r] = emptyValue(target);
  });
  return next;
}

/** Downloads rows as a CSV file (client-side, no API). */
export function downloadCsv(fileName: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return false;
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => headers.map((h) => esc(r[h] ?? "")).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

/** "12 Dec 2026, 10:42" for audit columns. */
export function nowStamp() {
  const d = new Date();
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${formatDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`)}, ${time}`;
}

/** Focuses the first field of a form container: [data-autofocus], else the first field's control by id. */
export function focusFirstField(container: HTMLElement | null, fields: FieldDef[]) {
  if (!container) return;
  const el =
    container.querySelector<HTMLElement>("[data-autofocus]") ??
    (fields[0] ? container.querySelector<HTMLElement>(`#f-${CSS.escape(fields[0].name)}`) : null);
  el?.focus({ preventScroll: true });
}
