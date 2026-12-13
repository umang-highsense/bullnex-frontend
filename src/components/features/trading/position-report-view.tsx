"use client";

import { useMemo, useState } from "react";
import { Activity, IndianRupee, LogOut, RefreshCw, Repeat2, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  DatePicker,
  DateRangePicker,
  DropdownMenu,
  Field,
  FilterBar,
  PageHeader,
  SegmentedControl,
  Select,
  StatCard,
  TabPanel,
  Tabs,
  Tooltip,
  TotalsRow,
  toISODate,
  type Column,
  type DateRange,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { EXPIRY_DATES, SEGMENTS, brokerOptions, clientOptions, masterOptions } from "@/lib/mock/common";
import { POSITIONS, roundTo, tickSize, type Position } from "@/lib/mock/trading";
import { cn, pnlClass } from "@/lib/utils";
import { fmtPnl, fmtPrice, fmtQty } from "./format";

/* ---------- Position maths ---------- */

function calc(p: Position) {
  const net = p.buyQty - p.sellQty;
  const realized = Math.min(p.buyQty, p.sellQty) * (p.sellAvg - p.buyAvg);
  const openAvg = net > 0 ? p.buyAvg : net < 0 ? p.sellAvg : 0;
  const unrealized = net * (p.ltp - openAvg);
  const bea = net !== 0 ? (p.buyQty * p.buyAvg - p.sellQty * p.sellAvg) / net : 0;
  return { net, realized, unrealized, m2m: realized + unrealized, bea };
}

interface ScriptAgg {
  symbol: string;
  segment: string;
  expiry: string;
  clients: number;
  ids: string[];
  buyQty: number;
  buyAvg: number;
  sellQty: number;
  sellAvg: number;
  net: number;
  bea: number;
  ltp: number;
  m2m: number;
}

function aggregate(rows: Position[]): ScriptAgg[] {
  const map = new Map<string, Position[]>();
  rows.forEach((p) => map.set(p.symbol, [...(map.get(p.symbol) ?? []), p]));
  return [...map.values()].map((list) => {
    const buyQty = list.reduce((s, p) => s + p.buyQty, 0);
    const sellQty = list.reduce((s, p) => s + p.sellQty, 0);
    const buyVal = list.reduce((s, p) => s + p.buyQty * p.buyAvg, 0);
    const sellVal = list.reduce((s, p) => s + p.sellQty * p.sellAvg, 0);
    const net = buyQty - sellQty;
    return {
      symbol: list[0].symbol,
      segment: list[0].segment,
      expiry: list[0].expiry,
      clients: new Set(list.map((p) => p.clientCode)).size,
      ids: list.map((p) => p.id),
      buyQty,
      buyAvg: buyQty ? buyVal / buyQty : 0,
      sellQty,
      sellAvg: sellQty ? sellVal / sellQty : 0,
      net,
      bea: net ? (buyVal - sellVal) / net : 0,
      ltp: list[0].ltp,
      m2m: list.reduce((s, p) => s + calc(p).m2m, 0),
    };
  });
}

const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0);

/** Expiry like "26 Dec 2026" -> "2026-12-26" for comparing with the DatePicker. */
const expiryISO = (e: string) => {
  const d = new Date(e);
  return Number.isNaN(d.getTime()) ? "" : toISODate(d);
};

const nextExpiry = (e: string) => {
  const iso = expiryISO(e);
  return EXPIRY_DATES.find((x) => expiryISO(x) > iso) ?? e;
};

interface Filters {
  mode: string;
  market: string;
  script: string;
  side: string;
  client: string;
  broker: string;
  master: string;
  expiry: string;
  range: DateRange;
}
const EMPTY: Filters = { mode: "", market: "", script: "", side: "", client: "", broker: "", master: "", expiry: "", range: { from: "", to: "" } };

type ConfirmKind = "exit" | "rollover" | "exitM2M";

