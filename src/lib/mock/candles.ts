export interface Candle {
  time: number; // UTC seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export const TIMEFRAMES = [
  { value: "1m", label: "1m", seconds: 60 },
  { value: "5m", label: "5m", seconds: 300 },
  { value: "15m", label: "15m", seconds: 900 },
  { value: "1h", label: "1H", seconds: 3600 },
  { value: "4h", label: "4H", seconds: 14400 },
  { value: "1D", label: "1D", seconds: 86400 },
  { value: "1W", label: "1W", seconds: 604800 },
] as const;
export type Timeframe = (typeof TIMEFRAMES)[number]["value"];

/** Small seeded PRNG so the same symbol always draws the same chart. */
function seeded(seedText: string) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic mock OHLCV series ending "now" at the given price. */
export function generateCandles(symbol: string, lastPrice: number, timeframe: Timeframe = "15m", count = 180): Candle[] {
  const rand = seeded(`${symbol}-${timeframe}`);
  const step = TIMEFRAMES.find((t) => t.value === timeframe)?.seconds ?? 900;
  const vol = { "1m": 0.0012, "5m": 0.002, "15m": 0.003, "1h": 0.005, "4h": 0.009, "1D": 0.014, "1W": 0.03 }[timeframe];
  const end = Math.floor(new Date("2026-12-11T10:00:00Z").getTime() / 1000);

  // Walk backwards from the last price, then reverse.
  const closes: number[] = [lastPrice];
  for (let i = 1; i < count; i++) {
    const drift = (rand() - 0.48) * vol * 2;
    closes.push(closes[i - 1] / (1 + drift));
  }
  closes.reverse();

  return closes.map((close, i) => {
    const open = i === 0 ? close * (1 + (rand() - 0.5) * vol) : closes[i - 1];
    const high = Math.max(open, close) * (1 + rand() * vol * 0.8);
    const low = Math.min(open, close) * (1 - rand() * vol * 0.8);
    const round = (v: number) => Math.round(v * 100) / 100;
    return {
      time: end - (count - 1 - i) * step,
      open: round(open),
      high: round(high),
      low: round(low),
      close: round(close),
      volume: Math.round(50000 + rand() * 450000 * (1 + Math.abs(close - open) / (close * vol))),
    };
  });
}

/** Simple moving average of closes; returns points from index period-1. */
export function sma(candles: Candle[], period: number) {
  const out: { time: number; value: number }[] = [];
  let sum = 0;
  candles.forEach((c, i) => {
    sum += c.close;
    if (i >= period) sum -= candles[i - period].close;
    if (i >= period - 1) out.push({ time: c.time, value: Math.round((sum / period) * 100) / 100 });
  });
  return out;
}
