import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn, formatAmount, formatPercent } from "@/lib/utils";

const indices = [
  { name: "NIFTY 50", value: 24812.35, change: 0.62 },
  { name: "SENSEX", value: 81765.86, change: 0.58 },
  { name: "BANKNIFTY", value: 53640.1, change: -0.41 },
  { name: "FINNIFTY", value: 23918.45, change: 0.21 },
  { name: "MIDCPNIFTY", value: 12842.7, change: 1.04 },
  { name: "GOLD", value: 77420, change: 0.48 },
  { name: "SILVER", value: 91850, change: 1.36 },
  { name: "CRUDEOIL", value: 6012, change: -2.14 },
  { name: "USDINR", value: 84.72, change: -0.06 },
  { name: "XAUUSD", value: 2654.2, change: 0.22 },
];

/** Scrolling strip of index and commodity prices under the header (static data). */
export function TickerBar() {
  const items = [...indices, ...indices]; // duplicated for a seamless loop
  return (
    <div className="relative overflow-hidden border-b border-line bg-surface">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-surface to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-surface to-transparent" />
      <div className="animate-ticker flex w-max items-center">
        {items.map((t, i) => {
          const up = t.change >= 0;
          return (
            <div key={`${t.name}-${i}`} className="flex items-center gap-2 border-r border-line px-5 py-2 text-xs" aria-hidden={i >= indices.length}>
              <span className="font-semibold text-fg">{t.name}</span>
              <span className="tabular-nums text-muted">{formatAmount(t.value)}</span>
              <span className={cn("inline-flex items-center gap-0.5 font-medium tabular-nums", up ? "text-success" : "text-danger")}>
                {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                {formatPercent(t.change)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
