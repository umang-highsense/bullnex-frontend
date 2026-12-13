/**
 * Sample data for the Log screens (Trade, User Edit, Ledger, Rejection, Auto Square Off).
 */
import { SCRIPTS, type Segment } from "./common";
import { ADMIN_USERS, CLIENT_DIRECTORY, IPS, TRADING_DAYS, round2, seeded } from "./finance";

const pad = (n: number) => String(n).padStart(2, "0");
const timeOf = (r: () => number, fromHour = 9, toHour = 23) =>
  `${pad(fromHour + Math.floor(r() * (toHour - fromHour)))}:${pad(Math.floor(r() * 60))}:${pad(Math.floor(r() * 60))}`;
const pick = <T,>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)];

/** Adds a few seconds to "YYYY-MM-DD HH:mm:ss". */
function plusSeconds(dateTime: string, secs: number) {
  const [d, t] = dateTime.split(" ");
  const [h, m, s] = t.split(":").map(Number);
  const total = Math.min(h * 3600 + m * 60 + s + secs, 86399);
  return `${d} ${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

const tickPrice = (ltp: number, r: () => number) => round2(ltp * (1 + (r() - 0.5) * 0.01));

/* ------------------------------------------------------------------ */
/* Trade logs                                                          */
/* ------------------------------------------------------------------ */

export const TRADE_LOG_ACTIONS = ["Placed", "Updated", "Deleted", "Executed"] as const;
export type TradeLogAction = (typeof TRADE_LOG_ACTIONS)[number];

export interface TradeLog {
  id: string;
  action: TradeLogAction;
  client: string;
  symbol: string;
  segment: Segment;
  side: "Buy" | "Sell";
  orderType: "Market" | "Limit" | "Stop Loss";
  lot: number;
  qty: number;
  orderPrice: number;
  ltp: number;
  actionBy: string;
  ip: string;
  orderTime: string;
  executedTime: string;
}

export const tradeLogs: TradeLog[] = (() => {
  const r = seeded(901);
  const rows: TradeLog[] = [];
  for (let i = 0; i < 48; i++) {
    const s = pick(r, SCRIPTS);
    const c = pick(r, CLIENT_DIRECTORY);
    const action = pick(r, TRADE_LOG_ACTIONS);
    const orderType = pick(r, ["Market", "Limit", "Limit", "Stop Loss"] as const);
    const lot = 1 + Math.floor(r() * 8);
    const orderTime = `${pick(r, TRADING_DAYS)} ${timeOf(r)}`;
    rows.push({
      id: `tl-${i + 1}`,
      action,
      client: c.code,
      symbol: s.symbol,
      segment: s.segment,
      side: r() > 0.5 ? "Buy" : "Sell",
      orderType,
      lot,
      qty: lot * s.lotSize,
      orderPrice: tickPrice(s.ltp, r),
      ltp: s.ltp,
      actionBy: r() > 0.7 ? pick(r, ADMIN_USERS) : c.code,
      ip: pick(r, IPS),
      orderTime,
      executedTime: action === "Executed" || orderType === "Market" ? plusSeconds(orderTime, 1 + Math.floor(r() * 40)) : "",
    });
  }
  return rows.sort((a, b) => b.orderTime.localeCompare(a.orderTime));
})();

/* ------------------------------------------------------------------ */
/* User edit logs                                                      */
/* ------------------------------------------------------------------ */

export interface FieldChange {
  field: string;
  old: string;
  new: string;
}

export interface UserEditLog {
  id: string;
  client: string;
  changes: FieldChange[];
  changedBy: string;
  ip: string;
  dateTime: string;
}

const EDIT_TEMPLATES: FieldChange[][] = [
  [
    { field: "Brokerage (NSE)", old: "0.03%", new: "0.025%" },
    { field: "Brokerage (MCX)", old: "₹150 / lot", new: "₹120 / lot" },
  ],
  [{ field: "Status", old: "Active", new: "Inactive" }],
  [
    { field: "Mobile", old: "98250 41763", new: "99099 27318" },
    { field: "Email", old: "client.old@gmail.com", new: "client.trade@gmail.com" },
  ],
  [
    { field: "Intraday Margin (NSE)", old: "500x", new: "300x" },
    { field: "Holding Margin (NSE)", old: "100x", new: "60x" },
    { field: "Auto Square Off %", old: "90%", new: "80%" },
  ],
  [{ field: "Allowed Segments", old: "NSE, MCX", new: "NSE, MCX, NOPT" }],
  [
    { field: "Master", old: "M-1001 · Rajesh Patel", new: "M-1003 · Vikram Mehta" },
    { field: "Broker", old: "B-2001 · Hardik Joshi", new: "B-2002 · Kunal Trivedi" },
  ],
  [{ field: "Ledger View", old: "Off", new: "On" }],
  [
    { field: "Max Lot (Script)", old: "25", new: "10" },
    { field: "Max Order Value", old: "₹25,00,000.00", new: "₹15,00,000.00" },
  ],
  [{ field: "Password", old: "••••••••", new: "•••••••• (reset)" }],
];

export const userEditLogs: UserEditLog[] = (() => {
  const r = seeded(902);
  const rows: UserEditLog[] = [];
  for (let i = 0; i < 22; i++) {
    rows.push({
      id: `ue-${i + 1}`,
      client: pick(r, CLIENT_DIRECTORY).code,
      changes: EDIT_TEMPLATES[i % EDIT_TEMPLATES.length],
      changedBy: pick(r, ADMIN_USERS),
      ip: pick(r, IPS),
      dateTime: `${pick(r, TRADING_DAYS)} ${timeOf(r, 9, 20)}`,
    });
  }
  return rows.sort((a, b) => b.dateTime.localeCompare(a.dateTime));
})();

/* ------------------------------------------------------------------ */
/* Ledger log                                                          */
/* ------------------------------------------------------------------ */

export interface LedgerLog {
  id: string;
  client: string;
  type: "Cash" | "Deposit";
  entry: "Receive" | "Payment";
  voucher: string;
  date: string;
  amount: number;
  remark: string;
  logType: "Created" | "Updated" | "Deleted";
  actionBy: string;
  ip: string;
  time: string;
}

const LEDGER_REMARKS = ["Margin received", "Withdrawal paid", "NEFT received", "Cash payout", "Amount corrected", "Duplicate entry removed", "UPI receipt"];

export const ledgerLogs: LedgerLog[] = (() => {
  const r = seeded(903);
  const rows: LedgerLog[] = [];
  for (let i = 0; i < 34; i++) {
    const date = pick(r, TRADING_DAYS);
    const type = r() > 0.5 ? "Cash" : "Deposit";
    rows.push({
      id: `ll-${i + 1}`,
      client: pick(r, CLIENT_DIRECTORY).code,
      type,
      entry: r() > 0.45 ? "Receive" : "Payment",
      voucher: `${type === "Cash" ? "CA" : "DE"}-${String(2000 + i * 7).padStart(4, "0")}`,
      date,
      amount: round2(Math.round((2000 + r() * 198000) / 50) * 50),
      remark: pick(r, LEDGER_REMARKS),
      logType: pick(r, ["Created", "Created", "Created", "Updated", "Deleted"] as const),
      actionBy: pick(r, ADMIN_USERS),
      ip: pick(r, IPS),
      time: `${date} ${timeOf(r, 9, 21)}`,
    });
  }
  return rows.sort((a, b) => b.time.localeCompare(a.time));
})();

/* ------------------------------------------------------------------ */
/* Rejection logs                                                      */
/* ------------------------------------------------------------------ */

export const REJECTION_REASONS = [
  "Insufficient margin",
  "Price outside circuit limit",
  "Max lot limit exceeded",
  "Script blocked for trading",
  "Market closed",
  "Order value exceeds limit",
  "Segment not allowed for user",
] as const;

export interface RejectionLog {
  id: string;
  action: "Place" | "Modify";
  client: string;
  symbol: string;
  segment: Segment;
  side: "Buy" | "Sell";
  lot: number;
  qty: number;
  orderPrice: number;
  message: string;
  ip: string;
  time: string;
}

export const rejectionLogs: RejectionLog[] = (() => {
  const r = seeded(904);
  const rows: RejectionLog[] = [];
  for (let i = 0; i < 36; i++) {
    const s = pick(r, SCRIPTS);
    const lot = 1 + Math.floor(r() * 30);
    rows.push({
      id: `rl-${i + 1}`,
      action: r() > 0.25 ? "Place" : "Modify",
      client: pick(r, CLIENT_DIRECTORY).code,
      symbol: s.symbol,
      segment: s.segment,
      side: r() > 0.5 ? "Buy" : "Sell",
      lot,
      qty: lot * s.lotSize,
      orderPrice: tickPrice(s.ltp, r),
      message: pick(r, REJECTION_REASONS),
      ip: pick(r, IPS),
      time: `${pick(r, TRADING_DAYS)} ${timeOf(r)}`,
    });
  }
  return rows.sort((a, b) => b.time.localeCompare(a.time));
})();

/* ------------------------------------------------------------------ */
/* Auto square off list                                                */
/* ------------------------------------------------------------------ */

export interface AutoSquareOff {
  id: string;
  client: string;
  symbol: string;
  segment: Segment;
  side: "Buy" | "Sell";
  qty: number;
  price: number;
  amount: number;
  m2m: number;
  marginUsed: number;
  date: string;
  time: string;
}

export const autoSquareOffs: AutoSquareOff[] = (() => {
  const r = seeded(905);
  const rows: AutoSquareOff[] = [];
  for (let i = 0; i < 26; i++) {
    const s = pick(r, SCRIPTS);
    const lots = 1 + Math.floor(r() * 6);
    const qty = lots * s.lotSize;
    const price = tickPrice(s.ltp, r);
    const date = pick(r, TRADING_DAYS);
    rows.push({
      id: `as-${i + 1}`,
      client: pick(r, CLIENT_DIRECTORY).code,
      symbol: s.symbol,
      segment: s.segment,
      side: r() > 0.5 ? "Buy" : "Sell",
      qty,
      price,
      amount: round2(qty * price),
      m2m: -round2(qty * price * (0.004 + r() * 0.02)),
      marginUsed: round2(80 + r() * 20),
      date,
      time: `${date} ${timeOf(r)}`,
    });
  }
  return rows.sort((a, b) => b.time.localeCompare(a.time));
})();
