"use client";

import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Eraser,
  FileSpreadsheet,
  FileText,
  Layers,
  Play,
  Printer,
  ReceiptText,
  Repeat,
  Sigma,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Checkbox,
  DataTable,
  DateRangePicker,
  EmptyState,
  Field,
  FormGrid,
  LoadingState,
  MultiSelect,
  PageHeader,
  RadioGroup,
  Select,
  StatCard,
  Tabs,
  Tooltip,
  TotalsRow,
  type Column,
  type DateRange,
  type StatCardProps,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { brokerOptions, EXPIRY_DATES, masterOptions, SEGMENTS, scriptOptions, VALANS } from "@/lib/mock/common";
import { allClientOptions, MONTH_RANGE } from "@/lib/mock/finance";
import { buildReport, REPORT_OPTIONS, REPORT_TYPES, type ReportRow, type ReportType } from "@/lib/mock/reports";
import { formatAmount } from "@/lib/utils";
import { Amount, PersonCell, sum } from "./report-kit";

type ReportColumn = Column<ReportRow> & { total?: (rows: ReportRow[]) => React.ReactNode };

const typeIcons: Record<ReportType, React.ReactNode> = {
  "Bill Summary": <ReceiptText className="size-4" />,
  Hodiyu: <Repeat className="size-4" />,
  Brokerage: <Wallet className="size-4" />,
  Position: <Layers className="size-4" />,
};

interface Form {
  type: ReportType;
  report: string;
  side: string;
  valans: string[];
  segments: string[];
  dates: DateRange;
  scripts: string[];
  clients: string[];
  masters: string[];
  brokers: string[];
  withoutBrokerage: boolean;
  expiry: string;
}

const initialForm: Form = {
  type: "Bill Summary",
  report: REPORT_OPTIONS["Bill Summary"][0],
  side: "Customer",
  valans: [VALANS[0]],
  segments: [],
  dates: MONTH_RANGE,
  scripts: [],
  clients: [],
  masters: [],
  brokers: [],
  withoutBrokerage: false,
  expiry: "",
};

interface Result {
  id: number;
  form: Form;
  rows: ReportRow[];
}

/* ---------------- Columns per report type ---------------- */

const num = (k: keyof ReportRow, header: string, tone?: "signed" | "cr" | "dr", total = true): ReportColumn => ({
  key: k,
  header,
  align: "right",
  sortable: true,
  cell: (r) => <Amount value={r[k] as number} tone={tone} />,
  total: total ? (rows) => <Amount value={sum(rows, (r) => r[k] as number)} tone={tone} /> : undefined,
});

const qty = (k: keyof ReportRow, header: string): ReportColumn => ({
  key: k,
  header,
  align: "right",
  sortable: true,
  cell: (r) => (r[k] as number).toLocaleString("en-IN"),
  total: (rows) => sum(rows, (r) => r[k] as number).toLocaleString("en-IN"),
});

const party: ReportColumn = {
  key: "party",
  header: "Client",
  sortable: true,
  accessor: (r) => `${r.party} ${r.partyName}`,
  cell: (r) => <PersonCell code={r.party} name={r.partyName} />,
};
const script: ReportColumn = { key: "script", header: "Script", sortable: true, cell: (r) => <span className="font-medium">{r.script}</span> };
const segment: ReportColumn = { key: "segment", header: "Segment", cell: (r) => <Badge>{r.segment}</Badge> };

function columnsFor(type: ReportType, withoutBrokerage: boolean): ReportColumn[] {
  const brokerage = withoutBrokerage ? [] : [num("brokerage", "Brokerage", "dr")];
  switch (type) {
    case "Bill Summary":
      return [party, script, segment, qty("buyQty", "Buy Qty"), num("buyAmt", "Buy Amount"), qty("sellQty", "Sell Qty"), num("sellAmt", "Sell Amount"), num("gross", "Gross P&L", "signed"), ...brokerage, num("net", "Net Amount", "signed")];
    case "Hodiyu":
      return [
        party,
        script,
        qty("buyQty", "Buy Qty"),
        qty("sellQty", "Sell Qty"),
        { key: "netQty", header: "Net Qty", align: "right", accessor: (r) => r.buyQty - r.sellQty, cell: (r) => (r.buyQty - r.sellQty).toLocaleString("en-IN"), total: (rows) => sum(rows, (r) => r.buyQty - r.sellQty).toLocaleString("en-IN") },
        num("avgPrice", "Avg Rate", undefined, false),
        num("gross", "Gross P&L", "signed"),
        ...brokerage,
        num("net", "Net Amount", "signed"),
      ];
    case "Brokerage":
      return [{ ...party, header: "Name" }, qty("trades", "Trades"), num("turnover", "Turnover"), ...brokerage, num("net", "Net Share", "cr")];
    case "Position":
      return [
        party,
        script,
        segment,
        { key: "expiry", header: "Expiry" },
        { key: "netQty", header: "Net Qty", align: "right", accessor: (r) => r.buyQty - r.sellQty, cell: (r) => (r.buyQty - r.sellQty).toLocaleString("en-IN") },
        num("avgPrice", "Avg Price", undefined, false),
        num("ltp", "LTP", undefined, false),
        num("gross", "M2M", "signed"),
      ];
  }
}

