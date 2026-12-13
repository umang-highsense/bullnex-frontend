/**
 * Sample data for the Trading / Market area: market watch, positions, trades,
 * margin management, manual and bulk trading. Static UI, no API.
 * All values are generated from a seeded PRNG so server and client render the same.
 */
import { BROKERS, CLIENTS, MASTERS, SCRIPTS, SEGMENTS, type Script, type Segment } from "./common";

/* ---------------- Helpers ---------------- */

/** Deterministic PRNG (mulberry32) so mock data is stable between renders. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

const pick = <T,>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)];

/** Price precision: 4 decimals for small quotes (FX, COMEX metals), else 2. */
export function priceDecimals(price: number) {
  return Math.abs(price) < 10 ? 4 : 2;
}

/** Tick size used to round simulated prices. */
export function tickSize(price: number) {
  if (price < 10) return 0.0001;
  if (price < 100) return 0.01;
  return 0.05;
}

export const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/* ---------------- Script universe ---------------- */

/** Every script that can be added to a watchlist (shared SCRIPTS + extra contracts). */
export const SCRIPT_UNIVERSE: Script[] = [
  ...SCRIPTS,
  // NSE futures
  { symbol: "FINNIFTY", segment: "NSE", expiry: "26 Dec 2026", lotSize: 65, ltp: 23980.5, change: 0.28 },
  { symbol: "SBIN", segment: "NSE", expiry: "26 Dec 2026", lotSize: 750, ltp: 812.4, change: 0.94 },
  { symbol: "ICICIBANK", segment: "NSE", expiry: "26 Dec 2026", lotSize: 700, ltp: 1284.6, change: -0.52 },
  { symbol: "AXISBANK", segment: "NSE", expiry: "26 Dec 2026", lotSize: 625, ltp: 1142.3, change: 0.41 },
  { symbol: "TATAMOTORS", segment: "NSE", expiry: "26 Dec 2026", lotSize: 550, ltp: 782.15, change: -1.38 },
  { symbol: "ITC", segment: "NSE", expiry: "26 Dec 2026", lotSize: 1600, ltp: 468.9, change: 0.18 },
  { symbol: "LT", segment: "NSE", expiry: "26 Dec 2026", lotSize: 150, ltp: 3612.5, change: 0.77 },
  { symbol: "MARUTI", segment: "NSE", expiry: "26 Dec 2026", lotSize: 50, ltp: 11240, change: -0.33 },
  { symbol: "BHARTIARTL", segment: "NSE", expiry: "26 Dec 2026", lotSize: 475, ltp: 1612.35, change: 1.05 },
  { symbol: "HINDUNILVR", segment: "NSE", expiry: "26 Dec 2026", lotSize: 300, ltp: 2386.4, change: -0.21 },
  // MCX futures
  { symbol: "GOLDM", segment: "MCX", expiry: "05 Jan 2027", lotSize: 10, ltp: 77380, change: 0.45 },
  { symbol: "SILVERM", segment: "MCX", expiry: "27 Feb 2027", lotSize: 5, ltp: 91720, change: 1.29 },
  { symbol: "CRUDEOILM", segment: "MCX", expiry: "19 Dec 2026", lotSize: 10, ltp: 6015, change: -2.08 },
  { symbol: "ALUMINIUM", segment: "MCX", expiry: "31 Dec 2026", lotSize: 5000, ltp: 241.35, change: 0.36 },
  { symbol: "ZINC", segment: "MCX", expiry: "31 Dec 2026", lotSize: 5000, ltp: 278.9, change: -0.44 },
  { symbol: "LEAD", segment: "MCX", expiry: "31 Dec 2026", lotSize: 5000, ltp: 182.6, change: 0.09 },
  // NSE options
  { symbol: "NIFTY 24800 CE", segment: "NOPT", expiry: "26 Dec 2026", lotSize: 75, ltp: 186.2, change: 5.12 },
  { symbol: "NIFTY 24800 PE", segment: "NOPT", expiry: "26 Dec 2026", lotSize: 75, ltp: 172.9, change: -4.36 },
  { symbol: "BANKNIFTY 54000 CE", segment: "NOPT", expiry: "24 Dec 2026", lotSize: 30, ltp: 312.4, change: -3.85 },
  { symbol: "BANKNIFTY 53000 PE", segment: "NOPT", expiry: "24 Dec 2026", lotSize: 30, ltp: 228.6, change: 2.94 },
  { symbol: "RELIANCE 1300 CE", segment: "NOPT", expiry: "26 Dec 2026", lotSize: 500, ltp: 24.35, change: 11.2 },
  // MCX options
  { symbol: "CRUDEOIL 6100 CE", segment: "MOPT", expiry: "16 Dec 2026", lotSize: 100, ltp: 142.5, change: -9.4 },
  { symbol: "CRUDEOIL 5900 PE", segment: "MOPT", expiry: "16 Dec 2026", lotSize: 100, ltp: 98.3, change: 12.6 },
  { symbol: "GOLD 78000 CE", segment: "MOPT", expiry: "24 Jan 2027", lotSize: 100, ltp: 812, change: 3.8 },
  { symbol: "NATURALGAS 280 CE", segment: "MOPT", expiry: "22 Dec 2026", lotSize: 1250, ltp: 14.85, change: 18.4 },
  { symbol: "SILVER 92000 PE", segment: "MOPT", expiry: "24 Feb 2027", lotSize: 30, ltp: 1846, change: -5.7 },
  // NSE currency derivatives
  { symbol: "USDINR", segment: "NCDS", expiry: "29 Dec 2026", lotSize: 1000, ltp: 84.7225, change: 0.06 },
  { symbol: "EURINR", segment: "NCDS", expiry: "29 Dec 2026", lotSize: 1000, ltp: 89.3575, change: -0.14 },
  { symbol: "GBPINR", segment: "NCDS", expiry: "29 Dec 2026", lotSize: 1000, ltp: 107.585, change: 0.21 },
  { symbol: "JPYINR", segment: "NCDS", expiry: "29 Dec 2026", lotSize: 1000, ltp: 55.4175, change: -0.32 },
  // COMEX
  { symbol: "GC (Gold)", segment: "COMEX", expiry: "26 Feb 2027", lotSize: 100, ltp: 2668.4, change: 0.31 },
  { symbol: "SI (Silver)", segment: "COMEX", expiry: "26 Mar 2027", lotSize: 5000, ltp: 31.42, change: 1.12 },
  { symbol: "CL (Crude)", segment: "COMEX", expiry: "19 Jan 2027", lotSize: 1000, ltp: 71.85, change: -1.84 },
  { symbol: "HG (Copper)", segment: "COMEX", expiry: "26 Mar 2027", lotSize: 25000, ltp: 4.1825, change: 0.27 },
  { symbol: "NG (Nat Gas)", segment: "COMEX", expiry: "27 Jan 2027", lotSize: 10000, ltp: 3.2145, change: 2.66 },
  // FOREX
  { symbol: "GBPUSD", segment: "FOREX", expiry: "Spot", lotSize: 1000, ltp: 1.2714, change: 0.12 },
  { symbol: "USDJPY", segment: "FOREX", expiry: "Spot", lotSize: 1000, ltp: 151.86, change: -0.24 },
  { symbol: "AUDUSD", segment: "FOREX", expiry: "Spot", lotSize: 1000, ltp: 0.6542, change: 0.05 },
  { symbol: "XAGUSD", segment: "FOREX", expiry: "Spot", lotSize: 50, ltp: 31.38, change: 1.08 },
  // GLOBAL indices (CFD)
  { symbol: "US30", segment: "GLOBAL", expiry: "Spot", lotSize: 1, ltp: 43820, change: 0.42 },
  { symbol: "NAS100", segment: "GLOBAL", expiry: "Spot", lotSize: 1, ltp: 21280, change: 0.88 },
  { symbol: "SPX500", segment: "GLOBAL", expiry: "Spot", lotSize: 1, ltp: 6042.5, change: 0.51 },
  { symbol: "GER40", segment: "GLOBAL", expiry: "Spot", lotSize: 1, ltp: 20380, change: -0.27 },
  { symbol: "UK100", segment: "GLOBAL", expiry: "Spot", lotSize: 1, ltp: 8312, change: -0.12 },
  { symbol: "JP225", segment: "GLOBAL", expiry: "Spot", lotSize: 1, ltp: 39470, change: 0.65 },
];

