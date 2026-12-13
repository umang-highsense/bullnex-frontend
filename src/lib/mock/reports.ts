/**
 * Sample data for the Reports screens. Signed amounts: positive = Cr, negative = Dr.
 */
import { BROKERS, MASTERS, SCRIPTS, VALANS, type Segment } from "./common";
import { CLIENT_DIRECTORY, CASH_MODES, TRADING_DAYS, round2, seeded, type CashMode } from "./finance";

const money = (r: () => number, max: number, min = 0) => round2(min + r() * (max - min));

/* ------------------------------------------------------------------ */
/* Admin side client overall report                                    */
/* ------------------------------------------------------------------ */

export interface ClientOverallRow {
  id: string;
  code: string;
  master: string;
  book: CashMode;
  cash: number;
  valan: number;
  settlement: number;
}

export const clientOverallRows: ClientOverallRow[] = (() => {
  const r = seeded(101);
  return CASH_MODES.flatMap((book) =>
    CLIENT_DIRECTORY.map((c) => ({
      id: `co-${book}-${c.code}`,
      code: c.code,
      master: c.master,
      book,
      cash: money(r, 250000, -80000),
      valan: money(r, 180000, -220000),
      settlement: money(r, 120000, -120000),
    })),
  );
})();

/* ------------------------------------------------------------------ */
/* Ledger report                                                       */
/* ------------------------------------------------------------------ */

export interface LedgerReportRow {
  id: string;
  code: string;
  master: string;
  book: CashMode;
  opening: number;
  debit: number;
  credit: number;
}

export const ledgerReportRows: LedgerReportRow[] = (() => {
  const r = seeded(202);
  return CASH_MODES.flatMap((book) =>
    CLIENT_DIRECTORY.map((c) => ({
      id: `lr-${book}-${c.code}`,
      code: c.code,
      master: c.master,
      book,
      opening: money(r, 300000, -150000),
      debit: money(r, 420000),
      credit: money(r, 420000),
    })),
  );
})();

export interface LedgerLine {
  date: string;
  particulars: string;
  debit: number;
  credit: number;
}

/** A short statement for one ledger row (shown in the Statement modal). */
export function ledgerStatement(row: LedgerReportRow): LedgerLine[] {
  const r = seeded(row.id.length * 97 + Number(row.code.slice(2)));
  const lines: LedgerLine[] = [];
  let debitLeft = row.debit;
  let creditLeft = row.credit;
  const days = TRADING_DAYS.filter(() => r() > 0.35).slice(0, 6);
  days.forEach((date, i) => {
    const last = i === days.length - 1;
    const isCredit = i % 2 === 0;
    if (isCredit) {
      const amt = last ? creditLeft : round2(creditLeft * (0.3 + r() * 0.3));
      creditLeft = round2(creditLeft - amt);
      lines.push({ date, particulars: "Receipt / valan credit", debit: 0, credit: amt });
    } else {
      const amt = last ? debitLeft : round2(debitLeft * (0.3 + r() * 0.3));
      debitLeft = round2(debitLeft - amt);
      lines.push({ date, particulars: "Payment / valan debit", debit: amt, credit: 0 });
    }
  });
  if (creditLeft > 0) lines.push({ date: "2026-12-11", particulars: "Weekly settlement credit", debit: 0, credit: creditLeft });
  if (debitLeft > 0) lines.push({ date: "2026-12-11", particulars: "Brokerage & charges", debit: debitLeft, credit: 0 });
  return lines;
}

/* ------------------------------------------------------------------ */
/* Trial balance                                                       */
/* ------------------------------------------------------------------ */

export interface TrialBalanceRow {
  id: string;
  code: string;
  name: string;
  group: "Client" | "Master" | "Broker" | "System";
  debit: number;
  credit: number;
}

export const trialBalanceRows: TrialBalanceRow[] = (() => {
  const r = seeded(303);
  const people = [
    ...CLIENT_DIRECTORY.map((p) => ({ ...p, group: "Client" as const })),
    ...MASTERS.map((p) => ({ ...p, group: "Master" as const })),
    ...BROKERS.map((p) => ({ ...p, group: "Broker" as const })),
  ];
  const rows: TrialBalanceRow[] = people.map((p) => {
    const bal = money(r, p.group === "Client" ? 350000 : 1800000, p.group === "Client" ? -350000 : -900000);
    return { id: `tb-${p.code}`, code: p.code, name: p.name, group: p.group, debit: bal < 0 ? -bal : 0, credit: bal > 0 ? bal : 0 };
  });
  const dr = rows.reduce((s, x) => s + x.debit, 0);
  const cr = rows.reduce((s, x) => s + x.credit, 0);
  const diff = round2(cr - dr);
  rows.push({
    id: "tb-SYS-01",
    code: "SYS-01",
    name: "Exchange Settlement A/c",
    group: "System",
    debit: diff > 0 ? diff : 0,
    credit: diff < 0 ? -diff : 0,
  });
  return rows;
})();

