"use client";

import { useMemo, useState } from "react";
import { BarChart3, FileSpreadsheet, FileText, Layers, ListOrdered, Scale, Wallet } from "lucide-react";
import {
  Badge,
  Button,
  DataTable,
  DateRangePicker,
  Field,
  FilterBar,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  Tooltip,
  type Column,
  type DateRange,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { useViewer } from "@/components/providers/viewer-provider";
import { SCRIPTS, SEGMENTS, VALANS } from "@/lib/mock/common";
import { scopeFor, uplineOf } from "@/lib/mock/users";
import {
  buildScriptSummary,
  buildSummary,
  summaryClients,
  type NetPosition,
  type ScriptSummaryRow,
  type SummaryFilters,
  type SummaryRow,
} from "@/lib/mock/summary";
import { cn, formatAmount } from "@/lib/utils";
import { Amount, sum } from "./report-kit";

type Mode = "summary" | "script" | "net";

const DEFAULT_RANGE: DateRange = { from: "2026-12-08", to: "2026-12-12" };
const emptyFilters = (): SummaryFilters => ({
  market: "",
  script: "",
  valan: VALANS[0],
  master: "",
  broker: "",
  client: "",
  from: DEFAULT_RANGE.from,
  to: DEFAULT_RANGE.to,
});

/** Column with an optional value for the totals row. */
type TotalColumn<T> = Column<T> & { total?: (rows: T[]) => React.ReactNode };

function totalsFooter<T>(columns: TotalColumn<T>[], label: string, labelAt = 1) {
  return function Footer(rows: T[]) {
    return (
      <tr>
        {columns.map((c, i) => (
          <td key={c.key} className={cn("whitespace-nowrap px-4 py-3 text-fg tabular-nums", c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left")}>
            {i === labelAt ? `${label} (${rows.length})` : c.total?.(rows)}
          </td>
        ))}
      </tr>
    );
  };
}

/** Money column: right aligned, coloured by sign, with a total. */
function money<T>(key: string, header: string, get: (r: T) => number, opts: { signed?: boolean; noTotal?: boolean } = {}): TotalColumn<T> {
  return {
    key,
    header,
    align: "right",
    sortable: true,
    accessor: get,
    cell: (r) => <Amount value={get(r)} tone={opts.signed ? "signed" : undefined} />,
    total: opts.noTotal ? undefined : (rows) => <Amount value={sum(rows, get)} tone={opts.signed ? "signed" : undefined} className="font-semibold" />,
  };
}

/**
 * Summary Report: per-client bill summary for the logged-in user's own clients
 * (Super Admin sees everyone, a broker its linked clients, others their downline).
 */
export function SummaryReportView() {
  const toast = useToast();
  const { viewer } = useViewer();
  const [draft, setDraft] = useState<SummaryFilters>(emptyFilters);
  const [applied, setApplied] = useState<SummaryFilters>(emptyFilters);
  const [mode, setMode] = useState<Mode>("summary");
  const [positionsOf, setPositionsOf] = useState<SummaryRow | null>(null);
  const initialLoad = useInitialLoad(650);
  const fetching = useSimulatedAction(600);
  const loading = initialLoad || fetching.pending;

  const set = (patch: Partial<SummaryFilters>) => setDraft((d) => ({ ...d, ...patch }));

  /* Filter options: only what this login can see. */
  const scope = useMemo(() => scopeFor(viewer), [viewer]);
  const masterOptions = useMemo(
    () => scope.filter((a) => a.type === "Master").map((a) => ({ value: a.id, label: `${a.loginId} · ${a.name}` })),
    [scope],
  );
  const brokerOptions = useMemo(
    () => scope.filter((a) => a.type === "Broker").map((a) => ({ value: a.id, label: `${a.loginId} · ${a.name}` })),
    [scope],
  );
  const clientOptions = useMemo(
    () =>
      summaryClients(viewer, { master: draft.master, broker: draft.broker, client: "" }).map((a) => ({
        value: a.id,
        label: `${a.loginId} · ${a.name}`,
      })),
    [viewer, draft.master, draft.broker],
  );
  const scriptOptions = useMemo(
    () => SCRIPTS.filter((s) => !draft.market || s.segment === draft.market).map((s) => ({ value: s.symbol, label: s.symbol, description: s.segment })),
    [draft.market],
  );

  const rows = useMemo(() => buildSummary(viewer, applied), [viewer, applied]);
  const srNo = useMemo(() => new Map(rows.map((r, i) => [r.id, i + 1])), [rows]);
  const scriptRows = useMemo(() => buildScriptSummary(rows), [rows]);
  const netRows = useMemo(
    () => rows.flatMap((r) => r.positions.map((p) => ({ ...p, id: `${r.id}-${p.symbol}`, row: r }))),
    [rows],
  );

  const run = (next: Mode) => {
    fetching.run(() => {
      setApplied(draft);
      setMode(next);
      const label = next === "summary" ? "Summary" : next === "script" ? "Script wise summary" : "Net position";
      toast({ title: `${label} ready`, tone: "info" });
    });
  };

  /* ---------------- Summary columns ---------------- */
  const summaryColumns: TotalColumn<SummaryRow>[] = [
    { key: "sr", header: "Sr", accessor: (r) => srNo.get(r.id) ?? 0, sortable: true, cell: (r) => <span className="text-muted tabular-nums">{srNo.get(r.id)}</span> },
    {
      key: "name",
      header: "Name",
      sortable: true,
      accessor: (r) => `${r.account.name} ${r.account.loginId}`,
      cell: (r) => (
        <Tooltip content={uplineOf(r.account).map((u) => u.name).join(" › ") || "Super Admin"}>
          <div className="min-w-0">
            <p className="whitespace-nowrap font-medium text-fg">{r.account.name}</p>
            <p className="text-xs text-muted tabular-nums">({r.account.loginId})</p>
          </div>
        </Tooltip>
      ),
    },
    { key: "pdfAll", header: "All", align: "center", cell: (r) => <PdfButton kind="All" row={r} /> },
    { key: "pdfOutst", header: "Outst.", align: "center", cell: (r) => <PdfButton kind="Outstanding" row={r} /> },
    { key: "pdfNoBrok", header: "Without Brok.", align: "center", cell: (r) => <PdfButton kind="Without brokerage" row={r} /> },
    { key: "valan", header: "Valan", cell: (r) => <span className="whitespace-nowrap text-xs tabular-nums">{r.valan}</span> },
    money("grossMtm", "Gross MTM", (r) => r.grossMtm, { signed: true }),
    money("clientBrok", "Client Brok.", (r) => r.clientBrok),
    money("billAmount", "Bill Amount", (r) => r.billAmount, { signed: true }),
    money("subBrok1", "Sub Brok 1", (r) => r.subBrok1),
    money("subBrok2", "Sub Brok 2", (r) => r.subBrok2),
    money("subBrok3", "Sub Brok 3", (r) => r.subBrok3),
    money("selfBrok", "Self Brok.", (r) => r.selfBrok),
    money("brokerMtm", "Broker MTM", (r) => r.brokerMtm, { signed: true }),
    money("downlineMtm", "Downline MTM", (r) => r.downlineMtm, { signed: true }),
    money("uplineMtm", "Upline MTM", (r) => r.uplineMtm, { signed: true }),
    money("selfMtm", "Self MTM", (r) => r.selfMtm, { signed: true }),
    money("ledgerBal", "Ledger Bal.", (r) => r.ledgerBal, { signed: true }),
    {
      key: "netPosition",
      header: "Net Position",
      align: "right",
      sortable: true,
      accessor: (r) => r.netPositionMtm,
      cell: (r) => (
        <Tooltip content={`Open position MTM · ${r.positions.length} script${r.positions.length === 1 ? "" : "s"} · click for details`}>
          <button
            type="button"
            onClick={() => setPositionsOf(r)}
            aria-label={`Net position of ${r.account.loginId}: ${formatAmount(r.netPositionMtm)}`}
            className="group ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
          >
            <Amount value={r.netPositionMtm} tone="signed" className="font-medium underline decoration-dotted underline-offset-4 group-hover:decoration-solid" />
            <Layers className="size-3.5 text-muted transition-colors group-hover:text-primary" />
          </button>
        </Tooltip>
      ),
      total: (rows) => <Amount value={sum(rows, (r) => r.netPositionMtm)} tone="signed" className="font-semibold" />,
    },
    { ...money("totalBal", "Total Bal.", (r) => r.totalBal, { signed: true }), headerClassName: "whitespace-nowrap" },
    {
      key: "m2mLimit",
      header: "M2M Limit",
      align: "right",
      sortable: true,
      accessor: (r) => r.m2mLimit,
      cell: (r) => <M2MLimit row={r} />,
      total: (rows) => <Amount value={sum(rows, (r) => r.m2mLimit)} className="font-semibold" />,
    },
  ];

  /* ---------------- Script wise columns ---------------- */
  const scriptColumns: TotalColumn<ScriptSummaryRow>[] = [
    { key: "sr", header: "Sr", cell: (_r, i) => <span className="text-muted tabular-nums">{i + 1}</span> },
    { key: "symbol", header: "Script", sortable: true, cell: (r) => <span className="font-medium text-fg">{r.symbol}</span> },
    { key: "segment", header: "Market", sortable: true, cell: (r) => <Badge>{r.segment}</Badge> },
    { key: "clients", header: "Clients", align: "right", sortable: true, total: (rows) => sum(rows, (r) => r.clients) },
    { key: "buyQty", header: "Buy Qty", align: "right", sortable: true, cell: (r) => <span className="tabular-nums text-success">{r.buyQty.toLocaleString("en-IN")}</span> },
    { key: "sellQty", header: "Sell Qty", align: "right", sortable: true, cell: (r) => <span className="tabular-nums text-danger">{r.sellQty.toLocaleString("en-IN")}</span> },
    { key: "netQty", header: "Net Qty", align: "right", sortable: true, accessor: (r) => r.buyQty - r.sellQty, cell: (r) => <NetQty qty={r.buyQty - r.sellQty} /> },
    money("buyAvg", "Buy Avg", (r) => r.buyAvg, { noTotal: true }),
    money("sellAvg", "Sell Avg", (r) => r.sellAvg, { noTotal: true }),
    { key: "ltp", header: "LTP", align: "right", cell: (r) => <span className="tabular-nums">{formatAmount(r.ltp)}</span> },
    money("grossMtm", "Gross MTM", (r) => r.grossMtm, { signed: true }),
    money("brokerage", "Brokerage", (r) => r.brokerage),
    money("netMtm", "Net MTM", (r) => r.netMtm, { signed: true }),
  ];

  /* ---------------- Net position columns ---------------- */
  type NetRow = (typeof netRows)[number];
  const netColumns: TotalColumn<NetRow>[] = [
    { key: "sr", header: "Sr", cell: (_r, i) => <span className="text-muted tabular-nums">{i + 1}</span> },
    {
      key: "client",
      header: "Client",
      sortable: true,
      accessor: (r) => `${r.row.account.name} ${r.row.account.loginId}`,
      cell: (r) => (
        <div>
          <p className="whitespace-nowrap font-medium text-fg">{r.row.account.name}</p>
          <p className="text-xs text-muted tabular-nums">({r.row.account.loginId})</p>
        </div>
      ),
    },
    ...positionColumns<NetRow>(),
  ];

  const tiles = [
    { label: "Gross MTM", value: sum(rows, (r) => r.grossMtm), icon: <BarChart3 />, tone: "primary" as const },
    { label: "Client Brokerage", value: sum(rows, (r) => r.clientBrok), icon: <ListOrdered />, tone: "info" as const },
    { label: "Bill Amount", value: sum(rows, (r) => r.billAmount), icon: <FileText />, tone: "warning" as const },
    { label: "Self MTM", value: sum(rows, (r) => r.selfMtm), icon: <Scale />, tone: "success" as const },
    { label: "Total Balance", value: sum(rows, (r) => r.totalBal), icon: <Wallet />, tone: "danger" as const },
  ];

  const scopeText =
    viewer.role === "Super Admin"
      ? "all clients"
      : viewer.role === "Broker"
        ? `clients linked to ${viewer.name} (${viewer.loginId})`
        : `clients under ${viewer.name} (${viewer.loginId}) · ${viewer.role}`;

  return (
    <>
      <PageHeader
        title="Summary Report"
        description={`Client-wise bill summary for ${scopeText}.`}
        breadcrumbs={[{ label: "Reports" }, { label: "Summary Report" }]}
      />

      <div className="space-y-6">
        <FilterBar
          cols={4}
          searchLabel="Submit"
          searching={fetching.pending && mode === "summary"}
          onSearch={() => run("summary")}
          onReset={() => {
            const fresh = emptyFilters();
            setDraft(fresh);
            fetching.run(() => {
              setApplied(fresh);
              setMode("summary");
            }, 350);
          }}
          extraActions={
            <>
              <Button variant="outline" onClick={() => run("script")} disabled={fetching.pending}>
                <ListOrdered />
                Script Wise Summary
              </Button>
              <Button variant="outline" onClick={() => run("net")} disabled={fetching.pending}>
                <Layers />
                Net Position
              </Button>
            </>
          }
        >
          <Field label="Market">
            <Select
              options={SEGMENTS.map((s) => ({ value: s, label: s }))}
              placeholder="All markets"
              value={draft.market}
              onChange={(v) => set({ market: v, script: SCRIPTS.some((s) => s.symbol === draft.script && (!v || s.segment === v)) ? draft.script : "" })}
              clearable
            />
          </Field>
          <Field label="Script Name">
            <Select options={scriptOptions} placeholder="All scripts" value={draft.script} onChange={(v) => set({ script: v })} clearable />
          </Field>
          <Field label="Valan">
            <Select options={VALANS.map((v) => ({ value: v, label: v }))} value={draft.valan} onChange={(v) => set({ valan: v || VALANS[0] })} />
          </Field>
          <Field label="Master">
            <Select
              options={masterOptions}
              placeholder={masterOptions.length ? "All masters" : "No masters in your downline"}
              value={draft.master}
              onChange={(v) => set({ master: v, client: "" })}
              disabled={masterOptions.length === 0}
              clearable
            />
          </Field>
          <Field label="Broker">
            <Select
              options={brokerOptions}
              placeholder={brokerOptions.length ? "All brokers" : "No brokers in your downline"}
              value={draft.broker}
              onChange={(v) => set({ broker: v, client: "" })}
              disabled={brokerOptions.length === 0}
              clearable
            />
          </Field>
          <Field label="Client">
            <Select options={clientOptions} placeholder="All clients" value={draft.client} onChange={(v) => set({ client: v })} clearable />
          </Field>
          <Field label="Trade From – To Date" className="sm:col-span-2">
            <DateRangePicker value={{ from: draft.from, to: draft.to }} onChange={(r) => set({ from: r.from, to: r.to })} />
          </Field>
        </FilterBar>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {tiles.map((t) => (
            <StatCard
              key={t.label}
              label={t.label}
              icon={t.icon}
              tone={t.tone}
              loading={loading}
              value={<span className={t.value < 0 ? "text-danger" : t.value > 0 ? "text-success" : undefined}>{formatAmount(t.value)}</span>}
            />
          ))}
        </div>

        <Tabs
          variant="pill"
          value={mode}
          onChange={(v) => setMode(v as Mode)}
          items={[
            { value: "summary", label: "Summary", count: rows.length },
            { value: "script", label: "Script Wise Summary", count: scriptRows.length },
            { value: "net", label: "Net Position", count: netRows.length },
          ]}
        />

        <div key={`${mode}-${viewer.role}`} className="animate-rise-in">
          {mode === "summary" && (
            <DataTable
              title="Summary"
              description={<RowLegend />}
              actions={<ExportButtons title="Summary Report" count={rows.length} />}
              columns={summaryColumns}
              data={rows}
              rowKey={(r) => r.id}
              pageSize={25}
              pageSizeOptions={[10, 25, 50, 100]}
              searchPlaceholder="Search name or code..."
              loading={initialLoad ? "skeleton" : fetching.pending}
              rowClassName={(r) => (nearLimit(r) ? "bg-warning-soft/60" : undefined)}
              footer={totalsFooter(summaryColumns, "Total")}
              emptyTitle="No trades"
              emptyDescription="No client traded with these filters."
            />
          )}
          {mode === "script" && (
            <DataTable
              title="Script Wise Summary"
              actions={<ExportButtons title="Script Wise Summary" count={scriptRows.length} />}
              columns={scriptColumns}
              data={scriptRows}
              rowKey={(r) => r.symbol}
              pageSize={25}
              pageSizeOptions={[10, 25, 50]}
              searchPlaceholder="Search script..."
              loading={initialLoad ? "skeleton" : fetching.pending}
              footer={totalsFooter(scriptColumns, "Total")}
            />
          )}
          {mode === "net" && (
            <DataTable
              title="Net Position"
              actions={<ExportButtons title="Net Position" count={netRows.length} />}
              columns={netColumns}
              data={netRows}
              rowKey={(r) => r.id}
              pageSize={25}
              pageSizeOptions={[10, 25, 50, 100]}
              searchPlaceholder="Search client or script..."
              loading={initialLoad ? "skeleton" : fetching.pending}
              footer={totalsFooter(netColumns, "Total")}
            />
          )}
        </div>
      </div>

      <Modal
        open={!!positionsOf}
        onClose={() => setPositionsOf(null)}
        size="xl"
        title="Net Position"
        description={positionsOf ? `${positionsOf.account.name} (${positionsOf.account.loginId}) · Valan ${positionsOf.valan}` : undefined}
      >
        {positionsOf && (
          <div className="space-y-4">
            <DataTable
              bare
              searchable={false}
              pageSize={false}
              columns={positionColumns<NetPosition>()}
              data={positionsOf.positions}
              rowKey={(p) => p.symbol}
              footer={totalsFooter(positionColumns<NetPosition>(), "Total", 0)}
            />
            <FinalAmount row={positionsOf} />
          </div>
        )}
      </Modal>
    </>
  );
}

/* ---------------- Pieces ---------------- */

function positionColumns<T extends NetPosition>(): TotalColumn<T>[] {
  return [
    { key: "symbol", header: "Script", sortable: true, cell: (r) => <span className="font-medium text-fg">{r.symbol}</span> },
    { key: "segment", header: "Market", sortable: true, cell: (r) => <Badge>{r.segment}</Badge> },
    { key: "buyQty", header: "Buy Qty", align: "right", sortable: true, cell: (r) => <span className="tabular-nums text-success">{r.buyQty.toLocaleString("en-IN")}</span> },
    { key: "sellQty", header: "Sell Qty", align: "right", sortable: true, cell: (r) => <span className="tabular-nums text-danger">{r.sellQty.toLocaleString("en-IN")}</span> },
    { key: "netQty", header: "Net Qty", align: "right", sortable: true, accessor: (r) => r.buyQty - r.sellQty, cell: (r) => <NetQty qty={r.buyQty - r.sellQty} /> },
    { key: "buyAvg", header: "Buy Avg", align: "right", cell: (r) => <Amount value={r.buyAvg} /> },
    { key: "sellAvg", header: "Sell Avg", align: "right", cell: (r) => <Amount value={r.sellAvg} /> },
    { key: "ltp", header: "LTP", align: "right", cell: (r) => <span className="tabular-nums">{formatAmount(r.ltp)}</span> },
    money<T>("bookedMtm", "Booked MTM", (r) => r.bookedMtm, { signed: true }),
    money<T>("openMtm", "Open MTM", (r) => r.openMtm, { signed: true }),
    money<T>("mtm", "Total MTM", (r) => r.mtm, { signed: true }),
  ];
}

/** Net position → final amount, step by step. */
function FinalAmount({ row }: { row: SummaryRow }) {
  const booked = sum(row.positions, (p) => p.bookedMtm);
  const lines: { label: string; value: number; signed?: boolean; minus?: boolean }[] = [
    { label: "Net position (open MTM)", value: row.netPositionMtm, signed: true },
    { label: "Booked MTM", value: booked, signed: true },
    { label: "Gross MTM", value: row.grossMtm, signed: true },
    { label: "Client brokerage", value: row.clientBrok, minus: true },
  ];
  return (
    <div className="grid gap-4 rounded-xl border border-line bg-subtle/40 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
        {lines.map((l) => (
          <div key={l.label} className="min-w-0">
            <dt className="text-xs text-muted">{l.label}</dt>
            <dd className="mt-0.5 font-medium">
              {l.minus && <span className="text-danger">− </span>}
              <Amount value={l.value} tone={l.signed ? "signed" : "dr"} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="rounded-lg border border-line bg-surface px-4 py-3 text-right sm:min-w-[200px]">
        <p className="text-xs text-muted">Final amount (Gross MTM − Brokerage)</p>
        <p
          key={row.billAmount}
          className={cn(
            "mt-0.5 animate-fade-in text-xl font-semibold tabular-nums",
            row.billAmount > 0 ? "text-success" : row.billAmount < 0 ? "text-danger" : "text-fg",
          )}
        >
          {formatAmount(row.billAmount)}
        </p>
      </div>
    </div>
  );
}

function NetQty({ qty }: { qty: number }) {
  if (qty === 0) return <Badge>Flat</Badge>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="tabular-nums font-medium text-fg">{Math.abs(qty).toLocaleString("en-IN")}</span>
      <Badge tone={qty > 0 ? "success" : "danger"}>{qty > 0 ? "Buy" : "Sell"}</Badge>
    </span>
  );
}

/** Loss has used 80% or more of the M2M limit. */
const nearLimit = (r: SummaryRow) => r.grossMtm < 0 && -r.grossMtm / r.m2mLimit >= 0.8;

function M2MLimit({ row }: { row: SummaryRow }) {
  const used = row.grossMtm < 0 ? Math.min(1, -row.grossMtm / row.m2mLimit) : 0;
  return (
    <Tooltip content={used ? `${Math.round(used * 100)}% of the M2M loss limit used` : "No loss against the limit"}>
      <div className="ml-auto w-24">
        <p className="text-right tabular-nums text-fg">{formatAmount(row.m2mLimit)}</p>
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-subtle" aria-hidden>
          <div
            className={cn("h-full rounded-full transition-[width] duration-500", used >= 0.8 ? "bg-danger" : used >= 0.5 ? "bg-warning" : "bg-success")}
            style={{ width: `${Math.max(used * 100, used ? 4 : 0)}%` }}
          />
        </div>
      </div>
    </Tooltip>
  );
}

function RowLegend() {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="size-2.5 rounded-sm bg-warning-soft ring-1 ring-warning/40" aria-hidden />
      Highlighted: loss has used 80% or more of the client&apos;s M2M limit. Total Bal. = Bill Amount + Ledger Bal.
    </span>
  );
}

/** Per-row PDF download (static: spinner then toast). */
function PdfButton({ kind, row }: { kind: "All" | "Outstanding" | "Without brokerage"; row: SummaryRow }) {
  const toast = useToast();
  const action = useSimulatedAction(650);
  return (
    <Tooltip content={`Bill PDF · ${kind}`}>
      <Button
        variant="ghost"
        size="icon-sm"
        loading={action.pending}
        onClick={() => action.run(() => toast({ title: "PDF ready", description: `${row.account.loginId} · ${kind} bill · ${row.valan}` }))}
        aria-label={`Download ${kind} bill PDF for ${row.account.loginId}`}
        className="text-danger/80 hover:text-danger"
      >
        {!action.pending && <FileText />}
      </Button>
    </Tooltip>
  );
}

function ExportButtons({ title, count }: { title: string; count: number }) {
  const toast = useToast();
  const csv = useSimulatedAction(600);
  const pdf = useSimulatedAction(800);
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" loading={csv.pending} onClick={() => csv.run(() => toast({ title: "CSV ready", description: `${title} · ${count} rows` }))}>
        {!csv.pending && <FileSpreadsheet />}
        CSV
      </Button>
      <Button variant="outline" size="sm" loading={pdf.pending} onClick={() => pdf.run(() => toast({ title: "PDF ready", description: `${title} · ${count} rows` }))}>
        {!pdf.pending && <FileText />}
        PDF
      </Button>
    </div>
  );
}