function statsFor(type: ReportType, rows: ReportRow[]): StatCardProps[] {
  const gross = sum(rows, (r) => r.gross);
  const brk = sum(rows, (r) => r.brokerage);
  const net = sum(rows, (r) => r.net);
  if (type === "Brokerage")
    return [
      { label: "Parties", value: String(rows.length), icon: <BarChart3 />, tone: "info" },
      { label: "Turnover", value: formatAmount(sum(rows, (r) => r.turnover)), icon: <TrendingUp />, tone: "primary" },
      { label: "Total Brokerage", value: formatAmount(brk), icon: <Wallet />, tone: "warning" },
      { label: "Net Share", value: formatAmount(net), icon: <Sigma />, tone: "success" },
    ];
  return [
    { label: "Rows", value: String(rows.length), icon: <BarChart3 />, tone: "info", hint: `${new Set(rows.map((r) => r.party)).size} clients` },
    { label: type === "Position" ? "Total M2M" : "Gross P&L", value: formatAmount(gross), icon: <TrendingUp />, tone: gross >= 0 ? "success" : "danger" },
    { label: "Brokerage", value: formatAmount(brk), icon: <Wallet />, tone: "warning" },
    { label: "Net Amount", value: formatAmount(net), icon: <Sigma />, tone: net >= 0 ? "success" : "danger" },
  ];
}

/* ---------------- View ---------------- */

