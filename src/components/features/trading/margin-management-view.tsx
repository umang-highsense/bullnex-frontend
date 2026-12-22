"use client";

import { useMemo, useState } from "react";
import { Briefcase, Clock3, Eye, IndianRupee, ListChecks, Monitor, RefreshCw, Scale, Search, Smartphone, Wallet } from "lucide-react";
import {
  Badge,
  Button,
  DataTable,
  Field,
  FilterBar,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  StatusBadge,
  Tooltip,
  TotalsRow,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { SEGMENTS, brokerOptions, clientOptions } from "@/lib/mock/common";
import { M2M_KEYS, MARGIN_KEYS, MARGIN_ROWS, POSITIONS, TRADES, type MarginRow, type Position, type Trade } from "@/lib/mock/trading";
import { cn, formatDateTime, pnlClass } from "@/lib/utils";
import { fmtPnl, fmtPrice, fmtQty } from "./format";

type ViewKind = "limit" | "trades" | "position";

const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0);
const marginTotal = (r: MarginRow) => sum([...MARGIN_KEYS], (k) => r.margin[k]);

const tradeColumns: Column<Trade>[] = [
  {
    key: "device",
    header: "D",
    cell: (t) => (
      <Tooltip content={`Placed from ${t.device}`}>
        <span aria-label={t.device} className="flex size-7 items-center justify-center rounded-md bg-subtle text-muted">
          {t.device === "Web" ? <Monitor className="size-3.5" /> : <Smartphone className="size-3.5" />}
        </span>
      </Tooltip>
    ),
  },
  { key: "clientName", header: "Name", sortable: true },
  {
    key: "symbol",
    header: "Symbol",
    sortable: true,
    cell: (t) => (
      <span className="flex items-center gap-2">
        <span className="font-semibold">{t.symbol}</span>
        <StatusBadge status={t.side} />
      </span>
    ),
  },
  { key: "lot", header: "Lot", align: "right", sortable: true },
  { key: "qty", header: "Qty", align: "right", sortable: true, cell: (t) => fmtQty(t.qty) },
  { key: "orderPrice", header: "Order Price", align: "right", sortable: true, cell: (t) => fmtPrice(t.orderPrice) },
  { key: "orderType", header: "Type", cell: (t) => <Badge tone={t.orderType === "MARKET" ? "neutral" : "info"}>{t.orderType}</Badge> },
  { key: "orderTime", header: "O. Time", cell: (t) => <span className="whitespace-nowrap text-xs">{formatDateTime(t.orderTime)}</span> },
  { key: "addedBy", header: "Added By" },
  { key: "ip", header: "IP", cell: (t) => <span className="font-mono text-xs text-muted">{t.ip}</span> },
];

const positionColumns: Column<Position>[] = [
  { key: "segment", header: "Segment", cell: (p) => <Badge tone="primary">{p.segment}</Badge> },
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
  { key: "buyQty", header: "Buy Qty", align: "right", cell: (p) => fmtQty(p.buyQty) },
  { key: "sellQty", header: "Sell Qty", align: "right", cell: (p) => fmtQty(p.sellQty) },
  {
    key: "net",
    header: "Net Qty",
    align: "right",
    accessor: (p) => p.buyQty - p.sellQty,
    cell: (p) => <span className={cn("font-semibold", pnlClass(p.buyQty - p.sellQty))}>{fmtQty(p.buyQty - p.sellQty)}</span>,
  },
  { key: "avg", header: "Avg Price", align: "right", cell: (p) => fmtPrice(p.buyQty >= p.sellQty ? p.buyAvg : p.sellAvg) },
  { key: "ltp", header: "LTP", align: "right", cell: (p) => fmtPrice(p.ltp) },
  {
    key: "m2m",
    header: "M2M",
    align: "right",
    accessor: (p) => m2mOf(p),
    cell: (p) => <span className={cn("font-semibold", pnlClass(m2mOf(p)))}>{fmtPnl(m2mOf(p))}</span>,
  },
];

