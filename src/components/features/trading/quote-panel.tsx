"use client";

import { ArrowDownRight, ArrowUpRight, Radio } from "lucide-react";
import { Badge, Button, Card, RefreshButton, TradingChart, useSimulatedAction } from "@/components/ui";
import { OI_SEGMENTS, tickSize, type WatchRow } from "@/lib/mock/trading";
import { cn, formatDateTime, formatPercent } from "@/lib/utils";
import { fmtChange, fmtCompact, fmtPrice, fmtQty } from "./format";
import type { Side } from "./order-ticket-modal";

/** Deterministic pseudo-random 0..1 from a few numbers (keeps render pure). */
function noise(...parts: number[]) {
  let h = 2166136261;
  for (const p of parts) h = Math.imul(h ^ Math.floor(p), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Side panel for the selected script: live quote, advanced chart, Buy/Sell,
 * day statistics and a 5-level market depth.
 */
export function QuotePanel({
  row,
  live,
  onTrade,
  className,
}: {
  row: WatchRow;
  live: boolean;
  onTrade: (side: Side) => void;
  className?: string;
}) {
  const change = row.ltp - row.close;
  const pct = (change / row.close) * 100;
  const up = change >= 0;
  const range = row.high - row.low || 1;
  const pos = Math.min(100, Math.max(0, ((row.ltp - row.low) / range) * 100));
  const step = tickSize(row.basePrice);
  const seed = Math.round(row.ltp / step);

  const depth = Array.from({ length: 5 }, (_, i) => ({
    bid: row.bid - i * step,
    ask: row.ask + i * step,
    bidQty: Math.round((1 + noise(seed, i, 1) * 40) * Math.max(1, row.lotSize / 5)),
    askQty: Math.round((1 + noise(seed, i, 2) * 40) * Math.max(1, row.lotSize / 5)),
  }));
  const maxQty = Math.max(...depth.flatMap((d) => [d.bidQty, d.askQty]));
  const totalBid = depth.reduce((s, d) => s + d.bidQty, 0);
  const totalAsk = depth.reduce((s, d) => s + d.askQty, 0);

  // Simulated quote refresh: loading shows on this panel only.
  const refresh = useSimulatedAction(700);

  return (
    <Card className={cn("overflow-hidden", className)} loading={refresh.pending} loadingLabel="Refreshing quote...">
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-semibold text-fg">{row.symbol}</h3>
            <Badge tone="primary">{row.segment}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {row.expiry} · Lot {row.lotSize} · LTT {formatDateTime(row.lastTradeTime)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Badge tone={live ? "success" : "neutral"} dot={live}>
            {live ? "Live" : "Paused"}
          </Badge>
          <RefreshButton label="Refresh quote" spinning={refresh.pending} onClick={() => refresh.run()} className="relative z-[7]" />
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-3xl font-semibold tracking-tight text-fg tabular-nums">{fmtPrice(row.ltp, row.basePrice)}</p>
            <p className={cn("mt-1 flex items-center gap-1 text-sm font-medium tabular-nums", up ? "text-success" : "text-danger")}>
              {up ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
              {fmtChange(change, row.basePrice)} ({formatPercent(pct)})
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="danger" onClick={() => onTrade("SELL")} className="h-auto flex-col gap-0 px-4 py-1.5">
              <span className="text-[11px] font-normal opacity-90">SELL @</span>
              <span className="tabular-nums">{fmtPrice(row.bid, row.basePrice)}</span>
            </Button>
            <Button variant="success" onClick={() => onTrade("BUY")} className="h-auto flex-col gap-0 px-4 py-1.5">
              <span className="text-[11px] font-normal opacity-90">BUY @</span>
              <span className="tabular-nums">{fmtPrice(row.ask, row.basePrice)}</span>
            </Button>
          </div>
        </div>

        {/* Chart is seeded from the fixed session price so ticks don't redraw it. */}
        <TradingChart key={row.symbol} symbol={row.symbol} lastPrice={row.basePrice} livePrice={row.ltp} height={300} />

        <div>
          <div className="mb-1.5 flex justify-between text-xs text-muted tabular-nums">
            <span>L {fmtPrice(row.low, row.basePrice)}</span>
            <span>Day range</span>
            <span>H {fmtPrice(row.high, row.basePrice)}</span>
          </div>
          <div className="relative h-1.5 rounded-full bg-subtle">
            <div className="absolute inset-y-0 left-0 rounded-full bg-primary/40" style={{ width: `${pos}%` }} />
            <span
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-primary shadow-sm transition-[left] duration-500"
              style={{ left: `${pos}%` }}
            />
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-2">
          {[
            ["Open", fmtPrice(row.open, row.basePrice)],
            ["Prev Close", fmtPrice(row.close, row.basePrice)],
            ["Volume", fmtCompact(row.volume)],
            ["High", fmtPrice(row.high, row.basePrice)],
            ["Low", fmtPrice(row.low, row.basePrice)],
            ["OI", OI_SEGMENTS.includes(row.segment) ? fmtCompact(row.oi) : "—"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-subtle px-3 py-2">
              <dt className="text-[11px] uppercase tracking-wide text-muted">{label}</dt>
              <dd className="truncate text-sm font-semibold text-fg tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-sm font-semibold text-fg">
              <Radio className="size-4 text-primary" />
              Market Depth
            </h4>
            <span className="text-xs text-muted">Top 5</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-line text-xs tabular-nums">
            <div className="grid grid-cols-4 bg-subtle/70 px-3 py-2 font-semibold uppercase tracking-wide text-muted">
              <span>Qty</span>
              <span className="text-right">Bid</span>
              <span className="text-right">Ask</span>
              <span className="text-right">Qty</span>
            </div>
            {depth.map((d, i) => (
              <div key={i} className="relative grid grid-cols-4 border-t border-line px-3 py-1.5">
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-danger-soft transition-[width] duration-500"
                  style={{ width: `${(d.bidQty / maxQty) * 50}%` }}
                />
                <span
                  aria-hidden
                  className="absolute inset-y-0 right-0 bg-success-soft transition-[width] duration-500"
                  style={{ width: `${(d.askQty / maxQty) * 50}%` }}
                />
                <span className="relative text-fg">{fmtQty(d.bidQty)}</span>
                <span className="relative text-right font-medium text-danger">{fmtPrice(d.bid, row.basePrice)}</span>
                <span className="relative text-right font-medium text-success">{fmtPrice(d.ask, row.basePrice)}</span>
                <span className="relative text-right text-fg">{fmtQty(d.askQty)}</span>
              </div>
            ))}
            <div className="grid grid-cols-2 border-t border-line bg-subtle/70 px-3 py-2 font-medium">
              <span className="text-danger">Total bid {fmtQty(totalBid)}</span>
              <span className="text-right text-success">Total ask {fmtQty(totalAsk)}</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
