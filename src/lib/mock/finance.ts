/**
 * Sample data for the Financials screens (Cash Book, Cash & Deposit Entry, JV, JV Broker).
 * Also holds the client directory + seeded random helper reused by reports.ts and logs.ts.
 */
import { BROKERS, CLIENTS, MASTERS, toPersonOptions, type PersonOption } from "./common";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Deterministic pseudo-random generator (mulberry32) so mock data is stable between renders. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Trading days of the current month used across the mock data (Dec 2026). */
export const TRADING_DAYS = [
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
];

export const TODAY = "2026-12-12";
export const MONTH_RANGE = { from: "2026-12-01", to: TODAY };

export const IPS = ["103.21.58.142", "49.36.112.7", "152.58.96.21", "106.215.40.88", "27.61.204.13", "117.99.65.230"];

export const ADMIN_USERS = ["admin", "ops.priya", "ops.karan"];

/* ------------------------------------------------------------------ */
/* Client directory                                                    */
/* ------------------------------------------------------------------ */

export interface ClientInfo extends PersonOption {
  master: string;
  broker: string;
}

const EXTRA_CLIENTS: PersonOption[] = [
  { code: "C-1050", name: "Nikunj Vekariya" },
  { code: "C-1051", name: "Hiren Sojitra" },
  { code: "C-1052", name: "Ankit Ramani" },
  { code: "C-1053", name: "Yash Dobariya" },
  { code: "C-1054", name: "Kishan Bhalala" },
  { code: "C-1055", name: "Darshan Kakadiya" },
  { code: "C-1056", name: "Mayur Gondaliya" },
  { code: "C-1057", name: "Pooja Malaviya" },
];

export const CLIENT_DIRECTORY: ClientInfo[] = [...CLIENTS, ...EXTRA_CLIENTS].map((c, i) => ({
  ...c,
  master: MASTERS[i % MASTERS.length].code,
  broker: BROKERS[i % BROKERS.length].code,
}));

export const allClientOptions = toPersonOptions(CLIENT_DIRECTORY);

const NAME_BY_CODE = new Map<string, string>(
  [...MASTERS, ...BROKERS, ...CLIENT_DIRECTORY].map((p) => [p.code, p.name]),
);

/** "C-1042" -> "Mehul Kanani" */
export const personName = (code: string) => NAME_BY_CODE.get(code) ?? code;
/** "C-1042" -> "C-1042 · Mehul Kanani" */
export const personLabel = (code: string) => `${code} · ${personName(code)}`;

/** Every account a JV can move money between (clients, masters, brokers). */
export const jvAccountOptions = [
  ...toPersonOptions(CLIENT_DIRECTORY).map((o) => ({ ...o, description: "Client" })),
  ...toPersonOptions(MASTERS).map((o) => ({ ...o, description: "Master" })),
  ...toPersonOptions(BROKERS).map((o) => ({ ...o, description: "Broker" })),
];

/** Current wallet balance per account. Positive = Cr, negative = Dr. */
export const ACCOUNT_BALANCES: Record<string, number> = (() => {
  const r = seeded(42);
  const out: Record<string, number> = {};
  for (const p of [...CLIENT_DIRECTORY, ...MASTERS, ...BROKERS]) {
    const big = p.code.startsWith("C-") ? 400000 : 2500000;
    out[p.code] = round2((r() - 0.3) * big);
  }
  return out;
})();

/* ------------------------------------------------------------------ */
/* Cash Book                                                           */
/* ------------------------------------------------------------------ */

export const CASH_MODES = ["Cash", "Deposit", "Settlement"] as const;
export type CashMode = (typeof CASH_MODES)[number];

export interface CashBookEntry {
  id: string;
  date: string;
  voucher: string;
  mode: CashMode;
  account: string;
  particulars: string;
  receipt: number;
  payment: number;
}

const RECEIPT_NOTES = ["Margin received", "Bank transfer received (NEFT)", "UPI receipt", "Weekly settlement received", "Cash deposit at office"];
const PAYMENT_NOTES = ["Profit payout", "Withdrawal paid (IMPS)", "Settlement paid", "Cash paid at office", "Refund of excess margin"];

