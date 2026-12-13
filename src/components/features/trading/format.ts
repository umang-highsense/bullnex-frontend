import { priceDecimals } from "@/lib/mock/trading";

const cache = new Map<number, Intl.NumberFormat>();
function nf(decimals: number) {
  let f = cache.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    cache.set(decimals, f);
  }
  return f;
}

/** Price with sensible precision (4 decimals for FX-sized quotes, 2 otherwise). */
export function fmtPrice(value: number, reference = value) {
  return nf(priceDecimals(reference)).format(value);
}

/** Signed price change, e.g. "+12.40". */
export function fmtChange(value: number, reference: number) {
  return `${value > 0 ? "+" : ""}${fmtPrice(value, reference)}`;
}

/** Whole numbers with Indian grouping: 1250000 -> "12,50,000". */
export function fmtQty(value: number) {
  return nf(0).format(value);
}

/** Compact volume: 1250000 -> "12.5L", 32000000 -> "3.2Cr". */
export function fmtCompact(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1e7) return `${(value / 1e7).toFixed(2)}Cr`;
  if (abs >= 1e5) return `${(value / 1e5).toFixed(2)}L`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return String(value);
}

/** Signed rupee amount for P&L/M2M cells: "+₹12,400.00" / "-₹3,050.00". */
export function fmtPnl(value: number) {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}₹${nf(2).format(Math.abs(value))}`;
}