export const findScript = (symbol: string) => SCRIPT_UNIVERSE.find((s) => s.symbol === symbol);

export const scriptsBySegment = (segment: string) => SCRIPT_UNIVERSE.filter((s) => s.segment === segment);

/** Segments whose contracts carry open interest. */
export const OI_SEGMENTS: Segment[] = ["NSE", "MCX", "NOPT", "MOPT", "NCDS", "COMEX"];

/* ---------------- Market watch ---------------- */

export interface WatchRow {
  id: string;
  symbol: string;
  segment: Segment;
  expiry: string;
  lotSize: number;
  /** Price the session started from; used to seed the chart (stays fixed). */
  basePrice: number;
  ltp: number;
  bid: number;
  ask: number;
  open: number;
  high: number;
  low: number;
  /** Previous close. */
  close: number;
  volume: number;
  oi: number;
  lastTradeTime: string;
}

/** Bid/ask spread around the LTP (same spread the order ticket uses). */
export const spreadOf = (ltp: number) => ({ bid: ltp * 0.9998, ask: ltp * 1.0002 });

export function toWatchRow(s: Script): WatchRow {
  const r = rng(hash(s.symbol));
  const close = s.ltp / (1 + s.change / 100);
  const open = close * (1 + (r() - 0.5) * 0.006);
  const high = Math.max(open, s.ltp) * (1 + r() * 0.006);
  const low = Math.min(open, s.ltp) * (1 - r() * 0.006);
  const step = tickSize(s.ltp);
  const { bid, ask } = spreadOf(s.ltp);
  const mm = Math.floor(10 + r() * 49);
  const ss = Math.floor(r() * 59);
  return {
    id: s.symbol,
    symbol: s.symbol,
    segment: s.segment,
    expiry: s.expiry,
    lotSize: s.lotSize,
    basePrice: s.ltp,
    ltp: s.ltp,
    bid,
    ask,
    open: roundTo(open, step),
    high: roundTo(high, step),
    low: roundTo(low, step),
    close: roundTo(close, step),
    volume: Math.floor((20000 + r() * 980000) / 10) * 10,
    oi: OI_SEGMENTS.includes(s.segment) ? Math.floor((5000 + r() * 395000) / 25) * 25 : 0,
    lastTradeTime: `15:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`,
  };
}