function m2mOf(p: Position) {
  const net = p.buyQty - p.sellQty;
  const realized = Math.min(p.buyQty, p.sellQty) * (p.sellAvg - p.buyAvg);
  return realized + net * (p.ltp - (net > 0 ? p.buyAvg : net < 0 ? p.sellAvg : 0));
}

/** Total plus a small per-segment breakdown, used in the Margin and M2M cells. */
function Breakdown({ total, parts, signed }: { total: number; parts: [string, number][]; signed?: boolean }) {
  return (
    <Tooltip
      side="bottom"
      content={
        <div className="space-y-0.5 tabular-nums">
          {parts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6">
              <span>{k}</span>
              <span>{signed ? fmtPnl(v) : fmtQty(v)}</span>
            </div>
          ))}
        </div>
      }
    >
      <div tabIndex={0} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <p className={cn("font-semibold", signed ? pnlClass(total) : "text-fg")}>{signed ? fmtPnl(total) : fmtQty(total)}</p>
        <div className="mt-0.5 flex flex-wrap gap-x-2 text-[11px] text-muted">
          {parts.slice(0, 3).map(([k, v]) => (
            <span key={k}>
              {k} <span className={cn("tabular-nums", signed && pnlClass(v))}>{fmtQty(v)}</span>
            </span>
          ))}
          {parts.length > 3 && <span>+{parts.length - 3}</span>}
        </div>
      </div>
    </Tooltip>
  );
}

