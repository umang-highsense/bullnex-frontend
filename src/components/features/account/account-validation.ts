import type { AccountFormValues } from "@/lib/mock/accounts";

export type StepId = "account" | "user" | "brokers" | "markets" | "review";
export type FormErrors = Partial<Record<string, string>>;

/** Which wizard step each error key belongs to. */
export function stepOf(key: string): StepId {
  if (key.startsWith("broker")) return "brokers";
  if (key.startsWith("seg-")) return "markets";
  if (["orderLimit", "alertPct", "beepPct", "m2mLoss", "m2mProfit", "segmentMargin", "intradayMargin", "deliveryMargin"].includes(key)) return "user";
  return "account";
}

const pct = (v: string, min = 0) => v !== "" && (Number.isNaN(Number(v)) || Number(v) < min || Number(v) > 100);
const negative = (v: string) => v !== "" && Number(v) < 0;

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
  if (!v.defaultPassword) e.defaultPassword = "Default password is required";
  else if (v.defaultPassword.length < 6) e.defaultPassword = "Use at least 6 characters";
  if (t && t !== "Client") {
    if (v.myPartnership === "") e.myPartnership = "Required";
    else if (pct(v.myPartnership)) e.myPartnership = "Between 0 and 100";
    if (v.downlinePartnership === "") e.downlinePartnership = "Required";
    else if (pct(v.downlinePartnership)) e.downlinePartnership = "Between 0 and 100";
    if (!e.myPartnership && !e.downlinePartnership && Number(v.myPartnership) + Number(v.downlinePartnership) !== 100)
      e.downlinePartnership = "My + downline partnership must total 100%";
  }
  if (negative(v.openingBalance)) e.openingBalance = "Cannot be negative";
  if (t && t !== "Broker" && t !== "Client" && v.accountLimit !== "" && (!Number.isInteger(Number(v.accountLimit)) || Number(v.accountLimit) < 0))
    e.accountLimit = "Whole number, 0 or more";
  if (t !== "Broker" && v.marketAccess.length === 0) e.marketAccess = "Select at least one market";

  /* User setting */
  if (t !== "Broker") {
    if (v.orderLimitMin !== "" && v.orderLimitMax !== "" && Number(v.orderLimitMin) > Number(v.orderLimitMax))
      e.orderLimit = "Min cannot be more than max";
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
    v.marketAccess.forEach((seg) => {
      const bad = v.segments[seg].scriptLimits.some((r) => r.minOrder !== "" && r.maxOrder !== "" && Number(r.maxOrder) < Number(r.minOrder));
      if (bad) e[`seg-${seg}`] = `${seg}: a script limit has max order below min order`;
    });
  }
  return e;
}
