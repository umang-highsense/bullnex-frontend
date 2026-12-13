/**
 * Summary report sample data (static UI). Numbers are generated per client from
 * the applied filters, so changing a filter changes the figures.
 *
 *   Bill amount  = Gross MTM − Client brokerage
 *   Total bal    = Bill amount + Ledger balance
 *   Downline + Upline + Self MTM (+ Broker MTM) = −Bill amount (the house side)
 */
import { SCRIPTS, type Segment } from "./common";
import { scopeFor, uplineOf, type Account, type Viewer } from "./users";

export interface SummaryFilters {
  market: string;
  script: string;
  valan: string;
  master: string;
  broker: string;
  client: string;
  from: string;
  to: string;
}

export interface NetPosition {
  symbol: string;
  segment: Segment;
  buyQty: number;
  sellQty: number;
  buyAvg: number;
  sellAvg: number;
  ltp: number;
  /** Booked P&L on the closed (matched) quantity. */
  bookedMtm: number;
  /** MTM of the open net quantity at LTP. */
  openMtm: number;
  /** bookedMtm + openMtm */
  mtm: number;
}

export interface SummaryRow {
  id: string;
  account: Account;
  valan: string;
  grossMtm: number;
  clientBrok: number;
  billAmount: number;
  subBrok1: number;
  subBrok2: number;
  subBrok3: number;
  selfBrok: number;
  brokerMtm: number;
  downlineMtm: number;
  uplineMtm: number;
  selfMtm: number;
  ledgerBal: number;
  totalBal: number;
  m2mLimit: number;
  /** Net position amount: open MTM of all scripts at LTP. */
  netPositionMtm: number;
  positions: NetPosition[];
}

export interface ScriptSummaryRow {
  symbol: string;
  segment: Segment;
  clients: number;
  buyQty: number;
  sellQty: number;
  buyAvg: number;
  sellAvg: number;
  ltp: number;
  grossMtm: number;
  brokerage: number;
  netMtm: number;
}

