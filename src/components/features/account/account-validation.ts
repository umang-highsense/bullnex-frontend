import type { AccountFormValues } from "@/lib/mock/accounts";
import { SEGMENTS } from "@/lib/mock/common";

export type FormErrors = Partial<Record<string, string>>;

const pct = (v: string, min = 0) => v !== "" && (Number.isNaN(Number(v)) || Number(v) < min || Number(v) > 100);
const negative = (v: string) => v !== "" && Number(v) < 0;

export interface SegmentMarginInfo {
  /** Margin still free for this segment (null = no All Segment Main Margin set, so no cap). */
  available: number | null;
  error?: string;
  /** Error that only shows after Create User is clicked (a plain 0 while margin is still left). */
  afterSubmit?: boolean;
}

const fmt = (n: number) => n.toLocaleString("en-IN");

/** Segment Margin fields only work once All Segment Main Margin has a value above 0. */
export const hasMainMargin = (main: string) => main.trim() !== "" && Number(main) > 0;

/**
 * Segment margins share the All Segment Main Margin. Segments take it in market order (NSE first):
 * once the earlier segments have used it up, a later segment asking for more gets an error.
 */
export function segmentMarginCheck(v: AccountFormValues): Record<string, SegmentMarginInfo> {
  // No (or zero) main margin: the Segment Margin fields are disabled, so nothing to check.
  const main = hasMainMargin(v.segmentMargin) ? Number(v.segmentMargin) : null;
  const out: Record<string, SegmentMarginInfo> = {};
  let used = 0;
  for (const seg of SEGMENTS.filter((s) => v.marketAccess.includes(s))) {
    const raw = v.segments[seg].allocatedMargin;
    const value = Number(raw) || 0;
    const available = main === null ? null : Math.max(0, main - used);
    let error: string | undefined;
    if (raw !== "") {
      if (Number(raw) < 0) error = "Cannot be negative";
      // Nothing left: no value is accepted here, not even 0.
      else if (available === 0) error = "You don't have enough margin. Other segments use all of it.";
      else if (value === 0) error = "Enter more than 0";
      else if (available !== null && value > available) error = `You don't have enough margin. Only ${fmt(available)} left.`;
    }
    out[seg] = { available, error, afterSubmit: error === "Enter more than 0" };
    used += value;
  }
  return out;
}

export function validateAccount(v: AccountFormValues, mode: "create" | "edit"): FormErrors {
  const e: FormErrors = {};
  const t = v.accountType;

  /* Account setting */
  if (!t) e.accountType = "Choose an account type";
  if (!v.code.trim()) e.code = "Account code is required";
  else if (!/^[A-Za-z0-9_-]{3,15}$/.test(v.code.trim())) e.code = "3–15 letters, numbers, - or _";
  if (!v.name.trim()) e.name = "Account name is required";
  if (mode === "create") {
    if (!v.password) e.password = "Password is required";
    else if (v.password.length < 6) e.password = "Use at least 6 characters";
  }
  if (t && t !== "Client") {
    // Downline is filled automatically (100 − my), so only "my" needs checking.
    if (v.myPartnership === "") e.myPartnership = "Required";
    else if (pct(v.myPartnership)) e.myPartnership = "Between 0 and 100";
  }
  if (negative(v.openingBalance)) e.openingBalance = "Cannot be negative";
  if (t && t !== "Broker" && t !== "Client" && v.accountLimit !== "" && (!Number.isInteger(Number(v.accountLimit)) || Number(v.accountLimit) < 0))
    e.accountLimit = "Whole number, 0 or more";
  if (t === "Broker") {
    if (v.defaultPartnership === "") e.defaultPartnership = "Required";
    else if (pct(v.defaultPartnership, 1)) e.defaultPartnership = "Between 1 and 100";
  }
  if (t !== "Broker" && v.marketAccess.length === 0) e.marketAccess = "Select at least one market";

  /* User setting */
  if (t !== "Broker") {
    if (pct(v.alertPct)) e.alertPct = "Between 0 and 100";
    if (pct(v.beepPct)) e.beepPct = "Between 0 and 100";
    if (negative(v.m2mLoss)) e.m2mLoss = "Cannot be negative";
    if (negative(v.m2mProfit)) e.m2mProfit = "Cannot be negative";
    if (negative(v.segmentMargin)) e.segmentMargin = "Cannot be negative";
  }

  /* Broker details */
  if (t === "Client") {
    const chosen = v.brokers.map((b) => b.broker).filter(Boolean);
    v.brokers.forEach((b) => {
      if (!b.broker) e[`broker-${b.id}`] = "Choose a broker";
      else if (chosen.filter((c) => c === b.broker).length > 1) e[`broker-${b.id}`] = "Broker already added";
      if (b.partnership === "") e[`brokerPct-${b.id}`] = "Required";
      else if (pct(b.partnership, 1)) e[`brokerPct-${b.id}`] = "Between 1 and 100";
    });
    const total = v.brokers.reduce((s, b) => s + (Number(b.partnership) || 0), 0);
    if (total > 100) e.brokersTotal = `Broker partnership totals ${total}% (max 100%)`;
  }

  /* Market settings: min/max order sanity */
  if (t !== "Broker") {
    for (const [seg, info] of Object.entries(segmentMarginCheck(v))) if (info.error) e[`segMargin-${seg}`] = `${seg}: ${info.error}`;
    v.marketAccess.forEach((seg) => {
      const bad = v.segments[seg].scriptLimits.some((r) => r.minOrder !== "" && r.maxOrder !== "" && Number(r.maxOrder) < Number(r.minOrder));
      if (bad) e[`seg-${seg}`] = `${seg}: a script limit has max order below min order`;
      const sg = v.segments[seg];
      if (sg.marginType === "percentage" && sg.marginValue !== "" && (Number(sg.marginValue) < 0 || Number(sg.marginValue) > 100)) e[`marginPct-${seg}`] = `${seg}: margin % must be between 0 and 100`;
      const { orderLimitMin: min, orderLimitMax: max } = v.segments[seg];
      if (min !== "" && max !== "" && Number(min) > Number(max)) e[`orderLimit-${seg}`] = "Min cannot be more than max";
    });
  }
  return e;
}
