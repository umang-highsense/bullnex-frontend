"use client";

import { useEffect, useMemo, useState } from "react";
import { ListPlus, PanelRightClose, PanelRightOpen, Plus, Trash2, TrendingDown, TrendingUp, X } from "lucide-react";
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  PageHeader,
  Switch,
  TabPanel,
  Tabs,
  Spinner,
  Tooltip,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { SEGMENTS, type Script, type Segment } from "@/lib/mock/common";
import {
  INITIAL_WATCHLIST,
  OI_SEGMENTS,
  roundTo,
  scriptsBySegment,
  spreadOf,
  tickSize,
  toWatchRow,
  type WatchRow,
} from "@/lib/mock/trading";
import { cn, formatDateTime, formatPercent, pnlClass } from "@/lib/utils";
import { AddScriptModal } from "./add-script-modal";
import { fmtChange, fmtCompact, fmtPrice } from "./format";
import { OrderTicketModal, type Quote, type Side } from "./order-ticket-modal";
import { QuotePanel } from "./quote-panel";

type Flash = "up" | "down" | null;
interface LiveRow extends WatchRow {
  flash: Flash;
}

const TICK_MS = 1200;
const FLASH_MS = 550;
const STRIP_SYMBOLS = ["NIFTY", "BANKNIFTY", "GOLD", "CRUDEOIL", "USDINR", "XAUUSD", "US30"];

const toLive = (r: WatchRow): LiveRow => ({ ...r, flash: null });

/** One simulated trade print: small random walk pulled gently back to the session price. */
function tick(r: LiveRow): LiveRow {
  const step = tickSize(r.basePrice);
  const drift = (Math.random() - 0.5) * r.ltp * 0.0014 + (r.basePrice - r.ltp) * 0.03;
  let ltp = roundTo(r.ltp + drift, step);
  if (Math.abs(ltp - r.ltp) < step / 2) ltp = r.ltp + (Math.random() > 0.5 ? step : -step);
  ltp = Math.max(step, ltp);
  const now = new Date();
  return {
    ...r,
    ltp,
    ...spreadOf(ltp),
    high: Math.max(r.high, ltp),
    low: Math.min(r.low, ltp),
    volume: r.volume + r.lotSize * (1 + Math.floor(Math.random() * 8)),
    oi: r.oi ? r.oi + Math.round((Math.random() - 0.45) * r.lotSize * 4) : 0,
    lastTradeTime: now.toLocaleTimeString("en-GB", { hour12: false }),
    flash: ltp > r.ltp ? "up" : "down",
  };
}

const toScript = (r: WatchRow): Script => ({
  symbol: r.symbol,
  segment: r.segment,
  expiry: r.expiry,
  lotSize: r.lotSize,
  ltp: r.ltp,
  change: ((r.ltp - r.close) / r.close) * 100,
});