export function AllReportsView() {
  const toast = useToast();
  const [form, setForm] = useState<Form>(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const changeType = (t: string) => {
    const type = t as ReportType;
    setForm((f) => ({ ...f, type, report: REPORT_OPTIONS[type][0] }));
  };

  const generate = () => {
    if (form.valans.length === 0) {
      setError("Select at least one valan.");
      return;
    }
    setError("");
    setLoading(true);
    window.clearTimeout(timer.current);
    const snapshot = form;
    timer.current = window.setTimeout(() => {
      let rows = buildReport({
        type: snapshot.type,
        report: snapshot.report,
        clients: snapshot.clients,
        scripts: snapshot.scripts,
        segments: snapshot.segments,
        masters: snapshot.masters,
        brokers: snapshot.brokers,
        withoutBrokerage: snapshot.withoutBrokerage,
      });
      if (snapshot.expiry && snapshot.type !== "Brokerage") rows = rows.filter((r) => r.expiry === snapshot.expiry);
      setResult({ id: Date.now(), form: snapshot, rows });
      setLoading(false);
      toast({ title: "Report generated", description: `${snapshot.report} · ${rows.length} rows` });
    }, 650);
  };

  const clear = () => {
    window.clearTimeout(timer.current);
    setForm(initialForm);
    setError("");
    setLoading(false);
    setResult(null);
  };

  const exportAs = (kind: "PDF" | "Excel" | "Print") => {
    if (!result) return;
    toast({
      title: kind === "Print" ? "Sent to printer" : `${kind} ready`,
      description: `${result.form.report} · ${result.rows.length} rows`,
      tone: kind === "Print" ? "info" : "success",
    });
  };

  const cols = result ? columnsFor(result.form.type, result.form.withoutBrokerage) : [];

  return (
    <>
      <PageHeader
        title="All Reports"
        description="Build bill, hodiyu, brokerage and position reports for any valan and selection."
        breadcrumbs={[{ label: "Reports" }, { label: "All Reports" }]}
        actions={
          <Button variant="outline" onClick={clear}>
            <Eraser />
            Clear
          </Button>
        }
      />

      <div className="space-y-6">
        <Card>
          <CardHeader title="Report builder" description="Pick a report, narrow the selection, then generate." icon={<BarChart3 />} />
          <CardBody className="space-y-5">
            <div className="overflow-x-auto">
              <Tabs
                variant="pill"
                value={form.type}
                onChange={changeType}
                items={REPORT_TYPES.map((t) => ({ value: t, label: t, icon: typeIcons[t] }))}
              />
            </div>

            <FormGrid cols={3}>
              <Field label="Report" required className="sm:col-span-2">
                <Select options={REPORT_OPTIONS[form.type]} value={form.report} onChange={(v) => set("report", v)} />
              </Field>
              <Field label="Type">
                <RadioGroup options={["Customer", "Self"]} value={form.side} onChange={(v) => set("side", v)} className="flex gap-4 pt-2" />
              </Field>

              <Field label="Valan" required error={error || undefined}>
                <MultiSelect
                  options={VALANS}
                  value={form.valans}
                  onChange={(v) => {
                    set("valans", v);
                    if (v.length) setError("");
                  }}
                  placeholder="Select valan"
                />
              </Field>
              <Field label="Segment">
                <MultiSelect options={SEGMENTS} value={form.segments} onChange={(v) => set("segments", v)} placeholder="All segments" />
              </Field>
              <Field label="Date Range">
                <DateRangePicker value={form.dates} onChange={(v) => set("dates", v)} />
              </Field>

              <Field label="Script">
                <MultiSelect options={scriptOptions} value={form.scripts} onChange={(v) => set("scripts", v)} placeholder="All scripts" searchable />
              </Field>
              <Field label="Client">
                <MultiSelect options={allClientOptions} value={form.clients} onChange={(v) => set("clients", v)} placeholder="All clients" searchable />
              </Field>
              <Field label="Expiry Date">
                <Select options={EXPIRY_DATES} value={form.expiry} onChange={(v) => set("expiry", v)} placeholder="All expiries" clearable />
              </Field>

              <Field label="Master">
                <MultiSelect options={masterOptions} value={form.masters} onChange={(v) => set("masters", v)} placeholder="All masters" />
              </Field>
              <Field label="Broker">
                <MultiSelect options={brokerOptions} value={form.brokers} onChange={(v) => set("brokers", v)} placeholder="All brokers" />
              </Field>
              <Field label="Options">
                <div className="flex h-10 items-center">
                  <Tooltip content="Hide brokerage and show gross amounts">
                    <span>
                      <Checkbox
                        label="Without brokerage"
                        checked={form.withoutBrokerage}
                        onCheckedChange={(c) => set("withoutBrokerage", c)}
                      />
                    </span>
                  </Tooltip>
                </div>
              </Field>
            </FormGrid>
          </CardBody>
          <CardFooter>
            <Button variant="outline" onClick={clear}>
              <Eraser />
              Clear
            </Button>
            <Button onClick={generate} loading={loading}>
              {!loading && <Play />}
              {loading ? "Generating..." : "Generate Report"}
            </Button>
          </CardFooter>
        </Card>

        {loading ? (
          <Card>
            <LoadingState label="Building report..." />
          </Card>
        ) : result ? (
          <div key={result.id} className="animate-rise-in space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statsFor(result.form.type, result.rows).map((s) => (
                <StatCard key={s.label} {...s} />
              ))}
            </div>

            <Card className="overflow-hidden">
              <CardHeader
                title={result.form.report}
                description={
                  <span className="flex flex-wrap gap-1.5 pt-1">
                    <Badge tone="primary">{result.form.type}</Badge>
                    <Badge>{result.form.side}</Badge>
                    {result.form.valans.map((v) => (
                      <Badge key={v} tone="info">
                        {v}
                      </Badge>
                    ))}
                    {result.form.expiry && <Badge tone="warning">Expiry {result.form.expiry}</Badge>}
                    {result.form.withoutBrokerage && <Badge tone="warning">Without brokerage</Badge>}
                  </span>
                }
                actions={
                  <>
                    <Button variant="outline" size="sm" onClick={() => exportAs("PDF")}>
                      <FileText />
                      PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => exportAs("Excel")}>
                      <FileSpreadsheet />
                      Excel
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => exportAs("Print")}>
                      <Printer />
                      Print
                    </Button>
                  </>
                }
              />
              {result.rows.length === 0 ? (
                <EmptyState title="No rows for this selection" description="Widen the script, segment or expiry selection and generate again." />
              ) : (
                <DataTable
                  bare
                  columns={cols}
                  data={result.rows}
                  rowKey={(r) => r.id}
                  searchPlaceholder="Search client, script..."
                  footer={(rows) => (
                    <TotalsRow
                      aligns={cols.map((c) => c.align ?? "left")}
                      cells={cols.map((c, i) => (i === 0 ? `Total (${rows.length})` : (c.total?.(rows) ?? "")))}
                    />
                  )}
                />
              )}
            </Card>
          </div>
        ) : (
          <Card>
            <EmptyState
              icon={<BarChart3 className="size-6" />}
              title="No report yet"
              description="Choose a report type and filters above, then press Generate Report."
            />
          </Card>
        )}
      </div>
    </>
  );
}