/** Initial watchlist: most of each segment's scripts, leaving a few to add. */
export const INITIAL_WATCHLIST: WatchRow[] = SEGMENTS.flatMap((seg) => {
  const list = scriptsBySegment(seg);
  return list.slice(0, Math.max(1, list.length - 2)).map(toWatchRow);
});

/* ---------------- Positions ---------------- */

export interface Position {
  id: string;
  segment: Segment;
  clientCode: string;
  clientName: string;
  broker: string;
  master: string;
  symbol: string;
  expiry: string;
  lotSize: number;
  buyQty: number;
  buyAvg: number;
  sellQty: number;
  sellAvg: number;
  ltp: number;
  mode: "NORMAL" | "PRO";
}

const positionScripts = SCRIPT_UNIVERSE.filter((s) => ["NSE", "MCX", "NOPT", "MOPT", "NCDS"].includes(s.segment));

export const POSITIONS: Position[] = (() => {
  const r = rng(42);
  const rows: Position[] = [];
  CLIENTS.forEach((c, ci) => {
    const count = 2 + Math.floor(r() * 3);
    const used = new Set<string>();
    for (let i = 0; i < count; i++) {
      const s = pick(r, positionScripts);
      if (used.has(s.symbol)) continue;
      used.add(s.symbol);
      const lots = 1 + Math.floor(r() * 6);
      const longSide = r() > 0.4;
      const buyLots = longSide ? lots + Math.floor(r() * 3) : Math.floor(r() * lots);
      const sellLots = longSide ? Math.floor(r() * lots) : lots + Math.floor(r() * 3);
      const step = tickSize(s.ltp);
      rows.push({
        id: `P-${ci}${i}`,
        segment: s.segment,
        clientCode: c.code,
        clientName: c.name,
        broker: BROKERS[ci % BROKERS.length].code,
        master: MASTERS[ci % MASTERS.length].code,
        symbol: s.symbol,
        expiry: s.expiry,
        lotSize: s.lotSize,
        buyQty: buyLots * s.lotSize,
        buyAvg: roundTo(s.ltp * (1 + (r() - 0.55) * 0.03), step),
        sellQty: sellLots * s.lotSize,
        sellAvg: roundTo(s.ltp * (1 + (r() - 0.45) * 0.03), step),
        ltp: s.ltp,
        mode: r() > 0.3 ? "NORMAL" : "PRO",
      });
    }
  });
  return rows;
})();

/* ---------------- Trades ---------------- */

export const TRADE_ORDER_TYPES = [
  "MARKET",
  "LIMIT",
  "ALL LIMIT",
  "CLOSE POSITION M",
  "CLOSE POSITION L",
  "STOPLOSS",
  "EXIT M2M",
  "EXIT ALL",
  "INTRADAY AUTO SQ",
  "FUTURE AUTO CLOSE",
  "BF",
  "CF",
  "BF & CF",
  "ROLLOVER",
  "ROLLOVER ALL",
] as const;