export const cashBookEntries: CashBookEntry[] = (() => {
  const r = seeded(7);
  const rows: CashBookEntry[] = [];
  let n = 1;
  for (const mode of CASH_MODES) {
    for (const date of TRADING_DAYS) {
      const count = 1 + Math.floor(r() * 3);
      for (let k = 0; k < count; k++) {
        const client = CLIENT_DIRECTORY[Math.floor(r() * CLIENT_DIRECTORY.length)];
        const isReceipt = r() > 0.45;
        const amount = round2(Math.round((5000 + r() * 245000) / 100) * 100);
        const notes = isReceipt ? RECEIPT_NOTES : PAYMENT_NOTES;
        rows.push({
          id: `cb-${n}`,
          date,
          voucher: `${mode.slice(0, 2).toUpperCase()}-${String(n).padStart(4, "0")}`,
          mode,
          account: client.code,
          particulars: notes[Math.floor(r() * notes.length)],
          receipt: isReceipt ? amount : 0,
          payment: isReceipt ? 0 : amount,
        });
        n++;
      }
    }
  }
  return rows;
})();

export const CASH_BOOK_OPENING: Record<CashMode, number> = {
  Cash: 845200,
  Deposit: 2318750.5,
  Settlement: -412600,
};

/* ------------------------------------------------------------------ */
/* Cash & Deposit Entry                                                */
/* ------------------------------------------------------------------ */

export const ENTRY_TYPES = ["Receive", "Payment"] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export interface CashEntry {
  id: string;
  account: string;
  type: EntryType;
  mode: CashMode;
  date: string;
  time: string;
  amount: number;
  remark: string;
  addedBy: string;
  ip: string;
}

export const cashEntries: CashEntry[] = [
  { id: "ce-14", account: "C-1046", type: "Receive", mode: "Deposit", date: "2026-12-12", time: "11:42:08", amount: 150000, remark: "NEFT from HDFC Bank a/c ending 4471", addedBy: "admin", ip: IPS[0] },
  { id: "ce-13", account: "C-1050", type: "Payment", mode: "Cash", date: "2026-12-12", time: "10:15:51", amount: 42500, remark: "Cash payout at Surat office", addedBy: "ops.priya", ip: IPS[1] },
  { id: "ce-12", account: "C-1043", type: "Receive", mode: "Cash", date: "2026-12-11", time: "17:05:22", amount: 75000, remark: "Margin top-up", addedBy: "admin", ip: IPS[0] },
  { id: "ce-11", account: "C-1055", type: "Payment", mode: "Settlement", date: "2026-12-11", time: "16:48:09", amount: 218430.75, remark: "Valan 01–05 Dec settlement", addedBy: "ops.karan", ip: IPS[2] },
  { id: "ce-10", account: "C-1042", type: "Receive", mode: "Deposit", date: "2026-12-10", time: "12:31:44", amount: 300000, remark: "RTGS – ICICI Bank", addedBy: "admin", ip: IPS[0] },
  { id: "ce-9", account: "C-1048", type: "Payment", mode: "Deposit", date: "2026-12-10", time: "11:02:17", amount: 64000, remark: "Withdrawal request #8812", addedBy: "ops.priya", ip: IPS[1] },
  { id: "ce-8", account: "C-1052", type: "Receive", mode: "Settlement", date: "2026-12-09", time: "18:20:03", amount: 98760.4, remark: "Loss recovered for valan 24–28 Nov", addedBy: "ops.karan", ip: IPS[2] },
  { id: "ce-7", account: "C-1045", type: "Receive", mode: "Cash", date: "2026-12-09", time: "13:47:36", amount: 50000, remark: "Cash received by Hardik", addedBy: "admin", ip: IPS[3] },
  { id: "ce-6", account: "C-1057", type: "Payment", mode: "Cash", date: "2026-12-08", time: "15:12:58", amount: 25000, remark: "Partial profit payout", addedBy: "ops.priya", ip: IPS[1] },
  { id: "ce-5", account: "C-1044", type: "Receive", mode: "Deposit", date: "2026-12-08", time: "10:05:11", amount: 125000, remark: "UPI – Google Pay", addedBy: "admin", ip: IPS[0] },
  { id: "ce-4", account: "C-1053", type: "Payment", mode: "Settlement", date: "2026-12-07", time: "17:55:40", amount: 143250, remark: "Weekly settlement paid", addedBy: "ops.karan", ip: IPS[2] },
  { id: "ce-3", account: "C-1049", type: "Receive", mode: "Cash", date: "2026-12-04", time: "12:40:27", amount: 60000, remark: "Opening margin", addedBy: "admin", ip: IPS[0] },
  { id: "ce-2", account: "C-1047", type: "Receive", mode: "Deposit", date: "2026-12-03", time: "11:18:09", amount: 200000, remark: "NEFT – Kotak Bank", addedBy: "ops.priya", ip: IPS[1] },
  { id: "ce-1", account: "C-1051", type: "Payment", mode: "Deposit", date: "2026-12-02", time: "16:22:50", amount: 35000, remark: "Withdrawal request #8790", addedBy: "admin", ip: IPS[3] },
];