export function MarginManagementView() {
  const toast = useToast();
  const [rows, setRows] = useState<MarginRow[]>(MARGIN_ROWS);
  const [draft, setDraft] = useState({ client: "", broker: "", market: "" });
  const [applied, setApplied] = useState(draft);
  const [clientCode, setClientCode] = useState("");
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [view, setView] = useState<{ kind: ViewKind; row: MarginRow } | null>(null);

  // Simulated loading, scoped to the tiles + margins table (first load and Search).
  const initialLoad = useInitialLoad(650);
  const fetching = useSimulatedAction(550);
  const tilesLoading = initialLoad || fetching.pending;

  const visible = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!applied.client || r.clientCode === applied.client) &&
          (!applied.broker || r.broker === applied.broker) &&
          (!applied.market || r.market === applied.market) &&
          (!clientCode || r.clientCode.toLowerCase().includes(clientCode.trim().toLowerCase())),
      ),
    [rows, applied, clientCode],
  );

  function refresh(r: MarginRow) {
    setRefreshing(r.clientCode);
    setTimeout(() => {
      setRows((list) =>
        list.map((x) => {
          if (x.clientCode !== r.clientCode) return x;
          const m2m = {
            MCX: Math.round(x.m2m.MCX + (Math.random() - 0.5) * 3000),
            NSE: Math.round(x.m2m.NSE + (Math.random() - 0.5) * 4000),
            NOPT: Math.round(x.m2m.NOPT + (Math.random() - 0.5) * 2000),
          };
          const tm2m = m2m.MCX + m2m.NSE + m2m.NOPT;
          return { ...x, m2m, tm2m, netPL: tm2m - Math.round(Math.random() * 3000) };
        }),
      );
      setRefreshing(null);
      toast({ title: "Margin refreshed", description: `${r.clientCode} · ${r.clientName} recalculated`, tone: "info" });
    }, 700);
  }

  const viewBtn = (kind: ViewKind, r: MarginRow, count: number) => (
    <Button size="sm" variant="ghost" className="text-primary hover:text-primary" onClick={() => setView({ kind, row: r })}>
      <Eye />
      View
      <span className="rounded-full bg-primary-soft px-1.5 text-[11px] tabular-nums">{count}</span>
    </Button>
  );

  const columns: Column<MarginRow>[] = [
    {
      key: "clientCode",
      header: "User",
      sortable: true,
      cell: (r) => (
        <div>
          <p className="font-medium text-fg">{r.clientName}</p>
          <p className="text-xs text-muted">
            {r.clientCode} · {r.broker}
          </p>
        </div>
      ),
    },
    {
      key: "margin",
      header: "Margin Amount / Lot",
      sortable: true,
      accessor: marginTotal,
      cell: (r) => <Breakdown total={marginTotal(r)} parts={MARGIN_KEYS.map((k) => [k, r.margin[k]])} />,
    },
    {
      key: "m2m",
      header: "M2M",
      sortable: true,
      accessor: (r) => r.tm2m,
      cell: (r) => <Breakdown signed total={r.tm2m} parts={M2M_KEYS.map((k) => [k, r.m2m[k]])} />,
    },
    { key: "limit", header: "Limit", cell: (r) => viewBtn("limit", r, TRADES.filter((t) => t.clientCode === r.clientCode && t.status === "Pending").length) },
    { key: "trades", header: "Trade", cell: (r) => viewBtn("trades", r, TRADES.filter((t) => t.clientCode === r.clientCode && t.status === "Executed").length) },
    { key: "position", header: "Position", cell: (r) => viewBtn("position", r, POSITIONS.filter((p) => p.clientCode === r.clientCode).length) },
    { key: "ledgerBalance", header: "Ledger Balance", align: "right", sortable: true, cell: (r) => fmtPrice(r.ledgerBalance) },
    { key: "tm2m", header: "TM2M", align: "right", sortable: true, cell: (r) => <span className={pnlClass(r.tm2m)}>{fmtPnl(r.tm2m)}</span> },
    { key: "netPL", header: "Net P&L", align: "right", sortable: true, cell: (r) => <span className={cn("font-semibold", pnlClass(r.netPL))}>{fmtPnl(r.netPL)}</span> },
    {
      key: "refresh",
      header: "",
      align: "right",
      cell: (r) => (
        <Tooltip content="Recalculate margin and M2M" side="left">
          <Button size="icon-sm" variant="ghost" aria-label={`Refresh ${r.clientCode}`} onClick={() => refresh(r)} disabled={refreshing === r.clientCode}>
            <RefreshCw className={cn(refreshing === r.clientCode && "animate-spin")} />
          </Button>
        </Tooltip>
      ),
    },
  ];

  const viewTitle: Record<ViewKind, string> = { limit: "Limit Trades", trades: "Trades", position: "Position" };

  return (
    <>
      <PageHeader
        title="Margin Management"
        description="Margin usage, M2M and ledger balance for every client."
        breadcrumbs={[{ label: "Trades" }, { label: "Margin Management" }]}
      />

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Ledger Balance" value={`₹${fmtPrice(sum(visible, (r) => r.ledgerBalance))}`} icon={<Wallet />} hint={`${visible.length} clients`} loading={tilesLoading} />
          <StatCard label="Margin / Lot" value={`₹${fmtQty(sum(visible, marginTotal))}`} icon={<Scale />} tone="info" hint="all segments" loading={tilesLoading} />
          <StatCard label="Total M2M" value={<span className={pnlClass(sum(visible, (r) => r.tm2m))}>{fmtPnl(sum(visible, (r) => r.tm2m))}</span>} icon={<IndianRupee />} tone="warning" hint="live" loading={tilesLoading} />
          <StatCard label="Net P&L" value={<span className={pnlClass(sum(visible, (r) => r.netPL))}>{fmtPnl(sum(visible, (r) => r.netPL))}</span>} icon={<Briefcase />} tone={sum(visible, (r) => r.netPL) >= 0 ? "success" : "danger"} hint="after charges" loading={tilesLoading} />
        </div>

        <FilterBar
          cols={4}
          searching={fetching.pending}
          onSearch={() => {
            const next = draft;
            fetching.run(() => {
              setApplied(next);
              toast({ title: "Filters applied", tone: "info" });
            });
          }}
          onReset={() => {
            const empty = { client: "", broker: "", market: "" };
            setDraft(empty);
            setClientCode("");
            fetching.run(() => setApplied(empty), 350);
          }}
        >
          <Field label="Client">
            <Select options={clientOptions} placeholder="All clients" value={draft.client} onChange={(v) => setDraft((d) => ({ ...d, client: v }))} clearable />
          </Field>
          <Field label="Broker">
            <Select options={brokerOptions} placeholder="All brokers" value={draft.broker} onChange={(v) => setDraft((d) => ({ ...d, broker: v }))} clearable />
          </Field>
          <Field label="Market">
            <Select options={SEGMENTS} placeholder="All markets" value={draft.market} onChange={(v) => setDraft((d) => ({ ...d, market: v }))} clearable />
          </Field>
          <Field label="Client Code" hint="Filters as you type">
            <Input placeholder="Search client code" leftIcon={<Search />} value={clientCode} onChange={(e) => setClientCode(e.target.value)} />
          </Field>
        </FilterBar>

        <DataTable
          title="Client Margins"
          description="Hover a margin or M2M cell for the full segment breakdown."
          columns={columns}
          data={visible}
          rowKey={(r) => r.clientCode}
          searchable={false}
          loading={initialLoad ? "skeleton" : fetching.pending}
          footer={(list) => (
            <TotalsRow
              aligns={["left", "left", "left", "left", "left", "left", "right", "right", "right"]}
              cells={[
                `Total (${list.length})`,
                fmtQty(sum(list, marginTotal)),
                <span key="m" className={pnlClass(sum(list, (r) => r.tm2m))}>{fmtPnl(sum(list, (r) => r.tm2m))}</span>,
                "",
                "",
                "",
                fmtPrice(sum(list, (r) => r.ledgerBalance)),
                <span key="t" className={pnlClass(sum(list, (r) => r.tm2m))}>{fmtPnl(sum(list, (r) => r.tm2m))}</span>,
                <span key="n" className={pnlClass(sum(list, (r) => r.netPL))}>{fmtPnl(sum(list, (r) => r.netPL))}</span>,
              ]}
            />
          )}
        />
      </div>

      <Modal
        open={!!view}
        onClose={() => setView(null)}
        size="xl"
        title={
          view && (
            <span className="flex items-center gap-2">
              {view.kind === "limit" ? <Clock3 className="size-4 text-warning" /> : view.kind === "trades" ? <ListChecks className="size-4 text-primary" /> : <Briefcase className="size-4 text-info" />}
              {viewTitle[view.kind]}
            </span>
          )
        }
        description={view ? `${view.row.clientCode} · ${view.row.clientName}` : undefined}
        footer={
          <Button variant="outline" onClick={() => setView(null)}>
            Close
          </Button>
        }
      >
        {view && <ClientDetail key={`${view.kind}-${view.row.clientCode}`} kind={view.kind} clientCode={view.row.clientCode} />}
      </Modal>
    </>
  );
}

/** Detail table inside the View modal: shows skeleton rows briefly each time it opens. */
function ClientDetail({ kind, clientCode }: { kind: ViewKind; clientCode: string }) {
  const loading = useInitialLoad(450);
  return (
    <div className="-mx-5 -my-5">
      {kind === "position" ? (
        <DataTable
          bare
          columns={positionColumns}
          data={POSITIONS.filter((p) => p.clientCode === clientCode)}
          rowKey={(p) => p.id}
          pageSize={5}
          loading={loading ? "skeleton" : false}
          emptyTitle="No open positions"
          emptyDescription="This client has no positions."
        />
      ) : (
        <DataTable
          bare
          columns={tradeColumns}
          data={TRADES.filter((t) => t.clientCode === clientCode && t.status === (kind === "limit" ? "Pending" : "Executed"))}
          rowKey={(t) => t.id}
          pageSize={5}
          loading={loading ? "skeleton" : false}
          emptyTitle={kind === "limit" ? "No limit orders" : "No trades"}
          emptyDescription="Nothing recorded for this client yet."
        />
      )}
    </div>
  );
}