export const MASTER_TYPES = ["Sub Admin", "Super Master", "Master", "Dealer", "Operator"] as const;

export interface Trade {
  id: string;
  device: "Web" | "Mobile";
  clientCode: string;
  clientName: string;
  broker: string;
  masterType: string;
  segment: Segment;
  symbol: string;
  expiry: string;
  side: "Buy" | "Sell";
  lot: number;
  qty: number;
  orderPrice: number;
  netPrice: number;
  ltp: number;
  usdRate: number | null;
  orderType: string;
  orderTime: string;
  executeTime: string;
  tid: string;
  addedBy: string;
  ip: string;
  mode: "NORMAL" | "PRO";
  status: "Executed" | "Pending";
}

const ADDED_BY = ["Self", "Admin", "M-1001", "M-1002", "B-2001", "Dealer D-3004"];
const IPS = ["103.21.58.14", "49.36.112.7", "157.32.85.201", "106.205.17.66", "117.99.204.13", "27.58.140.92"];
const USD_SEGMENTS: Segment[] = ["COMEX", "FOREX", "GLOBAL"];

const two = (n: number) => String(n).padStart(2, "0");

export const TRADES: Trade[] = (() => {
  const r = rng(7);
  return Array.from({ length: 36 }, (_, i) => {
    const s = pick(r, SCRIPT_UNIVERSE);
    const c = pick(r, CLIENTS);
    const pending = i % 4 === 3;
    const side = r() > 0.5 ? "Buy" : "Sell";
    const lot = 1 + Math.floor(r() * 5);
    const step = tickSize(s.ltp);
    const orderPrice = roundTo(s.ltp * (1 + (r() - 0.5) * 0.02), step);
    const brokerage = s.ltp * 0.0003;
    const h = 9 + Math.floor(r() * 6);
    const m = Math.floor(r() * 60);
    const sec = Math.floor(r() * 60);
    const day = 8 + Math.floor(r() * 5);
    return {
      id: `T-${5100 + i}`,
      device: r() > 0.45 ? "Mobile" : "Web",
      clientCode: c.code,
      clientName: c.name,
      broker: pick(r, BROKERS).code,
      masterType: pick(r, MASTER_TYPES),
      segment: s.segment,
      symbol: s.symbol,
      expiry: s.expiry,
      side,
      lot,
      qty: lot * s.lotSize,
      orderPrice,
      netPrice: roundTo(side === "Buy" ? orderPrice + brokerage : orderPrice - brokerage, step),
      ltp: s.ltp,
      usdRate: USD_SEGMENTS.includes(s.segment) ? 84.72 : null,
      orderType: pending ? pick(r, ["LIMIT", "STOPLOSS", "ALL LIMIT"]) : pick(r, ["MARKET", "MARKET", "LIMIT", "CLOSE POSITION M", "EXIT M2M", "ROLLOVER"]),
      orderTime: `${two(day)} Dec 2026 ${two(h)}:${two(m)}:${two(sec)}`,
      executeTime: pending ? "—" : `${two(day)} Dec 2026 ${two(h)}:${two(Math.min(59, m + 1))}:${two(sec)}`,
      tid: `TID${(880000 + Math.floor(r() * 99999)).toString()}`,
      addedBy: pick(r, ADDED_BY),
      ip: pick(r, IPS),
      mode: r() > 0.3 ? "NORMAL" : "PRO",
      status: pending ? "Pending" : "Executed",
    } satisfies Trade;
  });
})();

/* ---------------- Margin management ---------------- */

export const MARGIN_KEYS = ["MCX", "NSE", "NOPT", "NCDS", "NORMAL", "PRO"] as const;
export const M2M_KEYS = ["MCX", "NSE", "NOPT"] as const;

export interface MarginRow {
  clientCode: string;
  clientName: string;
  broker: string;
  market: Segment;
  margin: Record<(typeof MARGIN_KEYS)[number], number>;
  m2m: Record<(typeof M2M_KEYS)[number], number>;
  ledgerBalance: number;
  tm2m: number;
  netPL: number;
}

