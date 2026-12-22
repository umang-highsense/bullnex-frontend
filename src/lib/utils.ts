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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const p2 = (n: number) => String(n).padStart(2, "0");

type DateTimeParts = { d: number; m: number; y: number } | null;
type TimeParts = { h: number; min: number; sec: number } | null;

/** 24h hour (+ optional AM/PM marker) -> 24h hour. */
const to24 = (h: number, ampm?: string) => (!ampm ? h : (h % 12) + (ampm.toUpperCase() === "PM" ? 12 : 0));

/**
 * Reads any date / date-time the app deals with, as written (already IST, no timezone shifting):
 *   API "14-12-2026 15:30:45" · "2026-12-14 15:30:45" · "2026-12-14T15:30" ·
 *   "14 Dec 2026, 15:30" · "14 Dec 2026, 03:30 PM" · time-only "15:30:45" · a Date.
 */
function parseDateTime(input: string | Date): { date: DateTimeParts; time: TimeParts } | null {
  if (input instanceof Date) {
    if (isNaN(input.getTime())) return null;
    return {
      date: { d: input.getDate(), m: input.getMonth() + 1, y: input.getFullYear() },
      time: { h: input.getHours(), min: input.getMinutes(), sec: input.getSeconds() },
    };
  }
  const s = input.trim();
  const TIME = String.raw`(?:[ T,]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*([AaPp][Mm])?)?`;
  const time = (h?: string, min?: string, sec?: string, ap?: string): TimeParts =>
    h ? { h: to24(+h, ap), min: +(min ?? 0), sec: +(sec ?? 0) } : null;

  let r = new RegExp(`^(\\d{2})-(\\d{2})-(\\d{4})${TIME}`).exec(s);
  if (r) return { date: { d: +r[1]!, m: +r[2]!, y: +r[3]! }, time: time(r[4], r[5], r[6], r[7]) };

  r = new RegExp(`^(\\d{4})-(\\d{2})-(\\d{2})${TIME}`).exec(s);
  if (r) return { date: { d: +r[3]!, m: +r[2]!, y: +r[1]! }, time: time(r[4], r[5], r[6], r[7]) };

  r = new RegExp(`^(\\d{1,2}) ([A-Za-z]{3}) (\\d{4})${TIME}`).exec(s);
  if (r) {
    const m = MONTHS.findIndex((x) => x.toLowerCase() === r![2]!.toLowerCase()) + 1;
    if (m > 0) return { date: { d: +r[1]!, m, y: +r[3]! }, time: time(r[4], r[5], r[6], r[7]) };
  }

  r = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?$/.exec(s);
  if (r) return { date: null, time: time(r[1], r[2], r[3], r[4]) };

  return null;
}

const fmtDate = (d: NonNullable<DateTimeParts>) => `${p2(d.d)} ${MONTHS[d.m - 1]} ${d.y}`;
const fmtTime = (t: NonNullable<TimeParts>) => `${p2(t.h % 12 || 12)}:${p2(t.min)} ${t.h < 12 ? "AM" : "PM"}`;

/**
 * The ONE display format for dates and times across the app: "14 Dec 2026, 03:30 PM".
 * Date-only input -> "14 Dec 2026"; time-only input -> "03:30 PM"; empty / unreadable -> "".
 */
export function formatDateTime(input?: string | Date | null) {
  const p = input ? parseDateTime(input) : null;
  if (!p) return "";
  if (p.date && p.time) return `${fmtDate(p.date)}, ${fmtTime(p.time)}`;
  if (p.date) return fmtDate(p.date);
  return p.time ? fmtTime(p.time) : "";
}

/** Same format, split for two-line table cells: { date: "14 Dec 2026", time: "03:30 PM" }. */
export function splitDateTime(input?: string | Date | null) {
  const p = input ? parseDateTime(input) : null;
  return { date: p?.date ? fmtDate(p.date) : "", time: p?.time ? fmtTime(p.time) : "" };
}

/** Machine timestamp for storing / sorting: "2026-12-14 15:30:45". Display it with formatDateTime(). */
export function toDateTimeString(d: Date = new Date()) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
}

/* ---------------- Sending to the API ----------------
 * Every date / time the frontend sends to the backend uses these formats (24-hour, IST):
 *   date      "DD-MM-YYYY"           e.g. "20-05-1999"
 *   time      "HH:mm"                e.g. "15:30"
 *   date-time "DD-MM-YYYY HH:mm:ss"  e.g. "14-12-2026 15:30:45"
 * Each accepts a Date or any string the pickers / screens produce
 * ("2026-12-14", "2026-12-14T15:30", "15:30", "03:30 PM", "14 Dec 2026, 03:30 PM", ...).
 * Unreadable or empty input -> null, so an empty optional field is sent as null.
 */
export const API_DATE_FORMAT = "DD-MM-YYYY";
export const API_TIME_FORMAT = "HH:mm";
export const API_DATETIME_FORMAT = "DD-MM-YYYY HH:mm:ss";

/** DatePicker "2026-12-14" / Date -> "14-12-2026" */
export function toApiDate(input?: string | Date | null): string | null {
  const p = input ? parseDateTime(input) : null;
  return p?.date ? `${p2(p.date.d)}-${p2(p.date.m)}-${p.date.y}` : null;
}

/** TimePicker "15:30" / "03:30 PM" / Date -> "15:30" */
export function toApiTime(input?: string | Date | null): string | null {
  const p = input ? parseDateTime(input) : null;
  return p?.time ? `${p2(p.time.h)}:${p2(p.time.min)}` : null;
}

/** "2026-12-14T15:30" / Date -> "14-12-2026 15:30:00". A date-only input gets 00:00:00. */
export function toApiDateTime(input?: string | Date | null): string | null {
  const p = input ? parseDateTime(input) : null;
  if (!p?.date) return null;
  const t = p.time ?? { h: 0, min: 0, sec: 0 };
  return `${p2(p.date.d)}-${p2(p.date.m)}-${p.date.y} ${p2(t.h)}:${p2(t.min)}:${p2(t.sec)}`;
}

/**
 * Prepares a request body: every Date object inside it (at any depth) becomes "DD-MM-YYYY HH:mm:ss".
 * Date / time *strings* are left as they are: convert those with toApiDate / toApiTime / toApiDateTime.
 */
export function toApiPayload<T>(value: T): T {
  if (value instanceof Date) return toApiDateTime(value) as T;
  if (Array.isArray(value)) return value.map(toApiPayload) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toApiPayload(v)])) as T;
  }
  return value;
}