/** Price cell that flashes green/red for a moment after a tick. */
function FlashValue({ flash, className, children }: { flash: Flash; className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-block rounded-md px-1.5 py-0.5 transition-colors duration-500",
        flash === "up" && "bg-success-soft text-success",
        flash === "down" && "bg-danger-soft text-danger",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function MarketWatchView() {
  const toast = useToast();
  const [rows, setRows] = useState<LiveRow[]>(() => INITIAL_WATCHLIST.map(toLive));
  const [segment, setSegment] = useState<Segment>("NSE");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [live, setLive] = useState(true);
  const [showPanel, setShowPanel] = useState(true);
  const [ticket, setTicket] = useState<{ script: Script; side: Side; quote: Quote } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addSegment, setAddSegment] = useState<Segment>("NSE");
  const [confirm, setConfirm] = useState<{ kind: "addAll" | "removeAll"; segment: Segment } | null>(null);

  // Simulated loading, scoped to the watchlist table: skeleton on first load,
  // dimmed rows + progress bar while scripts are added or removed.
  const initialLoad = useInitialLoad(650);
  const listAction = useSimulatedAction(550);
  /** Which script / bulk action is busy, so only its own button spins. */
  const [busy, setBusy] = useState<{ kind: "add" | "remove" | "addAll" | "removeAll"; key: string } | null>(null);
  const runList = (b: NonNullable<typeof busy>, fn: () => void, ms?: number) => {
    setBusy(b);
    listAction.run(() => {
      fn();
      setBusy(null);
    }, ms);
  };
  const isBusy = (kind: NonNullable<typeof busy>["kind"], key: string) =>
    listAction.pending && busy?.kind === kind && busy.key === key;

  // Live feed simulation: every tick ~40% of scripts print a new price, then the flash fades.
  useEffect(() => {
    if (!live) return;
    let fade: ReturnType<typeof setTimeout> | undefined;
    const id = setInterval(() => {
      setRows((list) => list.map((r) => (Math.random() < 0.4 ? tick(r) : r.flash ? { ...r, flash: null } : r)));
      clearTimeout(fade);
      fade = setTimeout(() => {
        setRows((list) => (list.some((r) => r.flash) ? list.map((r) => (r.flash ? { ...r, flash: null } : r)) : list));
      }, FLASH_MS);
    }, TICK_MS);
    return () => {
      clearInterval(id);
      clearTimeout(fade);
    };
  }, [live]);

  const counts = useMemo(() => {
    const c = Object.fromEntries(SEGMENTS.map((s) => [s, 0])) as Record<Segment, number>;
    rows.forEach((r) => c[r.segment]++);
    return c;
  }, [rows]);

  const segmentRows = useMemo(() => rows.filter((r) => r.segment === segment), [rows, segment]);
  const watched = useMemo(() => new Set(rows.map((r) => r.symbol)), [rows]);
  const selected = segmentRows.find((r) => r.id === selectedId) ?? segmentRows[0] ?? null;
  const advances = segmentRows.filter((r) => r.ltp > r.close).length;
  const declines = segmentRows.filter((r) => r.ltp < r.close).length;
  const strip = STRIP_SYMBOLS.map((s) => rows.find((r) => r.symbol === s)).filter((r): r is LiveRow => !!r);

  const openTicket = (r: WatchRow, side: Side) =>
    setTicket({ script: toScript(r), side, quote: { bid: r.bid, ask: r.ask, high: r.high, low: r.low, ltp: r.ltp } });

  function addScript(s: Script) {
    if (watched.has(s.symbol) || listAction.pending) return;
    runList({ kind: "add", key: s.symbol }, () => {
      setRows((list) => (list.some((x) => x.symbol === s.symbol) ? list : [...list, toLive(toWatchRow(s))]));
      toast({ title: "Script added", description: `${s.symbol} added to ${s.segment} watchlist` });
    }, 450);
  }

  function addAll(seg: Segment) {
    const fresh = scriptsBySegment(seg).filter((s) => !watched.has(s.symbol));
    setSegment(seg);
    runList({ kind: "addAll", key: seg }, () => {
      setRows((list) => {
        const have = new Set(list.map((x) => x.symbol));
        return [...list, ...fresh.filter((s) => !have.has(s.symbol)).map((s) => toLive(toWatchRow(s)))];
      });
      toast({ title: `Added ${fresh.length} scripts`, description: `All ${seg} scripts are now in the watchlist` });
    }, 800);
  }

  function removeRow(r: WatchRow) {
    if (listAction.pending) return;
    runList({ kind: "remove", key: r.id }, () => {
      setRows((list) => list.filter((x) => x.id !== r.id));
      toast({ title: "Script removed", description: `${r.symbol} removed from ${r.segment}`, tone: "info" });
    }, 450);
  }

  function removeAll(seg: Segment) {
    const n = rows.filter((r) => r.segment === seg).length;
    runList({ kind: "removeAll", key: seg }, () => {
      setRows((list) => list.filter((r) => r.segment !== seg));
      toast({ title: "Watchlist cleared", description: `${n} ${seg} scripts removed`, tone: "info" });
    }, 700);
  }

  const openAdd = (seg: Segment = segment) => {
    setAddSegment(seg);
    setAddOpen(true);
  };

  const hasOI = OI_SEGMENTS.includes(segment);
  const columns: Column<LiveRow>[] = [
    {
      key: "symbol",
      header: "Script",
      sortable: true,
      cell: (r) => {
        const chg = r.ltp - r.close;
        return (
          <div className="flex items-center gap-2.5">
            <span className={cn("h-8 w-1 shrink-0 rounded-full", chg > 0 ? "bg-success" : chg < 0 ? "bg-danger" : "bg-line-strong")} />
            <div className="min-w-0">
              <p className="font-semibold text-fg">{r.symbol}</p>
              <p className="text-xs text-muted">
                {r.expiry} · Lot {r.lotSize}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "bid",
      header: "Bid",
      align: "right",
      sortable: true,
      cell: (r) => (
        <Tooltip content="Sell at bid · opens Sell ticket">
          <button
            type="button"
            aria-label={`Sell ${r.symbol} at bid ${fmtPrice(r.bid, r.basePrice)}`}
            onClick={(e) => {
              e.stopPropagation();
              openTicket(r, "SELL");
            }}
            className="rounded-md font-semibold text-danger ring-danger/30 transition hover:ring-2 focus-visible:outline-none focus-visible:ring-2"
          >
            <FlashValue flash={r.flash}>{fmtPrice(r.bid, r.basePrice)}</FlashValue>
          </button>
        </Tooltip>
      ),
    },
    {
      key: "ask",
      header: "Ask",
      align: "right",
      sortable: true,
      cell: (r) => (
        <Tooltip content="Buy at ask · opens Buy ticket">
          <button
            type="button"
            aria-label={`Buy ${r.symbol} at ask ${fmtPrice(r.ask, r.basePrice)}`}
            onClick={(e) => {
              e.stopPropagation();
              openTicket(r, "BUY");
            }}
            className="rounded-md font-semibold text-success ring-success/30 transition hover:ring-2 focus-visible:outline-none focus-visible:ring-2"
          >
            <FlashValue flash={r.flash}>{fmtPrice(r.ask, r.basePrice)}</FlashValue>
          </button>
        </Tooltip>
      ),
    },
    {
      key: "ltp",
      header: "LTP",
      align: "right",
      sortable: true,
      cell: (r) => (
        <FlashValue flash={r.flash} className={cn("font-semibold", !r.flash && pnlClass(r.ltp - r.close))}>
          {fmtPrice(r.ltp, r.basePrice)}
        </FlashValue>
      ),
    },
    {
      key: "change",
      header: "Change",
      align: "right",
      sortable: true,
      accessor: (r) => r.ltp - r.close,
      cell: (r) => <span className={pnlClass(r.ltp - r.close)}>{fmtChange(r.ltp - r.close, r.basePrice)}</span>,
    },
    {
      key: "changePct",
      header: "Chg %",
      align: "right",
      sortable: true,
      accessor: (r) => (r.ltp - r.close) / r.close,
      cell: (r) => {
        const pct = ((r.ltp - r.close) / r.close) * 100;
        return (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold",
              pct > 0 ? "bg-success-soft text-success" : pct < 0 ? "bg-danger-soft text-danger" : "bg-subtle text-muted",
            )}
          >
            {pct >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            {formatPercent(pct)}
          </span>
        );
      },
    },
    { key: "high", header: "High", align: "right", sortable: true, cell: (r) => fmtPrice(r.high, r.basePrice) },
    { key: "low", header: "Low", align: "right", sortable: true, cell: (r) => fmtPrice(r.low, r.basePrice) },
    { key: "open", header: "Open", align: "right", cell: (r) => fmtPrice(r.open, r.basePrice) },
    { key: "close", header: "Close", align: "right", cell: (r) => <span className="text-muted">{fmtPrice(r.close, r.basePrice)}</span> },
    { key: "volume", header: "Volume", align: "right", sortable: true, cell: (r) => fmtCompact(r.volume) },
    ...(hasOI
      ? [{ key: "oi", header: "OI", align: "right" as const, sortable: true, cell: (r: LiveRow) => fmtCompact(r.oi) }]
      : []),
    { key: "lastTradeTime", header: "LTT", cell: (r) => <span className="whitespace-nowrap text-xs text-muted">{formatDateTime(r.lastTradeTime)}</span> },
    {
      key: "remove",
      header: "",
      align: "right",
      cell: (r) => (
        <Tooltip content="Remove from watchlist" side="left">
          <button
            type="button"
            aria-label={`Remove ${r.symbol}`}
            aria-busy={isBusy("remove", r.id) || undefined}
            disabled={listAction.pending}
            onClick={(e) => {
              e.stopPropagation();
              removeRow(r);
            }}
            className="flex size-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-danger-soft hover:text-danger disabled:cursor-progress disabled:hover:bg-transparent"
          >
            {isBusy("remove", r.id) ? <Spinner className="size-4 text-danger" /> : <X className="size-4" />}
          </button>
        </Tooltip>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Market Watch"
        description="Live quotes across every segment. Click Bid to sell, Ask to buy."
        breadcrumbs={[{ label: "Market Watch" }]}
        actions={
          <>
            <label className="flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-fg">
              <span className={cn("size-2 rounded-full", live ? "animate-pulse bg-success" : "bg-faint")} />
              Live feed
              <Switch
                size="sm"
                checked={live}
                onCheckedChange={(v) => {
                  setLive(v);
                  toast({ title: v ? "Live feed resumed" : "Live feed paused", tone: "info" });
                }}
              />
            </label>
            <Button variant="outline" onClick={() => setShowPanel((p) => !p)} className="hidden xl:inline-flex">
              {showPanel ? <PanelRightClose /> : <PanelRightOpen />}
              {showPanel ? "Hide chart" : "Show chart"}
            </Button>
            <Button onClick={() => openAdd()}>
              <Plus />
              Add Script
            </Button>
          </>
        }
      />

      {strip.length > 0 && (
        <div className="mb-6 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {strip.map((r) => {
            const chg = r.ltp - r.close;
            const active = selected?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSegment(r.segment);
                  setSelectedId(r.id);
                }}
                className={cn(
                  "min-w-40 shrink-0 rounded-xl border bg-surface px-4 py-3 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/40",
                  active ? "border-primary" : "border-line",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted">{r.symbol}</span>
                  <span className="text-[10px] text-faint">{r.segment}</span>
                </div>
                <p className="mt-1 text-base font-semibold text-fg tabular-nums">
                  <FlashValue flash={r.flash} className="-ml-1.5">
                    {fmtPrice(r.ltp, r.basePrice)}
                  </FlashValue>
                </p>
                <p className={cn("text-xs font-medium tabular-nums", pnlClass(chg))}>
                  {fmtChange(chg, r.basePrice)} ({formatPercent((chg / r.close) * 100)})
                </p>
              </button>
            );
          })}
        </div>
      )}

      <div className={cn("grid grid-cols-1 gap-6", showPanel && "xl:grid-cols-[minmax(0,1fr)_400px]")}>
        <Card className="min-w-0 overflow-hidden">
          <div className="px-2 pt-1 sm:px-3">
            <Tabs
              value={segment}
              onChange={(v) => setSegment(v as Segment)}
              items={SEGMENTS.map((s) => ({ value: s, label: s, count: counts[s] }))}
            />
          </div>

          <TabPanel value={segment}>
            {segmentRows.length === 0 ? (
              <EmptyState
                icon={<ListPlus />}
                title={`No ${segment} scripts in your watchlist`}
                description="Add scripts one by one or add the whole segment at once."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      variant="outline"
                      loading={isBusy("addAll", segment)}
                      disabled={listAction.pending}
                      onClick={() => setConfirm({ kind: "addAll", segment })}
                    >
                      Add All
                    </Button>
                    <Button onClick={() => openAdd()}>
                      <Plus />
                      Add Script
                    </Button>
                  </div>
                }
              />
            ) : (
              <DataTable
                bare
                columns={columns}
                data={segmentRows}
                rowKey={(r) => r.id}
                pageSize={25}
                pageSizeOptions={[10, 25, 50]}
                loading={initialLoad ? "skeleton" : listAction.pending}
                searchPlaceholder={`Search ${segment} scripts...`}
                onRowClick={(r) => setSelectedId(r.id)}
                rowClassName={(r) => (selected?.id === r.id ? "bg-primary-soft/50" : undefined)}
                title={
                  <span className="flex items-center gap-2">
                    {segment} Watchlist
                    <span className="text-xs font-normal text-muted">{segmentRows.length} scripts</span>
                  </span>
                }
                description={
                  <span className="flex items-center gap-3 tabular-nums">
                    <span className="flex items-center gap-1 text-success">
                      <TrendingUp className="size-3.5" />
                      {advances} up
                    </span>
                    <span className="flex items-center gap-1 text-danger">
                      <TrendingDown className="size-3.5" />
                      {declines} down
                    </span>
                    <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-danger-soft sm:block">
                      <span
                        className="block h-full rounded-full bg-success transition-[width] duration-500"
                        style={{ width: `${(advances / Math.max(1, advances + declines)) * 100}%` }}
                      />
                    </span>
                  </span>
                }
                actions={
                  <>
                    <Button size="sm" variant="outline" onClick={() => openAdd()}>
                      <Plus />
                      Script
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={isBusy("addAll", segment)}
                      disabled={listAction.pending || initialLoad}
                      onClick={() => setConfirm({ kind: "addAll", segment })}
                    >
                      {!isBusy("addAll", segment) && <ListPlus />}
                      Add All
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-soft hover:text-danger"
                      loading={isBusy("removeAll", segment)}
                      disabled={listAction.pending || initialLoad}
                      onClick={() => setConfirm({ kind: "removeAll", segment })}
                    >
                      {!isBusy("removeAll", segment) && <Trash2 />}
                      Remove All
                    </Button>
                  </>
                }
              />
            )}
          </TabPanel>
        </Card>

        {showPanel && selected && (
          <div className="min-w-0 animate-rise-in xl:sticky xl:top-20 xl:self-start">
            <QuotePanel row={selected} live={live} onTrade={(side) => openTicket(selected, side)} />
          </div>
        )}
        {showPanel && !selected && (
          <Card className="hidden xl:block">
            <EmptyState title="No script selected" description="Add a script to see its chart and depth." />
          </Card>
        )}
      </div>

      <AddScriptModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        segment={addSegment}
        onSegmentChange={setAddSegment}
        watched={watched}
        onAdd={addScript}
        addingSymbol={listAction.pending && busy?.kind === "add" ? busy.key : null}
        busy={listAction.pending}
        onAddAll={(seg) => {
          setAddOpen(false);
          setConfirm({ kind: "addAll", segment: seg });
        }}
      />

      {confirm && (
        <ConfirmDialog
          open
          onClose={() => setConfirm(null)}
          tone={confirm.kind === "addAll" ? "primary" : "danger"}
          title={confirm.kind === "addAll" ? `Add all ${confirm.segment} scripts?` : `Remove all ${confirm.segment} scripts?`}
          confirmLabel={confirm.kind === "addAll" ? "Add all" : "Remove all"}
          description={
            confirm.kind === "addAll" ? (
              <>
                {scriptsBySegment(confirm.segment).length} scripts are available in {confirm.segment};{" "}
                <span className="font-medium text-fg">
                  {scriptsBySegment(confirm.segment).filter((s) => !watched.has(s.symbol)).length} new
                </span>{" "}
                will be added. Scripts already in the watchlist are kept.
              </>
            ) : (
              <>
                All <span className="font-medium text-fg">{counts[confirm.segment]}</span> scripts will be removed from the{" "}
                {confirm.segment} watchlist.
              </>
            )
          }
          onConfirm={() => (confirm.kind === "addAll" ? addAll(confirm.segment) : removeAll(confirm.segment))}
        />
      )}

      <OrderTicketModal
        open={!!ticket}
        onClose={() => setTicket(null)}
        script={ticket?.script ?? null}
        side={ticket?.side}
        quote={ticket?.quote}
      />
    </>
  );
}