export const MARGIN_ROWS: MarginRow[] = CLIENTS.map((c, i) => {
  const r = rng(100 + i);
  const m2m = {
    MCX: Math.round((r() - 0.45) * 60000),
    NSE: Math.round((r() - 0.5) * 90000),
    NOPT: Math.round((r() - 0.55) * 40000),
  };
  const tm2m = m2m.MCX + m2m.NSE + m2m.NOPT;
  const ledgerBalance = Math.round(150000 + r() * 850000);
  return {
    clientCode: c.code,
    clientName: c.name,
    broker: BROKERS[i % BROKERS.length].code,
    market: i % 3 === 0 ? "MCX" : "NSE",
    margin: {
      MCX: Math.round(8000 + r() * 22000),
      NSE: Math.round(5000 + r() * 15000),
      NOPT: Math.round(2000 + r() * 8000),
      NCDS: Math.round(1500 + r() * 3500),
      NORMAL: Math.round(4000 + r() * 6000),
      PRO: Math.round(2000 + r() * 4000),
    },
    m2m,
    ledgerBalance,
    tm2m,
    netPL: Math.round(tm2m - r() * 4000),
  };
});

/* ---------------- Manual trading ---------------- */

export interface ManualTrade {
  id: string;
  time: string;
  clientCode: string;
  clientName: string;
  market: Segment;
  symbol: string;
  tradeType: "Buy" | "Sell" | "BF" | "CF";
  qty: number;
  lot: number;
  orderPrice: number;
  netPrice: number;
  usdRate: number | null;
  ip: string;
  addedBy: string;
  status: "Active" | "Cancelled";
}

export const MANUAL_TRADES: ManualTrade[] = [
  { id: "MT-301", time: "12 Dec 2026 10:42", clientCode: "C-1042", clientName: "Mehul Kanani", market: "NSE", symbol: "RELIANCE", tradeType: "Buy", qty: 1000, lot: 2, orderPrice: 1286.4, netPrice: 1286.8, usdRate: null, ip: "103.21.58.14", addedBy: "Admin", status: "Active" },
  { id: "MT-302", time: "12 Dec 2026 11:05", clientCode: "C-1045", clientName: "Ravi Savani", market: "MCX", symbol: "GOLD", tradeType: "Sell", qty: 100, lot: 1, orderPrice: 77455, netPrice: 77432, usdRate: null, ip: "49.36.112.7", addedBy: "Admin", status: "Active" },
  { id: "MT-303", time: "12 Dec 2026 12:18", clientCode: "C-1047", clientName: "Bhavesh Sutariya", market: "FOREX", symbol: "XAUUSD", tradeType: "BF", qty: 2, lot: 2, orderPrice: 2651.8, netPrice: 2652.6, usdRate: 84.72, ip: "157.32.85.201", addedBy: "M-1001", status: "Active" },
  { id: "MT-304", time: "11 Dec 2026 14:51", clientCode: "C-1043", clientName: "Sagar Vaghasiya", market: "NOPT", symbol: "NIFTY 25000 CE", tradeType: "Buy", qty: 150, lot: 2, orderPrice: 138.5, netPrice: 138.55, usdRate: null, ip: "106.205.17.66", addedBy: "Admin", status: "Cancelled" },
];

/* ---------------- Bulk trading ---------------- */

export type BulkStatus = "Scheduled" | "Running" | "Paused" | "Completed" | "Cancelled";

export interface BulkJob {
  id: string;
  symbol: string;
  segment: Segment;
  side: "Buy" | "Sell";
  clientCode: string;
  clientName: string;
  lotsPerTrade: number;
  noOfTrades: number;
  done: number;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: BulkStatus;
}

export const BULK_JOBS: BulkJob[] = (() => {
  const r = rng(77);
  const statuses: BulkStatus[] = ["Scheduled", "Running", "Completed", "Scheduled", "Paused", "Running", "Completed", "Scheduled", "Cancelled", "Scheduled"];
  return statuses.map((status, i) => {
    const s = pick(r, SCRIPT_UNIVERSE.filter((x) => ["NSE", "MCX", "NOPT"].includes(x.segment)));
    const c = pick(r, CLIENTS);
    const noOfTrades = pick(r, [1, 5, 10, 10, 20]);
    const startH = 9 + Math.floor(r() * 4);
    const startM = pick(r, [0, 15, 30, 45]);
    return {
      id: `BT-${720 + i}`,
      symbol: s.symbol,
      segment: s.segment,
      side: r() > 0.5 ? "Buy" : "Sell",
      clientCode: c.code,
      clientName: c.name,
      lotsPerTrade: 1 + Math.floor(r() * 3),
      noOfTrades,
      done: status === "Completed" ? noOfTrades : status === "Scheduled" ? 0 : Math.floor(r() * noOfTrades),
      date: `2026-12-${two(8 + (i % 5))}`,
      startTime: `${two(startH)}:${two(startM)}`,
      endTime: `${two(startH + 1 + Math.floor(r() * 3))}:${two(startM)}`,
      status,
    } satisfies BulkJob;
  });
})();