/** Deterministic 0..1 from a string. */
function rand(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Valan in short form for the table, e.g. "08DEC-12DEC". */
export function shortValan(valan: string) {
  const m = valan.match(/(\d{2}) (\w{3}) \d{4} – (\d{2}) (\w{3})/);
  return m ? `${m[1]}${m[2].toUpperCase()}-${m[3]}${m[4].toUpperCase()}` : valan;
}

function positionsFor(acc: Account, f: SummaryFilters): NetPosition[] {
  const key = `${acc.id}|${f.valan}|${f.from}|${f.to}`;
  const pool = SCRIPTS.filter((s) => (!f.market || s.segment === f.market) && (!f.script || s.symbol === f.script));
  const out: NetPosition[] = [];
  for (const s of pool) {
    if (rand(`${key}|${s.symbol}`) > (pool.length <= 2 ? 0.75 : 0.2)) continue;
    const k = `${key}|${s.symbol}`;
    const lots = 1 + Math.floor(rand(`${k}|l`) * 3);
    const qty = s.lotSize * lots;
    const buyQty = qty * (1 + Math.floor(rand(`${k}|b`) * 2));
    const sellQty = rand(`${k}|s`) > 0.35 ? qty * (1 + Math.floor(rand(`${k}|t`) * 2)) : 0;
    const move = (rand(`${k}|m`) - 0.48) * 0.006;
    const buyAvg = r2(s.ltp * (1 - move));
    const sellAvg = sellQty ? r2(s.ltp * (1 + (rand(`${k}|n`) - 0.5) * 0.004)) : 0;
    const closed = Math.min(buyQty, sellQty);
    const net = buyQty - sellQty;
    const bookedMtm = r2(closed * (sellAvg - buyAvg));
    const openMtm = r2(net > 0 ? net * (s.ltp - buyAvg) : net < 0 ? -net * (sellAvg - s.ltp) : 0);
    out.push({ symbol: s.symbol, segment: s.segment, buyQty, sellQty, buyAvg, sellAvg, ltp: s.ltp, bookedMtm, openMtm, mtm: r2(bookedMtm + openMtm) });
    if (out.length >= 3) break;
  }
  return out;
}

/** Clients the viewer can see, narrowed by Master / Broker / Client filters. */
export function summaryClients(viewer: Viewer, f: Pick<SummaryFilters, "master" | "broker" | "client">) {
  return scopeFor(viewer).filter(
    (a) =>
      a.type === "Client" &&
      (!f.master || uplineOf(a).some((u) => u.id === f.master)) &&
      (!f.broker || a.brokerId === f.broker) &&
      (!f.client || a.id === f.client),
  );
}

export function buildSummary(viewer: Viewer, f: SummaryFilters): SummaryRow[] {
  const valan = shortValan(f.valan);
  const isTop = viewer.role === "Super Admin";
  return summaryClients(viewer, f).flatMap((acc) => {
    const positions = positionsFor(acc, f);
    if (positions.length === 0) return [];
    const k = `${acc.id}|${viewer.id}`;
    const grossMtm = r2(positions.reduce((s, p) => s + p.mtm, 0));
    const clientBrok = r2(Math.abs(grossMtm) * 0.009 + 15 + rand(`${k}|cb`) * 60);
    const billAmount = r2(grossMtm - clientBrok);
    const subBrok1 = acc.brokerId ? r2(clientBrok * 0.25) : 0;
    const subBrok2 = rand(`${k}|s2`) > 0.7 ? r2(clientBrok * 0.1) : 0;
    const subBrok3 = rand(`${k}|s3`) > 0.9 ? r2(clientBrok * 0.05) : 0;
    const selfBrok = r2((clientBrok - subBrok1 - subBrok2 - subBrok3) * 0.3);
    const brokerMtm = acc.brokerId && rand(`${k}|bm`) > 0.6 ? r2(-billAmount * 0.05) : 0;
    const house = -billAmount - brokerMtm;
    const up = isTop ? 0 : 0.05 + rand(`${k}|u`) * 0.1;
    const self = 0.15 + rand(`${k}|sf`) * 0.15;
    const uplineMtm = r2(house * up);
    const selfMtm = r2(house * self);
    const downlineMtm = r2(house - uplineMtm - selfMtm);
    const ledgerBal = r2((rand(`${acc.id}|lg`) - 0.45) * 20000);
    return [
      {
        id: acc.id,
        account: acc,
        valan,
        grossMtm,
        clientBrok,
        billAmount,
        subBrok1,
        subBrok2,
        subBrok3,
        selfBrok,
        brokerMtm,
        downlineMtm,
        uplineMtm,
        selfMtm,
        ledgerBal,
        totalBal: r2(billAmount + ledgerBal),
        m2mLimit: [25000, 50000, 100000, 200000][Math.floor(rand(`${acc.id}|lim`) * 4)],
        netPositionMtm: r2(positions.reduce((s, p) => s + p.openMtm, 0)),
        positions,
      },
    ];
  });
}

export function buildScriptSummary(rows: SummaryRow[]): ScriptSummaryRow[] {
  const map = new Map<string, ScriptSummaryRow & { buyVal: number; sellVal: number }>();
  for (const r of rows) {
    const brokPerPos = r.clientBrok / r.positions.length;
    for (const p of r.positions) {
      const cur =
        map.get(p.symbol) ??
        { symbol: p.symbol, segment: p.segment, clients: 0, buyQty: 0, sellQty: 0, buyAvg: 0, sellAvg: 0, ltp: p.ltp, grossMtm: 0, brokerage: 0, netMtm: 0, buyVal: 0, sellVal: 0 };
      cur.clients += 1;
      cur.buyQty += p.buyQty;
      cur.sellQty += p.sellQty;
      cur.buyVal += p.buyQty * p.buyAvg;
      cur.sellVal += p.sellQty * p.sellAvg;
      cur.grossMtm += p.mtm;
      cur.brokerage += brokPerPos;
      map.set(p.symbol, cur);
    }
  }
  return [...map.values()].map(({ buyVal, sellVal, ...s }) => ({
    ...s,
    buyAvg: s.buyQty ? r2(buyVal / s.buyQty) : 0,
    sellAvg: s.sellQty ? r2(sellVal / s.sellQty) : 0,
    grossMtm: r2(s.grossMtm),
    brokerage: r2(s.brokerage),
    netMtm: r2(s.grossMtm - s.brokerage),
  }));
}