/* ------------------------------------------------------------------ */
/* Client Cr / Dr                                                      */
/* ------------------------------------------------------------------ */

export interface ClientCrDrRow {
  id: string;
  code: string;
  master: string;
  book: "Cash" | "Valan";
  market: "NSE" | "MCX";
  credit: number;
  debit: number;
}

export const clientCrDrRows: ClientCrDrRow[] = (() => {
  const r = seeded(404);
  const rows: ClientCrDrRow[] = [];
  for (const book of ["Cash", "Valan"] as const) {
    for (const market of ["NSE", "MCX"] as const) {
      for (const c of CLIENT_DIRECTORY) {
        if (r() < 0.25) continue;
        rows.push({
          id: `cd-${book}-${market}-${c.code}`,
          code: c.code,
          master: c.master,
          book,
          market,
          credit: money(r, 260000),
          debit: money(r, 260000),
        });
      }
    }
  }
  return rows;
})();

/* ------------------------------------------------------------------ */
/* No trade place                                                      */
/* ------------------------------------------------------------------ */

export interface NoTradeRow {
  id: string;
  code: string;
  master: string;
  broker: string;
  valan: string;
  lastTrade: string;
  daysIdle: number;
  balance: number;
}

export const noTradeRows: NoTradeRow[] = (() => {
  const r = seeded(505);
  const lastDates = ["2026-11-27", "2026-11-20", "2026-11-13", "2026-10-30", "2026-10-16"];
  const rows: NoTradeRow[] = [];
  VALANS.forEach((valan, vi) => {
    CLIENT_DIRECTORY.forEach((c) => {
      if (r() < 0.6) return;
      const li = Math.min(lastDates.length - 1, vi + Math.floor(r() * 2));
      const last = lastDates[li];
      const daysIdle = Math.round((Date.UTC(2026, 11, 12) - Date.parse(`${last}T00:00:00Z`)) / 86400000);
      rows.push({
        id: `nt-${vi}-${c.code}`,
        code: c.code,
        master: c.master,
        broker: c.broker,
        valan,
        lastTrade: last,
        daysIdle,
        balance: money(r, 180000, -90000),
      });
    });
  });
  return rows;
})();

/* ------------------------------------------------------------------ */
/* Mismatch report                                                     */
/* ------------------------------------------------------------------ */

export interface MismatchRow {
  id: string;
  code: string;
  valan: string;
  backEntry: number;
  oldBalance: number;
  entry: number;
  week: number;
  jv: number;
  newTrialBalance: number;
}

export const mismatchRows: MismatchRow[] = (() => {
  const r = seeded(606);
  const rows: MismatchRow[] = [];
  VALANS.slice(0, 2).forEach((valan, vi) => {
    CLIENT_DIRECTORY.forEach((c) => {
      const backEntry = r() < 0.3 ? money(r, 5000, -2000) : 0;
      const oldBalance = money(r, 300000, -150000);
      const entry = money(r, 120000, -60000);
      const week = money(r, 90000, -110000);
      const jv = r() < 0.4 ? money(r, 40000, -40000) : 0;
      const total = round2(backEntry + oldBalance + entry + week + jv);
      const off = r() < 0.3 ? money(r, 2500, -2500) : 0;
      rows.push({ id: `mm-${vi}-${c.code}`, code: c.code, valan, backEntry, oldBalance, entry, week, jv, newTrialBalance: round2(total + off) });
    });
  });
  return rows;
})();

export const mismatchTotal = (m: MismatchRow) => round2(m.backEntry + m.oldBalance + m.entry + m.week + m.jv);
export const mismatchDiff = (m: MismatchRow) => round2(m.newTrialBalance - mismatchTotal(m));

/* ------------------------------------------------------------------ */
/* All reports (report builder)                                        */
/* ------------------------------------------------------------------ */

