"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { toOptions, type OptionsInput } from "./select";

/* ---------------- Checkbox ---------------- */

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  onCheckedChange?: (checked: boolean) => void;
}

export function Checkbox({
  label,
  description,
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  className,
  id,
  ...props
}: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label
      htmlFor={inputId}
      className={cn(
        "inline-flex cursor-pointer items-start gap-2.5 text-sm text-fg",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <span className="relative mt-0.5 flex size-4 shrink-0">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          defaultChecked={defaultChecked}
          disabled={disabled}
          onChange={(e) => onCheckedChange?.(e.target.checked)}
          className="peer size-4 cursor-pointer appearance-none rounded border border-line-strong bg-surface transition-colors checked:border-primary checked:bg-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
          {...props}
        />
        <Check
          className="pointer-events-none absolute inset-0 m-auto size-3 text-primary-fg opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
        />
      </span>
      {(label || description) && (
        <span>
          {label && <span className="font-medium leading-5">{label}</span>}
          {description && <span className="block text-xs text-muted">{description}</span>}
        </span>
      )}
    </label>
  );
}

/** Several checkboxes in a wrapping row, e.g. Market Access: NSE, MCX, NOPT... */
export function CheckboxGroup({
  options,
  value,
  onChange,
  className,
}: {
  options: OptionsInput;
  value: string[];
  onChange: (value: string[]) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-x-5 gap-y-3", className)}>
      {toOptions(options).map((o) => (
        <Checkbox
          key={o.value}
          label={o.label}
          checked={value.includes(o.value)}
          onCheckedChange={(c) =>
            onChange(c ? [...value, o.value] : value.filter((v) => v !== o.value))
          }
        />
      ))}
    </div>
  );
}

/* ---------------- Radio group ---------------- */

export function RadioGroup({
  options,
  value,
  onChange,
  name,
  className,
}: {
  options: OptionsInput;
  value: string;
  onChange: (value: string) => void;
  name?: string;
  className?: string;
}) {
  const autoName = useId();
  return (
    <div role="radiogroup" className={cn("flex flex-wrap gap-x-5 gap-y-3", className)}>
      {toOptions(options).map((o) => (
        <label key={o.value} className="inline-flex cursor-pointer items-center gap-2 text-sm text-fg">
          <input
            type="radio"
            name={name ?? autoName}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="size-4 cursor-pointer appearance-none rounded-full border border-line-strong bg-surface transition-all checked:border-[5px] checked:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

/* ---------------- Switch ---------------- */

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  /** Green/red track, used for Active/Inactive style toggles. */
  tone?: "primary" | "status";
  className?: string;
  size?: "sm" | "md";
  /** Accessible name when no visible label is given. */
  "aria-label"?: string;
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  tone = "primary",
  className,
  size = "md",
  "aria-label": ariaLabel,
}: SwitchProps) {
  const on = tone === "status" ? "bg-success" : "bg-primary";
  const off = tone === "status" ? "bg-danger/70" : "bg-line-strong";
  const track = size === "sm" ? "h-5 w-9" : "h-6 w-11";
  const thumb = size === "sm" ? "size-4" : "size-5";
  const shift = size === "sm" ? "translate-x-4" : "translate-x-5";
  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={typeof label === "string" ? label : ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-50",
        track,
        checked ? on : off,
      )}
    >
      <span
        className={cn(
          "rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
          thumb,
          checked ? shift : "translate-x-0",
        )}
      />
    </button>
  );
  if (!label && !description) return <span className={className}>{control}</span>;
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <div className="min-w-0">
        {label && <p className="text-sm font-medium text-fg">{label}</p>}
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>
      {control}
    </div>
  );
}

/* ---------------- Segmented control ---------------- */

/** Compact toggle between 2-4 values: Buy/Sell, Credit/Debit, Normal/Pro... */
export function SegmentedControl({
  options,
  value,
  onChange,
  tones,
  className,
  size = "md",
}: {
  options: OptionsInput;
  value: string;
  onChange: (value: string) => void;
  /** Optional colour per value for the active state, e.g. { BUY: "success", SELL: "danger" }. */
  tones?: Record<string, "primary" | "success" | "danger">;
  className?: string;
  size?: "sm" | "md";
}) {
  const active = {
    primary: "bg-primary text-primary-fg",
    success: "bg-success text-white",
    danger: "bg-danger text-white",
  };
  return (
    <div
      className={cn(
        "inline-flex rounded-lg border border-line bg-subtle p-0.5",
        size === "sm" ? "text-xs" : "text-sm",
        className,
      )}
    >
      {toOptions(options).map((o) => {
        const isActive = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "flex-1 rounded-md font-medium transition-colors",
              size === "sm" ? "px-2.5 py-1" : "px-3.5 py-1.5",
              isActive
                ? cn(active[tones?.[o.value] ?? "primary"], "shadow-sm")
                : "text-muted hover:text-fg",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