/* ------------------------------------------------------------------ */
/* JV (journal voucher)                                                */
/* ------------------------------------------------------------------ */

export interface JvEntry {
  id: string;
  voucher: string;
  from: string;
  to: string;
  date: string;
  type: EntryType;
  amount: number;
  remark: string;
  ip: string;
  addedBy: string;
}

export const jvHistory: JvEntry[] = [
  { id: "jv-9", voucher: "JV-0109", from: "M-1001", to: "C-1042", date: "2026-12-11", type: "Receive", amount: 50000, remark: "Margin support from master", ip: IPS[0], addedBy: "admin" },
  { id: "jv-8", voucher: "JV-0108", from: "C-1047", to: "C-1048", date: "2026-12-10", type: "Payment", amount: 18500, remark: "Family account transfer", ip: IPS[1], addedBy: "ops.priya" },
  { id: "jv-7", voucher: "JV-0107", from: "B-2002", to: "M-1002", date: "2026-12-10", type: "Payment", amount: 72340.5, remark: "Brokerage share – Nov", ip: IPS[2], addedBy: "ops.karan" },
  { id: "jv-6", voucher: "JV-0106", from: "C-1053", to: "M-1003", date: "2026-12-09", type: "Payment", amount: 41000, remark: "Loss adjustment", ip: IPS[0], addedBy: "admin" },
  { id: "jv-5", voucher: "JV-0105", from: "M-1004", to: "C-1056", date: "2026-12-08", type: "Receive", amount: 25000, remark: "Bonus credit", ip: IPS[3], addedBy: "admin" },
  { id: "jv-4", voucher: "JV-0104", from: "C-1044", to: "C-1045", date: "2026-12-07", type: "Payment", amount: 10000, remark: "Internal transfer", ip: IPS[1], addedBy: "ops.priya" },
  { id: "jv-3", voucher: "JV-0103", from: "M-1001", to: "B-2001", date: "2026-12-04", type: "Payment", amount: 95600, remark: "Brokerage payout", ip: IPS[0], addedBy: "admin" },
  { id: "jv-2", voucher: "JV-0102", from: "C-1050", to: "C-1051", date: "2026-12-03", type: "Payment", amount: 15000, remark: "Shifted margin", ip: IPS[2], addedBy: "ops.karan" },
  { id: "jv-1", voucher: "JV-0101", from: "M-1002", to: "C-1043", date: "2026-12-01", type: "Receive", amount: 30000, remark: "Opening balance adjustment", ip: IPS[0], addedBy: "admin" },
];

/* ------------------------------------------------------------------ */
/* JV Broker                                                           */
/* ------------------------------------------------------------------ */

export interface BrokerClient {
  code: string;
  name: string;
  balance: number;
}

/** Each broker's clients with their wallet balance (positive = Cr). */
export const brokerClients: Record<string, BrokerClient[]> = Object.fromEntries(
  BROKERS.map((b) => [
    b.code,
    CLIENT_DIRECTORY.filter((c) => c.broker === b.code).map((c) => ({
      code: c.code,
      name: c.name,
      balance: ACCOUNT_BALANCES[c.code],
    })),
  ]),
);

export interface JvBrokerEntry {
  id: string;
  broker: string;
  date: string;
  amount: number;
  remark: string;
  ip: string;
  addedBy: string;
  clients: { code: string; amount: number }[];
}

export const jvBrokerHistory: JvBrokerEntry[] = [
  {
    id: "jvb-3",
    broker: "B-2001",
    date: "2026-12-07",
    amount: 186420.5,
    remark: "Weekly broker JV",
    ip: IPS[0],
    addedBy: "admin",
    clients: [
      { code: "C-1042", amount: 98420.5 },
      { code: "C-1045", amount: 88000 },
    ],
  },
  {
    id: "jvb-2",
    broker: "B-2002",
    date: "2026-12-04",
    amount: 64250,
    remark: "Client balances moved to broker",
    ip: IPS[1],
    addedBy: "ops.priya",
    clients: [{ code: "C-1043", amount: 64250 }],
  },
  {
    id: "jvb-1",
    broker: "B-2003",
    date: "2026-11-30",
    amount: 142800,
    remark: "Month-end broker JV",
    ip: IPS[2],
    addedBy: "ops.karan",
    clients: [
      { code: "C-1044", amount: 52800 },
      { code: "C-1047", amount: 60000 },
      { code: "C-1050", amount: 30000 },
    ],
  },
];