export const REPORT_TYPES = ["Bill Summary", "Hodiyu", "Brokerage", "Position"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const REPORT_OPTIONS: Record<ReportType, string[]> = {
  "Bill Summary": [
    "Summary Bill (T Format)",
    "Script Wise Bill (T Format)",
    "Script Wise Bill (Position & Ledger – T Format)",
    "Script Wise Bill (T Format Without BF – CF)",
  ],
  Hodiyu: [
    "Trade Hodiyu",
    "Trade Hodiyu (Summary)",
    "Client Hodiyu (Weekly)",
    "Client Script Wise Hodiyu (Weekly)",
    "Client Hodiyu (Over All)",
    "Client Script Wise Hodiyu (Over All)",
  ],
  Brokerage: [
    "Client Wise Brokerage",
    "Broker Wise Brokerage",
    "Sub-Admin Wise Brokerage",
    "Super Master Wise Brokerage",
    "Master Wise Brokerage",
    "Dealer Wise Brokerage",
  ],
  Position: ["All Position", "O/S Position", "All Position Without BF/CF", "All Position Broker"],
};

export interface ReportParams {
  type: ReportType;
  report: string;
  clients: string[];
  scripts: string[];
  segments: string[];
  masters: string[];
  brokers: string[];
  withoutBrokerage: boolean;
}

/** One generic result row; each report type shows the fields it needs. */
export interface ReportRow {
  id: string;
  party: string;
  partyName: string;
  script: string;
  segment: Segment | "";
  expiry: string;
  buyQty: number;
  sellQty: number;
  buyAmt: number;
  sellAmt: number;
  avgPrice: number;
  ltp: number;
  trades: number;
  turnover: number;
  gross: number;
  brokerage: number;
  net: number;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const OTHER_LEVELS: Record<string, { code: string; name: string }[]> = {
  "Sub-Admin Wise Brokerage": [
    { code: "SA-01", name: "Ketan Vora" },
    { code: "SA-02", name: "Manish Kothari" },
  ],
  "Super Master Wise Brokerage": [
    { code: "SM-01", name: "Paresh Dudhat" },
    { code: "SM-02", name: "Alpesh Kathiriya" },
    { code: "SM-03", name: "Bharat Sheta" },
  ],
  "Dealer Wise Brokerage": [
    { code: "D-301", name: "Rohit Gajjar" },
    { code: "D-302", name: "Tushar Dhameliya" },
    { code: "D-303", name: "Vipul Akbari" },
  ],
};

/** Builds a deterministic sample result for the chosen report and filters. */
export function buildReport(p: ReportParams): ReportRow[] {
  const r = seeded(hash(JSON.stringify(p)));
  const scripts = SCRIPTS.filter(
    (s) => (p.scripts.length === 0 || p.scripts.includes(s.symbol)) && (p.segments.length === 0 || p.segments.includes(s.segment)),
  );
  let clients = CLIENT_DIRECTORY.filter(
    (c) =>
      (p.clients.length === 0 || p.clients.includes(c.code)) &&
      (p.masters.length === 0 || p.masters.includes(c.master)) &&
      (p.brokers.length === 0 || p.brokers.includes(c.broker)),
  );
  if (p.clients.length === 0) clients = clients.slice(0, 8);

  const rows: ReportRow[] = [];
  const blank = { script: "", segment: "" as const, expiry: "", buyQty: 0, sellQty: 0, buyAmt: 0, sellAmt: 0, avgPrice: 0, ltp: 0, trades: 0, turnover: 0 };

  if (p.type === "Brokerage") {
    const parties =
      p.report === "Broker Wise Brokerage"
        ? BROKERS.filter((b) => p.brokers.length === 0 || p.brokers.includes(b.code))
        : p.report === "Master Wise Brokerage"
          ? MASTERS.filter((m) => p.masters.length === 0 || p.masters.includes(m.code))
          : (OTHER_LEVELS[p.report] ?? clients);
    for (const party of parties) {
      const trades = 20 + Math.floor(r() * 380);
      const turnover = round2(trades * (40000 + r() * 260000));
      const brokerage = p.withoutBrokerage ? 0 : round2(turnover * 0.0003);
      const gross = brokerage;
      rows.push({ ...blank, id: party.code, party: party.code, partyName: party.name, trades, turnover, gross, brokerage, net: round2(brokerage * 0.6) });
    }
    return rows;
  }

  if (scripts.length === 0) return rows;
  for (const c of clients) {
    const picks = scripts.filter(() => r() > 0.55).slice(0, 3);
    if (picks.length === 0) picks.push(scripts[Math.floor(r() * scripts.length)]);
    for (const s of picks) {
      const lots = 1 + Math.floor(r() * 10);
      const buyQty = lots * s.lotSize;
      const sellLots = p.type === "Position" ? Math.floor(r() * lots) : Math.max(0, lots - Math.floor(r() * 3));
      const sellQty = sellLots * s.lotSize;
      const buyRate = s.ltp * (1 - (r() - 0.5) * 0.03);
      const sellRate = s.ltp * (1 + (r() - 0.5) * 0.03);
      const buyAmt = round2(buyQty * buyRate);
      const sellAmt = round2(sellQty * sellRate);
      const openQty = buyQty - sellQty;
      const gross = round2(sellAmt - sellQty * buyRate + (p.type === "Position" ? openQty * (s.ltp - buyRate) : 0));
      const brokerage = p.withoutBrokerage ? 0 : round2((buyAmt + sellAmt) * 0.0002);
      rows.push({
        id: `${c.code}-${s.symbol}`,
        party: c.code,
        partyName: c.name,
        script: s.symbol,
        segment: s.segment,
        expiry: s.expiry,
        buyQty,
        sellQty,
        buyAmt,
        sellAmt,
        avgPrice: round2(buyRate),
        ltp: s.ltp,
        trades: lots + sellLots,
        turnover: round2(buyAmt + sellAmt),
        gross,
        brokerage,
        net: round2(gross - brokerage),
      });
    }
  }
  return p.report.startsWith("O/S") ? rows.filter((x) => x.buyQty !== x.sellQty) : rows;
}
