import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge class names; later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inr = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 125000.5 -> "1,25,000.50" (Indian grouping). */
export function formatAmount(value: number) {
  return inr.format(value);
}

/** 125000.5 -> "₹1,25,000.50" */
export function formatCurrency(value: number) {
  return `${value < 0 ? "-" : ""}₹${inr.format(Math.abs(value))}`;
}

/** 1.234 -> "+1.23%" */
export function formatPercent(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

/** Text colour class for a signed number: green up, red down, muted flat. */
export function pnlClass(value: number) {
  if (value > 0) return "text-success";
  if (value < 0) return "text-danger";
  return "text-muted";
}
