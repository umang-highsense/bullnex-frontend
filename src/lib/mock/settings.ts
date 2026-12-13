/**
 * Sample data for the Settings, Admin Side and Mode Log screens (static UI, no API).
 * Form-driven screens store their entries as `SettingsRecord` (form values + audit meta).
 * Dates are ISO "YYYY-MM-DD", times "HH:mm".
 */
import { CLIENTS, MASTERS, BROKERS, SCRIPTS, SEGMENTS, VALANS, type Segment } from "./common";

export type FieldValue = string | string[];
export type FormValues = Record<string, FieldValue>;

/** One saved entry of a form + list settings screen. */
export interface SettingsRecord {
  id: string;
  values: FormValues;
  ipAddress: string;
  addedBy: string;
  /** Display string, e.g. "12 Dec 2026, 10:42". */
  createdAt: string;
  active: boolean;
}

export const IP_ADDRESSES = ["103.21.58.14", "49.36.112.90", "152.58.33.7", "106.215.4.201", "27.61.180.45"];
export const ADDED_BY = ["Admin", "Rajesh Patel", "Amit Shah", "Super Admin"];

/** Markets offered in Market/Segment selects. */
export const MARKET_OPTIONS = [...SEGMENTS];

export const masterSelectOptions = MASTERS.map((m) => ({ value: m.code, label: `${m.code} · ${m.name}` }));
export const clientSelectOptions = CLIENTS.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}` }));
export const brokerSelectOptions = BROKERS.map((b) => ({ value: b.code, label: `${b.code} · ${b.name}` }));
export const valanSelectOptions = VALANS.map((v) => ({ value: v, label: v }));

/** Script options for a market (all scripts when no market is chosen). */
export function scriptOptionsFor(market?: string) {
  const list = market ? SCRIPTS.filter((s) => s.segment === market) : SCRIPTS;
  return (list.length ? list : SCRIPTS).map((s) => ({ value: s.symbol, label: s.symbol }));
}

let seq = 0;
function rec(values: FormValues, i: number, extra: Partial<SettingsRecord> = {}): SettingsRecord {
  seq += 1;
  return {
    id: `r${seq}`,
    values,
    ipAddress: IP_ADDRESSES[i % IP_ADDRESSES.length],
    addedBy: ADDED_BY[i % ADDED_BY.length],
    createdAt: `${String(10 - (i % 9)).padStart(2, "0")} Dec 2026, ${String(9 + (i % 8)).padStart(2, "0")}:${String((i * 13) % 60).padStart(2, "0")}`,
    active: true,
    ...extra,
  };
}

/* ---------------- Settings ---------------- */

export const expiryRecords: SettingsRecord[] = [
  { segment: "NSE", script: "NIFTY", startDate: "2026-12-01", endDate: "2026-12-26", expiryDate: "2026-12-26" },
  { segment: "NSE", script: "BANKNIFTY", startDate: "2026-12-01", endDate: "2026-12-24", expiryDate: "2026-12-24" },
  { segment: "MCX", script: "CRUDEOIL", startDate: "2026-11-20", endDate: "2026-12-19", expiryDate: "2026-12-19" },
  { segment: "MCX", script: "GOLD", startDate: "2026-12-05", endDate: "2027-02-05", expiryDate: "2027-02-05" },
  { segment: "NOPT", script: "NIFTY 25000 CE", startDate: "2026-12-01", endDate: "2026-12-26", expiryDate: "2026-12-26" },
].map((v, i) => rec(v, i));

export const valanRecords: SettingsRecord[] = [
  { market: "NSE", name: "NSE 08-12 Dec", status: "Open", startDate: "2026-12-08", endDate: "2026-12-12", generated: "No" },
  { market: "MCX", name: "MCX 08-12 Dec", status: "Open", startDate: "2026-12-08", endDate: "2026-12-12", generated: "No" },
  { market: "NSE", name: "NSE 01-05 Dec", status: "Close", startDate: "2026-12-01", endDate: "2026-12-05", generated: "Yes" },
  { market: "MCX", name: "MCX 01-05 Dec", status: "Close", startDate: "2026-12-01", endDate: "2026-12-05", generated: "Yes" },
  { market: "NSE", name: "NSE 24-28 Nov", status: "Close", startDate: "2026-11-24", endDate: "2026-11-28", generated: "Yes" },
].map((v, i) => rec(v, i));

export const scriptListRecords: SettingsRecord[] = SCRIPTS.slice(0, 11).map((s, i) =>
  rec(
    {
      segment: s.segment,
      script: `${s.symbol} ${s.expiry.replace(/ /g, "").toUpperCase()}`,
      expiryDate: s.segment === "MCX" ? ["2027-02-05", "2027-03-05", "2026-12-19", "2026-12-26", "2026-12-31"][i % 5] : "2026-12-26",
      lotSize: String(s.lotSize),
    },
    i,
  ),
);

export const brokerRefreshRecords: SettingsRecord[] = [
  { mode: "NORMAL", client: "C-1042", broker: "B-2001", market: "NSE", valan: VALANS[0], refreshCount: "3", lastUpdate: "12 Dec 2026, 09:20" },
  { mode: "PRO", client: "C-1044", broker: "B-2002", market: "MCX", valan: VALANS[0], refreshCount: "1", lastUpdate: "11 Dec 2026, 18:05" },
  { mode: "NORMAL", client: "C-1046", broker: "B-2003", market: "NSE", valan: VALANS[1], refreshCount: "5", lastUpdate: "05 Dec 2026, 16:40" },
  { mode: "PRO", client: "C-1048", broker: "B-2001", market: "MCX", valan: VALANS[1], refreshCount: "2", lastUpdate: "04 Dec 2026, 11:12" },
].map((v, i) => rec(v, i));

export interface BlockedScript {
  id: string;
  script: string;
  blockedBy: string;
  segment: Segment;
  addedOn: string;
}

export const BLOCK_SOURCES = ["BLOCKED BY NSE", "BANNED BY NSE", "BLOCKED BY MCX", "BLOCKED BY ADMIN"];

export const blockedScripts: BlockedScript[] = [
  { id: "b1", script: "BSE", blockedBy: "BLOCKED BY NSE", segment: "NSE", addedOn: "12 Dec 2026" },
  { id: "b2", script: "HINDCOPPER", blockedBy: "BLOCKED BY NSE", segment: "NSE", addedOn: "12 Dec 2026" },
  { id: "b3", script: "INDUSINDBK", blockedBy: "BANNED BY NSE", segment: "NSE", addedOn: "11 Dec 2026" },
  { id: "b4", script: "MANAPPURAM", blockedBy: "BANNED BY NSE", segment: "NSE", addedOn: "11 Dec 2026" },
  { id: "b5", script: "RBLBANK", blockedBy: "BLOCKED BY NSE", segment: "NSE", addedOn: "10 Dec 2026" },
  { id: "b6", script: "NATURALGAS MINI", blockedBy: "BLOCKED BY MCX", segment: "MCX", addedOn: "09 Dec 2026" },
  { id: "b7", script: "PNB", blockedBy: "BLOCKED BY ADMIN", segment: "NSE", addedOn: "08 Dec 2026" },
];

export const ACCOUNT_ROLES = ["CUSTOMER", "SUBADMIN", "SUPERMASTER", "MASTER", "BROKER"];

export const notificationRecords: SettingsRecord[] = [
  {
    type: "Marquee",
    mode: "Normal",
    accountTypes: ["CUSTOMER", "MASTER", "BROKER"],
    title: "Market timing update",
    startDate: "2026-12-10",
    endDate: "2026-12-31",
    message: "MCX will trade only in the morning session on 25 Dec 2026. कृपया सभी पोज़िशन समय पर स्क्वेयर ऑफ करें।",
  },
  {
    type: "Notification",
    mode: "Pro",
    accountTypes: ["SUPERMASTER", "MASTER"],
    title: "Brokerage revision",
    startDate: "2026-12-12",
    endDate: "2026-12-20",
    message: "Pro mode brokerage for NOPT is revised from Monday. Check the new slabs in Brokerage Settings.",
  },
  {
    type: "Marquee",
    mode: "Normal",
    accountTypes: ["CUSTOMER"],
    title: "Banned scripts",
    startDate: "2026-12-11",
    endDate: "2026-12-13",
    message: "BSE, HINDCOPPER, INDUSINDBK and MANAPPURAM are in the F&O ban list today. Only closing trades are allowed.",
  },
].map((v, i) => rec(v, i));

export const STOP_TRADING_SEGMENTS = ["MCX", "NSE", "NOPT", "NCDS", "MOPT", "SGX"];

export const allowBlockRecords: SettingsRecord[] = [
  { market: "NSE", script: "RELIANCE", master: "M-1001", client: "C-1042" },
  { market: "NSE", script: "BANKNIFTY", master: "M-1002", client: "" },
  { market: "MCX", script: "NATURALGAS", master: "M-1003", client: "C-1045" },
  { market: "MCX", script: "SILVER", master: "M-1001", client: "" },
  { market: "NOPT", script: "NIFTY 24500 PE", master: "M-1004", client: "C-1048" },
].map((v, i) => rec(v, i, { active: i !== 3 }));

/* ---------------- Admin Side ---------------- */

export const holidayRecords: SettingsRecord[] = [
  { holiday: "Christmas", market: "NSE", session: "Full Day", startDate: "2026-12-25", endDate: "2026-12-25" },
  { holiday: "Christmas", market: "MCX", session: "Morning Session", startDate: "2026-12-25", endDate: "2026-12-25" },
  { holiday: "Republic Day", market: "NSE", session: "Full Day", startDate: "2027-01-26", endDate: "2027-01-26" },
  { holiday: "Republic Day", market: "MCX", session: "Full Day", startDate: "2027-01-26", endDate: "2027-01-26" },
  { holiday: "Maha Shivaratri", market: "NSE", session: "Full Day", startDate: "2027-03-06", endDate: "2027-03-06" },
].map((v, i) => rec(v, i));

export const LOT_TYPES = ["VALUE", "LOT", "QTY"];

export const lotQtyRecords: SettingsRecord[] = [
  { market: "NSE", script: "NIFTY", master: "M-1001", client: "C-1042", type: "LOT", maxOrder: "10", positionLimit: "50" },
  { market: "NSE", script: "BANKNIFTY", master: "M-1001", client: "", type: "LOT", maxOrder: "5", positionLimit: "25" },
  { market: "MCX", script: "GOLD", master: "M-1002", client: "C-1044", type: "QTY", maxOrder: "300", positionLimit: "1000" },
  { market: "MCX", script: "CRUDEOIL", master: "M-1003", client: "", type: "LOT", maxOrder: "20", positionLimit: "80" },
  { market: "NSE", script: "RELIANCE", master: "M-1004", client: "C-1047", type: "VALUE", maxOrder: "500000", positionLimit: "2500000" },
  { market: "MCX", script: "SILVER", master: "M-1002", client: "C-1046", type: "LOT", maxOrder: "8", positionLimit: "30" },
  { market: "NOPT", script: "NIFTY 25000 CE", master: "M-1003", client: "C-1049", type: "QTY", maxOrder: "1500", positionLimit: "6000" },
].map((v, i) => rec(v, i));

export const masterHolidayRecords: SettingsRecord[] = [
  { master: "M-1001", market: "MCX", session: "09:00", holiday: "Christmas", date: "2026-12-25" },
  { master: "M-1002", market: "NSE", session: "", holiday: "Christmas", date: "2026-12-25" },
  { master: "M-1003", market: "MCX", session: "06:00", holiday: "New Year", date: "2027-01-01" },
  { master: "M-1004", market: "NSE", session: "", holiday: "Republic Day", date: "2027-01-26" },
].map((v, i) => rec(v, i));

export const MCX_HOLIDAY_TIMES = ["11:30", "11:50"];

export const holidayTimeRecords: SettingsRecord[] = [
  { master: "M-1001", holiday: "Christmas", mcxTime: "11:30" },
  { master: "M-1002", holiday: "Christmas", mcxTime: "11:50" },
  { master: "M-1003", holiday: "New Year", mcxTime: "11:30" },
].map((v, i) => rec(v, i));

export const HOLIDAY_NAMES = ["Christmas", "New Year", "Republic Day", "Maha Shivaratri", "Holi", "Good Friday"];

export const segmentTimingRecords: SettingsRecord[] = [
  { segment: "NSE", startTime: "09:15", endTime: "15:30" },
  { segment: "MCX", startTime: "09:00", endTime: "23:30" },
  { segment: "NOPT", startTime: "09:15", endTime: "15:30" },
  { segment: "COMEX", startTime: "06:00", endTime: "23:55" },
  { segment: "FOREX", startTime: "06:30", endTime: "23:00" },
].map((v, i) => rec(v, i));

export interface ApprovedScript {
  id: string;
  segment: Segment;
  scriptName: string;
  endDate: string;
  expiryDate: string;
  expiryFormat: string;
  lotSize: number;
  approved: boolean;
}

export const approvedScripts: ApprovedScript[] = SCRIPTS.filter((s) => s.expiry !== "Spot").map((s, i) => {
  const expiry = ["2026-12-26", "2026-12-24", "2026-12-26", "2026-12-26", "2026-12-26", "2026-12-26", "2027-02-05", "2027-03-05", "2026-12-19", "2026-12-26", "2026-12-31", "2026-12-26", "2026-12-26"][i] ?? "2026-12-26";
  return {
    id: `ap${i + 1}`,
    segment: s.segment,
    scriptName: s.symbol,
    endDate: expiry,
    expiryDate: expiry,
    expiryFormat: `${s.symbol.split(" ")[0]}${s.expiry.replace(/ /g, "").toUpperCase()}`,
    lotSize: s.lotSize,
    approved: i % 5 !== 3,
  };
});

/* ---------------- Mode log ---------------- */

export interface ModeLog {
  id: string;
  action: "Buy" | "Sell";
  client: string;
  clientName: string;
  market: Segment;
  symbol: string;
  type: "Market" | "Limit" | "Stop Loss";
  mode: "NORMAL" | "PRO";
  lot: number;
  qty: number;
  orderPrice: number;
  message: string;
  userIp: string;
  /** ISO date-time "YYYY-MM-DDTHH:mm:ss". */
  orderTime: string;
}

const LOG_MESSAGES = [
  (m: string) => `Order placed in ${m} mode`,
  (m: string) => `Mode switched to ${m} before order`,
  (m: string) => `Limit order accepted in ${m} mode`,
  (m: string) => `Order rejected: ${m} mode limit reached`,
  (m: string) => `Stop loss triggered in ${m} mode`,
];

export const modeLogs: ModeLog[] = Array.from({ length: 24 }, (_, i) => {
  const script = SCRIPTS[i % SCRIPTS.length];
  const client = CLIENTS[i % CLIENTS.length];
  const mode = i % 3 === 0 ? "PRO" : "NORMAL";
  const lot = (i % 4) + 1;
  const day = 12 - (i % 6);
  return {
    id: `ml${i + 1}`,
    action: i % 2 === 0 ? "Buy" : "Sell",
    client: client.code,
    clientName: client.name,
    market: script.segment,
    symbol: script.symbol,
    type: (["Market", "Limit", "Stop Loss"] as const)[i % 3],
    mode,
    lot,
    qty: lot * script.lotSize,
    orderPrice: Math.round(script.ltp * (1 + ((i % 5) - 2) / 400) * 100) / 100,
    message: LOG_MESSAGES[i % LOG_MESSAGES.length](mode),
    userIp: IP_ADDRESSES[i % IP_ADDRESSES.length],
    orderTime: `2026-12-${String(day).padStart(2, "0")}T${String(9 + (i % 7)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:${String((i * 17) % 60).padStart(2, "0")}`,
  };
});

/** Restart / fetch jobs on the NOPT strike range screen. */
export const RESTART_JOBS = [
  { key: "mcx-ncds", label: "MCX / NCDS", description: "Restart the MCX and NCDS rate feed" },
  { key: "nse-nopt", label: "NSE / NOPT", description: "Restart the NSE and NOPT rate feed" },
  { key: "fetch", label: "Fetch New Script", description: "Pull new contracts from the exchange" },
  { key: "get", label: "Get New Script", description: "Load fetched contracts into the script list" },
];