export function PositionReportView() {
  const toast = useToast();
  const [rows, setRows] = useState<Position[]>(POSITIONS);
  const [view, setView] = useState<"client" | "script">("client");
  const [scope, setScope] = useState<"all" | "outstanding">("all");
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [selClient, setSelClient] = useState<(string | number)[]>([]);
  const [selScript, setSelScript] = useState<(string | number)[]>([]);
  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; ids: string[]; label: string } | null>(null);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setDraft((d) => ({ ...d, [k]: v }));

  // Simulated loading, scoped to the stat tiles + positions table (one instance per action).
  const initialLoad = useInitialLoad(650);
  const fetching = useSimulatedAction(550);
  const refresh = useSimulatedAction(750);
  const acting = useSimulatedAction(650);
  const [actingKind, setActingKind] = useState<ConfirmKind | null>(null);
  const busy = fetching.pending || refresh.pending || acting.pending;
  const tableLoading = initialLoad ? ("skeleton" as const) : busy;

  const filtered = useMemo(
    () =>
      rows.filter((p) => {
        const net = p.buyQty - p.sellQty;
        return (
          (!applied.mode || p.mode === applied.mode) &&
          (!applied.market || p.segment === applied.market) &&
          (!applied.script || p.symbol === applied.script) &&
          (!applied.side || (applied.side === "Buy" ? net > 0 : net < 0)) &&
          (!applied.client || p.clientCode === applied.client) &&
          (!applied.broker || p.broker === applied.broker) &&
          (!applied.master || p.master === applied.master) &&
          (!applied.expiry || expiryISO(p.expiry) === applied.expiry)
        );
      }),
    [rows, applied],
  );
  const outstanding = filtered.filter((p) => p.buyQty !== p.sellQty);
  const visible = scope === "all" ? filtered : outstanding;
  const scriptRows = useMemo(() => aggregate(visible), [visible]);

  const totals = useMemo(() => {
    const c = visible.map(calc);
    return {
      m2m: sum(c, (x) => x.m2m),
      realized: sum(c, (x) => x.realized),
      unrealized: sum(c, (x) => x.unrealized),
      open: c.filter((x) => x.net !== 0).length,
    };
  }, [visible]);

  const bySegment = SEGMENTS.map((s) => ({ s, m2m: sum(visible.filter((p) => p.segment === s), (p) => calc(p).m2m), n: visible.filter((p) => p.segment === s).length })).filter((x) => x.n > 0);

  const scriptOptions = [...new Set(rows.map((p) => p.symbol))];
  const targetIds =
    view === "client"
      ? selClient.map(String)
      : scriptRows.filter((s) => selScript.includes(s.symbol)).flatMap((s) => s.ids);

  function runConfirm(kind: ConfirmKind, ids: string[]) {
    const affected = rows.filter((p) => ids.includes(p.id));
    const booked = sum(affected, (p) => calc(p).m2m);
    setActingKind(kind);
    acting.run(() => {
      if (kind === "rollover") {
        setRows((list) => list.map((p) => (ids.includes(p.id) ? { ...p, expiry: nextExpiry(p.expiry) } : p)));
        toast({ title: "Positions rolled over", description: `${affected.length} position(s) moved to the next expiry` });
      } else {
        setRows((list) => list.filter((p) => !ids.includes(p.id)));
        toast({
          title: kind === "exitM2M" ? "Loss-making positions exited" : "Positions exited",
          description: `${affected.length} position(s) squared off · M2M booked ${fmtPnl(booked)}`,
          tone: booked < 0 ? "error" : "success",
        });
      }
      setSelClient((s) => s.filter((k) => !ids.includes(String(k))));
      setSelScript([]);
      setActingKind(null);
    });
  }

  function refreshLtp() {
    refresh.run(() => {
      setRows((list) =>
        list.map((p) => {
          const step = tickSize(p.ltp);
          return { ...p, ltp: roundTo(p.ltp * (1 + (Math.random() - 0.5) * 0.006), step) };
        }),
      );
      toast({ title: "Prices refreshed", description: "LTP and M2M updated from the latest quotes", tone: "info" });
    });
  }

  const actionsFor = (ids: string[], label: string) => [
    { label: "Exit position", icon: <LogOut />, tone: "danger" as const, onClick: () => setConfirm({ kind: "exit", ids, label }) },
    { label: "Roll over", icon: <Repeat2 />, onClick: () => setConfirm({ kind: "rollover", ids, label }) },
  ];

  const netCell = (net: number) => (
    <Badge tone={net > 0 ? "success" : net < 0 ? "danger" : "neutral"} className="tabular-nums">
      {net > 0 ? "+" : ""}
      {fmtQty(net)}
    </Badge>
  );

  const clientColumns: Column<Position>[] = [
    { key: "segment", header: "Segment", sortable: true, cell: (p) => <Badge tone="primary">{p.segment}</Badge> },
    {
      key: "clientCode",
      header: "Client",
      sortable: true,
      cell: (p) => (
        <div>
          <p className="font-medium text-fg">{p.clientName}</p>
          <p className="text-xs text-muted">{p.clientCode}</p>
        </div>
      ),
    },
    {
      key: "symbol",
      header: "Symbol",
      sortable: true,
      cell: (p) => (
        <div>
          <p className="font-semibold text-fg">{p.symbol}</p>
          <p className="text-xs text-muted">{p.expiry}</p>
        </div>
      ),
    },
    { key: "buyQty", header: "Buy Qty", align: "right", sortable: true, cell: (p) => fmtQty(p.buyQty) },
    { key: "buyAvg", header: "Buy Avg", align: "right", cell: (p) => fmtPrice(p.buyAvg) },
    { key: "sellQty", header: "Sell Qty", align: "right", sortable: true, cell: (p) => fmtQty(p.sellQty) },
    { key: "sellAvg", header: "Sell Avg", align: "right", cell: (p) => fmtPrice(p.sellAvg) },
    { key: "net", header: "Net Qty", align: "right", sortable: true, accessor: (p) => calc(p).net, cell: (p) => netCell(calc(p).net) },
    { key: "bea", header: "B.E.A", align: "right", accessor: (p) => calc(p).bea, cell: (p) => (calc(p).net ? fmtPrice(calc(p).bea, p.ltp) : "—") },
    { key: "ltp", header: "LTP", align: "right", sortable: true, cell: (p) => <span className="font-medium">{fmtPrice(p.ltp)}</span> },
    {
      key: "m2m",
      header: "M2M",
      align: "right",
      sortable: true,
      accessor: (p) => calc(p).m2m,
      cell: (p) => <span className={cn("font-semibold", pnlClass(calc(p).m2m))}>{fmtPnl(calc(p).m2m)}</span>,
    },
    { key: "actions", header: "", align: "right", cell: (p) => <DropdownMenu items={actionsFor([p.id], `${p.symbol} · ${p.clientCode}`)} /> },
  ];

  const scriptColumns: Column<ScriptAgg>[] = [
    { key: "segment", header: "Segment", sortable: true, cell: (s) => <Badge tone="primary">{s.segment}</Badge> },
    {
      key: "symbol",
      header: "Symbol",
      sortable: true,
      cell: (s) => (
        <div>
          <p className="font-semibold text-fg">{s.symbol}</p>
          <p className="text-xs text-muted">{s.expiry}</p>
        </div>
      ),
    },
    { key: "clients", header: "Clients", align: "right", sortable: true },
    { key: "buyQty", header: "T. Buy Qty", align: "right", sortable: true, cell: (s) => fmtQty(s.buyQty) },
    { key: "buyAvg", header: "Buy A.P.", align: "right", cell: (s) => fmtPrice(s.buyAvg, s.ltp) },
    { key: "sellQty", header: "T. Sell Qty", align: "right", sortable: true, cell: (s) => fmtQty(s.sellQty) },
    { key: "sellAvg", header: "Sell A.P.", align: "right", cell: (s) => fmtPrice(s.sellAvg, s.ltp) },
    { key: "net", header: "Net Qty", align: "right", sortable: true, cell: (s) => netCell(s.net) },
    { key: "bea", header: "B.E.A", align: "right", cell: (s) => (s.net ? fmtPrice(s.bea, s.ltp) : "—") },
    { key: "ltp", header: "LTP", align: "right", cell: (s) => <span className="font-medium">{fmtPrice(s.ltp)}</span> },
    { key: "m2m", header: "M2M", align: "right", sortable: true, cell: (s) => <span className={cn("font-semibold", pnlClass(s.m2m))}>{fmtPnl(s.m2m)}</span> },
    { key: "actions", header: "", align: "right", cell: (s) => <DropdownMenu items={actionsFor(s.ids, `${s.symbol} (all clients)`)} /> },
  ];

  const confirmText: Record<ConfirmKind, { title: string; label: string; tone: "danger" | "primary" }> = {
    exit: { title: "Exit position?", label: "Exit position", tone: "danger" },
    rollover: { title: "Roll over position?", label: "Roll over", tone: "primary" },
    exitM2M: { title: "Exit all loss-making positions?", label: "Exit M2M", tone: "danger" },
  };

  return (
    <>
      <PageHeader
        title="Position Report"
        description="Open and closed positions with live M2M, client wise or script wise."
        breadcrumbs={[{ label: "Position Report" }]}
        actions={
          <>
            <Tooltip content="Re-price every position with the latest LTP">
              <Button variant="outline" onClick={refreshLtp} loading={refresh.pending}>
                {!refresh.pending && <RefreshCw />}
                Refresh LTP
              </Button>
            </Tooltip>
            <Button
              variant="danger"
              loading={acting.pending && actingKind === "exitM2M"}
              disabled={acting.pending}
              onClick={() => {
                const ids = visible.filter((p) => calc(p).m2m < 0).map((p) => p.id);
                if (ids.length === 0) toast({ title: "No loss-making positions", description: "Nothing to exit", tone: "info" });
                else setConfirm({ kind: "exitM2M", ids, label: `${ids.length} position(s) in loss` });
              }}
            >
              {!(acting.pending && actingKind === "exitM2M") && <LogOut />}
              Exit M2M
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total M2M" value={<span className={pnlClass(totals.m2m)}>{fmtPnl(totals.m2m)}</span>} icon={<IndianRupee />} tone={totals.m2m >= 0 ? "success" : "danger"} hint={`${visible.length} positions`} loading={initialLoad || busy} />
          <StatCard label="Realized M2M" value={<span className={pnlClass(totals.realized)}>{fmtPnl(totals.realized)}</span>} icon={<Wallet />} tone="info" hint="booked on closed qty" loading={initialLoad || busy} />
          <StatCard label="Unrealized M2M" value={<span className={pnlClass(totals.unrealized)}>{fmtPnl(totals.unrealized)}</span>} icon={totals.unrealized >= 0 ? <TrendingUp /> : <TrendingDown />} tone="warning" hint="on open qty at LTP" loading={initialLoad || busy} />
          <StatCard label="Open Positions" value={fmtQty(totals.open)} icon={<Activity />} hint={`of ${visible.length} rows`} loading={initialLoad || busy} />
        </div>

        <FilterBar
          cols={5}
          searching={fetching.pending}
          onSearch={() => {
            const next = draft;
            fetching.run(() => {
              setApplied(next);
              setSelClient([]);
              setSelScript([]);
              toast({ title: "Filters applied", tone: "info" });
            });
          }}
          onReset={() => {
            setDraft(EMPTY);
            fetching.run(() => setApplied(EMPTY), 350);
          }}
        >
          <Field label="Mode">
            <Select options={["NORMAL", "PRO"]} placeholder="All modes" value={draft.mode} onChange={(v) => set("mode", v)} clearable />
          </Field>
          <Field label="Market">
            <Select options={SEGMENTS} placeholder="All markets" value={draft.market} onChange={(v) => set("market", v)} clearable />
          </Field>
          <Field label="Script Name">
            <Select options={scriptOptions} placeholder="All scripts" value={draft.script} onChange={(v) => set("script", v)} clearable />
          </Field>
          <Field label="Buy / Sell">
            <Select
              options={[
                { value: "Buy", label: "Buy (net long)" },
                { value: "Sell", label: "Sell (net short)" },
              ]}
              placeholder="Both"
              value={draft.side}
              onChange={(v) => set("side", v)}
              clearable
            />
          </Field>
          <Field label="Client">
            <Select options={clientOptions} placeholder="All clients" value={draft.client} onChange={(v) => set("client", v)} clearable />
          </Field>
          <Field label="Broker">
            <Select options={brokerOptions} placeholder="All brokers" value={draft.broker} onChange={(v) => set("broker", v)} clearable />
          </Field>
          <Field label="Master">
            <Select options={masterOptions} placeholder="All masters" value={draft.master} onChange={(v) => set("master", v)} clearable />
          </Field>
          <Field label="Expiry Date">
            <DatePicker value={draft.expiry} onChange={(v) => set("expiry", v)} clearable placeholder="Any expiry" />
          </Field>
          <Field label="Trade Period" className="sm:col-span-2">
            <DateRangePicker value={draft.range} onChange={(v) => set("range", v)} />
          </Field>
        </FilterBar>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
              options={[
                { value: "client", label: "Client Wise" },
                { value: "script", label: "Script Wise" },
              ]}
              value={view}
              onChange={(v) => setView(v as "client" | "script")}
            />
            <Tabs
              variant="pill"
              value={scope}
              onChange={(v) => setScope(v as "all" | "outstanding")}
              items={[
                { value: "all", label: "All", count: filtered.length },
                { value: "outstanding", label: "Outstanding", count: outstanding.length },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {bySegment.map((x) => (
              <span key={x.s} className="rounded-md bg-subtle px-2 py-1 text-xs text-muted">
                {x.s} <span className={cn("font-semibold tabular-nums", pnlClass(x.m2m))}>{fmtPnl(x.m2m)}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="reveal" data-open={targetIds.length > 0}>
          <div>
            <Card className="flex flex-col gap-3 border-primary/40 bg-primary-soft/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-fg">
                <span className="font-semibold">{targetIds.length}</span> position(s) selected
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => (view === "client" ? setSelClient([]) : setSelScript([]))}>
                  Clear
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={acting.pending && actingKind === "rollover"}
                  disabled={acting.pending}
                  onClick={() => setConfirm({ kind: "rollover", ids: targetIds, label: `${targetIds.length} selected position(s)` })}
                >
                  {!(acting.pending && actingKind === "rollover") && <Repeat2 />}
                  Roll Over
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  loading={acting.pending && actingKind === "exit"}
                  disabled={acting.pending}
                  onClick={() => setConfirm({ kind: "exit", ids: targetIds, label: `${targetIds.length} selected position(s)` })}
                >
                  {!(acting.pending && actingKind === "exit") && <LogOut />}
                  Exit Position
                </Button>
              </div>
            </Card>
          </div>
        </div>

        <TabPanel value={`${view}-${scope}`}>
          {view === "client" ? (
            <DataTable
              title="Client Wise Positions"
              description="One row per client and script."
              columns={clientColumns}
              data={visible}
              rowKey={(p) => p.id}
              selectable
              selected={selClient}
              onSelectedChange={setSelClient}
              loading={tableLoading}
              searchPlaceholder="Search client, script..."
              footer={(list) => (
                <TotalsRow
                  leadingEmpty={1}
                  aligns={["left", "left", "left", "right", "right", "right", "right", "right", "right", "right", "right"]}
                  cells={[
                    "Total",
                    `${new Set(list.map((p) => p.clientCode)).size} clients`,
                    `${list.length} rows`,
                    fmtQty(sum(list, (p) => p.buyQty)),
                    "",
                    fmtQty(sum(list, (p) => p.sellQty)),
                    "",
                    fmtQty(sum(list, (p) => calc(p).net)),
                    "",
                    "",
                    <span key="m" className={pnlClass(sum(list, (p) => calc(p).m2m))}>{fmtPnl(sum(list, (p) => calc(p).m2m))}</span>,
                  ]}
                />
              )}
            />
          ) : (
            <DataTable
              title="Script Wise Positions"
              description="Positions grouped by script across all clients."
              columns={scriptColumns}
              data={scriptRows}
              rowKey={(s) => s.symbol}
              selectable
              selected={selScript}
              onSelectedChange={setSelScript}
              loading={tableLoading}
              searchPlaceholder="Search script..."
              footer={(list) => (
                <TotalsRow
                  leadingEmpty={1}
                  aligns={["left", "left", "right", "right", "right", "right", "right", "right", "right", "right", "right"]}
                  cells={[
                    "Total",
                    `${list.length} scripts`,
                    "",
                    fmtQty(sum(list, (s) => s.buyQty)),
                    "",
                    fmtQty(sum(list, (s) => s.sellQty)),
                    "",
                    fmtQty(sum(list, (s) => s.net)),
                    "",
                    "",
                    <span key="m" className={pnlClass(sum(list, (s) => s.m2m))}>{fmtPnl(sum(list, (s) => s.m2m))}</span>,
                  ]}
                />
              )}
            />
          )}
        </TabPanel>
      </div>

      {confirm && (
        <ConfirmDialog
          open
          onClose={() => setConfirm(null)}
          title={confirmText[confirm.kind].title}
          tone={confirmText[confirm.kind].tone}
          confirmLabel={confirmText[confirm.kind].label}
          description={
            confirm.kind === "rollover" ? (
              <>
                <span className="font-medium text-fg">{confirm.label}</span> will be carried forward to the next expiry at the current LTP.
              </>
            ) : (
              <>
                <span className="font-medium text-fg">{confirm.label}</span> will be squared off at market. M2M of{" "}
                <span className={cn("font-medium", pnlClass(sum(rows.filter((p) => confirm.ids.includes(p.id)), (p) => calc(p).m2m)))}>
                  {fmtPnl(sum(rows.filter((p) => confirm.ids.includes(p.id)), (p) => calc(p).m2m))}
                </span>{" "}
                will be booked.
              </>
            )
          }
          onConfirm={() => runConfirm(confirm.kind, confirm.ids)}
        />
      )}
    </>
  );
}
