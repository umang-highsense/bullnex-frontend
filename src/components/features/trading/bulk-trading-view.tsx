"use client";

import { useEffect, useMemo, useState } from "react";
import { Ban, CalendarClock, Download, Hand, Layers, Pause, Play, Plus, Trash2, Zap } from "lucide-react";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmDialog,
  DataTable,
  DatePicker,
  DateRangePicker,
  DropdownMenu,
  Field,
  FilterBar,
  FormGrid,
  Input,
  Modal,
  PageHeader,
  SegmentedControl,
  Select,
  StatCard,
  TimePicker,
  enterToNextField,
  formatDate,
  type BadgeTone,
  type Column,
  type DateRange,
  type MenuItem,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { CLIENTS, SEGMENTS, clientOptions, type Segment } from "@/lib/mock/common";
import { BULK_JOBS, SCRIPT_UNIVERSE, findScript, type BulkJob, type BulkStatus } from "@/lib/mock/trading";
import { cn, formatDateTime } from "@/lib/utils";
import { fmtQty } from "./format";

const statusTone: Record<BulkStatus, BadgeTone> = {
  Scheduled: "info",
  Running: "success",
  Paused: "warning",
  Completed: "neutral",
  Cancelled: "danger",
};

const TRADE_COUNTS = ["1", "5", "10", "20"];

interface Filters {
  noOfTrades: string;
  range: DateRange;
  market: string;
  client: string;
  status: string;
}
const EMPTY: Filters = { noOfTrades: "", range: { from: "", to: "" }, market: "", client: "", status: "" };

type BulkAction = "start" | "pause" | "resume" | "cancel" | "delete";

/** Which actions make sense for a job in a given status. */
const allowed: Record<BulkAction, BulkStatus[]> = {
  start: ["Scheduled"],
  pause: ["Running"],
  resume: ["Paused"],
  cancel: ["Scheduled", "Running", "Paused"],
  delete: ["Scheduled", "Running", "Paused", "Completed", "Cancelled"],
};

export function BulkTradingView() {
  const toast = useToast();
  const [jobs, setJobs] = useState<BulkJob[]>(BULK_JOBS);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [selected, setSelected] = useState<(string | number)[]>([]);
  const [confirm, setConfirm] = useState<{ action: "cancel" | "delete"; ids: string[] } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setDraft((d) => ({ ...d, [k]: v }));

  // Simulated loading, scoped: tiles + jobs table on first load, table while
  // filtering or applying a bulk action; the clicked bulk button spins.
  const initialLoad = useInitialLoad(650);
  const fetching = useSimulatedAction(550);
  const acting = useSimulatedAction(600);
  const exporting = useSimulatedAction(700);
  const [actingKind, setActingKind] = useState<BulkAction | null>(null);
  const spins = (a: BulkAction) => acting.pending && actingKind === a;

  // Simulate execution: running jobs place one more trade every couple of seconds.
  const hasRunning = jobs.some((j) => j.status === "Running");
  useEffect(() => {
    if (!hasRunning) return;
    const id = setInterval(() => {
      setJobs((list) =>
        list.map((j) => {
          if (j.status !== "Running") return j;
          const done = Math.min(j.noOfTrades, j.done + 1);
          return { ...j, done, status: done >= j.noOfTrades ? "Completed" : "Running" };
        }),
      );
    }, 2500);
    return () => clearInterval(id);
  }, [hasRunning]);

  const visible = useMemo(
    () =>
      jobs.filter(
        (j) =>
          (!applied.noOfTrades || j.noOfTrades === Number(applied.noOfTrades)) &&
          (!applied.range.from || j.date >= applied.range.from) &&
          (!applied.range.to || j.date <= applied.range.to) &&
          (!applied.market || j.segment === applied.market) &&
          (!applied.client || j.clientCode === applied.client) &&
          (!applied.status || j.status === applied.status),
      ),
    [jobs, applied],
  );

  const selectedJobs = jobs.filter((j) => selected.includes(j.id));
  const eligible = (action: BulkAction, list: BulkJob[] = selectedJobs) => list.filter((j) => allowed[action].includes(j.status));

  function apply(action: BulkAction, list: BulkJob[]) {
    const targets = eligible(action, list);
    if (targets.length === 0) {
      toast({ title: "Nothing to do", description: `None of the selected jobs can be ${action === "start" ? "started" : action + "d"}`, tone: "info" });
      return;
    }
    const ids = targets.map((j) => j.id);
    if (action === "cancel" || action === "delete") {
      setConfirm({ action, ids });
      return;
    }
    const next: BulkStatus = action === "pause" ? "Paused" : "Running";
    setActingKind(action);
    acting.run(() => {
      setJobs((all) => all.map((j) => (ids.includes(j.id) && allowed[action].includes(j.status) ? { ...j, status: next } : j)));
      setActingKind(null);
      toast({
        title: action === "pause" ? "Jobs paused" : action === "resume" ? "Jobs resumed" : "Jobs started",
        description: `${ids.length} bulk job(s) now ${next.toLowerCase()}`,
      });
    });
  }

  const menuFor = (j: BulkJob): MenuItem[] => [
    { label: "Start now", icon: <Play />, disabled: !allowed.start.includes(j.status), onClick: () => apply("start", [j]) },
    { label: "Pause", icon: <Pause />, disabled: !allowed.pause.includes(j.status), onClick: () => apply("pause", [j]) },
    { label: "Resume", icon: <Play />, disabled: !allowed.resume.includes(j.status), onClick: () => apply("resume", [j]) },
    { label: "Cancel", icon: <Ban />, disabled: !allowed.cancel.includes(j.status), onClick: () => apply("cancel", [j]), separator: true },
    { label: "Delete", icon: <Trash2 />, tone: "danger", onClick: () => apply("delete", [j]) },
  ];

  const columns: Column<BulkJob>[] = [
    {
      key: "symbol",
      header: "Script",
      sortable: true,
      cell: (j) => (
        <div className="flex items-center gap-2.5">
          <span className={cn("h-8 w-1 shrink-0 rounded-full", j.side === "Buy" ? "bg-success" : "bg-danger")} />
          <div>
            <p className="font-semibold text-fg">{j.symbol}</p>
            <p className="text-xs text-muted">
              {j.segment} · <span className={j.side === "Buy" ? "text-success" : "text-danger"}>{j.side}</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "clientName",
      header: "Client",
      sortable: true,
      cell: (j) => (
        <div>
          <p className="font-medium text-fg">{j.clientName}</p>
          <p className="text-xs text-muted">{j.clientCode}</p>
        </div>
      ),
    },
    { key: "lotsPerTrade", header: "Lots / Trade", align: "right" },
    { key: "noOfTrades", header: "No of Trades", align: "right", sortable: true },
    {
      key: "done",
      header: "Progress",
      accessor: (j) => j.done / j.noOfTrades,
      sortable: true,
      cell: (j) => (
        <div className="w-32">
          <div className="mb-1 flex justify-between text-xs text-muted tabular-nums">
            <span>
              {j.done}/{j.noOfTrades}
            </span>
            <span>{Math.round((j.done / j.noOfTrades) * 100)}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
            <div
              className={cn("h-full rounded-full transition-[width] duration-700", j.status === "Cancelled" ? "bg-danger" : j.status === "Paused" ? "bg-warning" : "bg-primary")}
              style={{ width: `${(j.done / j.noOfTrades) * 100}%` }}
            />
          </div>
        </div>
      ),
    },
    { key: "date", header: "Date", sortable: true, cell: (j) => formatDate(j.date) },
    { key: "startTime", header: "Start Time", sortable: true },
    { key: "endTime", header: "End Time" },
    { key: "status", header: "Status", sortable: true, cell: (j) => <Badge tone={statusTone[j.status]} dot>{j.status}</Badge> },
    { key: "actions", header: "", align: "right", cell: (j) => <DropdownMenu items={menuFor(j)} /> },
  ];

  const count = (s: BulkStatus) => jobs.filter((j) => j.status === s).length;

  return (
    <>
      <PageHeader
        title="Bulk Trading"
        description="Schedule a series of trades and control them in bulk."
        breadcrumbs={[{ label: "Trades" }, { label: "Bulk Trading" }]}
        actions={
          <>
            <ButtonLink href="/manualtrading" variant="outline">
              <Hand />
              Manual Trade
            </ButtonLink>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              New Bulk Order
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard label="Bulk Jobs" value={fmtQty(jobs.length)} icon={<Layers />} hint={`${fmtQty(jobs.reduce((s, j) => s + j.noOfTrades, 0))} trades planned`} loading={initialLoad} />
          <StatCard label="Running" value={fmtQty(count("Running"))} icon={<Zap />} tone="success" hint="placing trades now" loading={initialLoad} />
          <StatCard label="Scheduled" value={fmtQty(count("Scheduled"))} icon={<CalendarClock />} tone="info" hint={`${count("Paused")} paused`} loading={initialLoad} />
          <StatCard label="Completed" value={fmtQty(count("Completed"))} icon={<Play />} tone="warning" hint={`${count("Cancelled")} cancelled`} loading={initialLoad} />
        </div>

        <FilterBar
          cols={5}
          searching={fetching.pending}
          onSearch={() => {
            const next = draft;
            fetching.run(() => {
              setApplied(next);
              setSelected([]);
              toast({ title: "Filters applied", tone: "info" });
            });
          }}
          onReset={() => {
            setDraft(EMPTY);
            fetching.run(() => setApplied(EMPTY), 350);
          }}
        >
          <Field label="No Of Trades">
            <Select options={TRADE_COUNTS} placeholder="Any" value={draft.noOfTrades} onChange={(v) => set("noOfTrades", v)} clearable />
          </Field>
          <Field label="Date Range" className="sm:col-span-2 lg:col-span-1">
            <DateRangePicker value={draft.range} onChange={(v) => set("range", v)} />
          </Field>
          <Field label="Market">
            <Select options={SEGMENTS} placeholder="All markets" value={draft.market} onChange={(v) => set("market", v)} clearable />
          </Field>
          <Field label="Client">
            <Select options={clientOptions} placeholder="All clients" value={draft.client} onChange={(v) => set("client", v)} clearable />
          </Field>
          <Field label="Status">
            <Select options={Object.keys(statusTone)} placeholder="Any status" value={draft.status} onChange={(v) => set("status", v)} clearable />
          </Field>
        </FilterBar>

        <div className="reveal" data-open={selected.length > 0}>
          <div>
            <Card className="flex flex-col gap-3 border-primary/40 bg-primary-soft/40 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
              <p className="text-sm text-fg">
                <span className="font-semibold">{selected.length}</span> job(s) selected
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelected([])}>
                  Clear
                </Button>
                <Button size="sm" variant="success" loading={spins("start")} disabled={acting.pending} onClick={() => apply("start", selectedJobs)}>
                  {!spins("start") && <Play />}
                  Start ({eligible("start").length})
                </Button>
                <Button size="sm" variant="secondary" loading={spins("pause")} disabled={acting.pending} onClick={() => apply("pause", selectedJobs)}>
                  {!spins("pause") && <Pause />}
                  Pause ({eligible("pause").length})
                </Button>
                <Button size="sm" variant="secondary" loading={spins("resume")} disabled={acting.pending} onClick={() => apply("resume", selectedJobs)}>
                  {!spins("resume") && <Play />}
                  Resume ({eligible("resume").length})
                </Button>
                <Button size="sm" variant="outline" loading={spins("cancel")} disabled={acting.pending} onClick={() => apply("cancel", selectedJobs)}>
                  {!spins("cancel") && <Ban />}
                  Cancel ({eligible("cancel").length})
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={exporting.pending}
                  onClick={() => {
                    const n = selected.length;
                    exporting.run(() => toast({ title: "Export ready", description: `${n} job(s) exported to Excel` }));
                  }}
                >
                  {!exporting.pending && <Download />}
                  Export
                </Button>
                <Button size="sm" variant="danger" loading={spins("delete")} disabled={acting.pending} onClick={() => apply("delete", selectedJobs)}>
                  {!spins("delete") && <Trash2 />}
                  Delete
                </Button>
              </div>
            </Card>
          </div>
        </div>

        <DataTable
          title="Bulk jobs"
          description="Select jobs to start, pause, cancel or delete them together."
          columns={columns}
          data={visible}
          rowKey={(j) => j.id}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          searchPlaceholder="Search script, client..."
          emptyTitle="No bulk jobs"
          emptyDescription="Change the filters or create a new bulk order."
          loading={initialLoad ? "skeleton" : fetching.pending || acting.pending}
        />
      </div>

      {confirm && (
        <ConfirmDialog
          open
          onClose={() => setConfirm(null)}
          title={confirm.action === "cancel" ? "Cancel bulk jobs?" : "Delete bulk jobs?"}
          confirmLabel={confirm.action === "cancel" ? "Cancel jobs" : "Delete"}
          cancelLabel="Keep"
          description={
            confirm.action === "cancel"
              ? `${confirm.ids.length} job(s) will stop placing trades. Trades already placed stay as they are.`
              : `${confirm.ids.length} job(s) will be removed from the list permanently.`
          }
          onConfirm={() => {
            const { action, ids } = confirm;
            setActingKind(action);
            acting.run(() => {
              if (action === "cancel") setJobs((all) => all.map((j) => (ids.includes(j.id) ? { ...j, status: "Cancelled" } : j)));
              else setJobs((all) => all.filter((j) => !ids.includes(j.id)));
              setSelected((s) => s.filter((k) => !ids.includes(String(k))));
              setActingKind(null);
              toast({ title: action === "cancel" ? "Jobs cancelled" : "Jobs deleted", description: `${ids.length} bulk job(s)` });
            });
          }}
        />
      )}

      {createOpen && (
        <NewBulkOrderModal
          onClose={() => setCreateOpen(false)}
          nextId={`BT-${720 + jobs.length + 1}`}
          onCreate={(job) => {
            setJobs((all) => (all.some((j) => j.id === job.id) ? all : [job, ...all]));
            setCreateOpen(false);
            toast({ title: "Bulk order scheduled", description: `${job.symbol} ${job.side} · ${job.noOfTrades} trades from ${formatDateTime(job.startTime)} to ${formatDateTime(job.endTime)}` });
          }}
        />
      )}
    </>
  );
}

function NewBulkOrderModal({ onClose, onCreate, nextId }: { onClose: () => void; onCreate: (job: BulkJob) => void; nextId: string }) {
  const [market, setMarket] = useState<string>("NSE");
  const [symbol, setSymbol] = useState("");
  const [client, setClient] = useState("");
  const [side, setSide] = useState<BulkJob["side"]>("Buy");
  const [lots, setLots] = useState("1");
  const [trades, setTrades] = useState("5");
  const [date, setDate] = useState("2026-12-14");
  const [start, setStart] = useState("09:30");
  const [end, setEnd] = useState("15:00");
  const [submitted, setSubmitted] = useState(false);
  // Schedule spinner on this modal's button; the job is created when it ends.
  const scheduling = useSimulatedAction(650);

  const errors = {
    symbol: !symbol ? "Select a script" : undefined,
    client: !client ? "Select a client" : undefined,
    lots: !(Number(lots) >= 1) ? "At least 1 lot" : undefined,
    end: end <= start ? "End must be after start" : undefined,
  };
  const valid = !Object.values(errors).some(Boolean);
  const show = (e?: string) => (submitted ? e : undefined);

  function create() {
    setSubmitted(true);
    if (!valid || scheduling.pending) return;
    const s = findScript(symbol);
    const c = CLIENTS.find((x) => x.code === client);
    const job: BulkJob = {
      id: nextId,
      symbol,
      segment: (s?.segment ?? market) as Segment,
      side,
      clientCode: client,
      clientName: c?.name ?? client,
      lotsPerTrade: Number(lots),
      noOfTrades: Number(trades),
      done: 0,
      date,
      startTime: start,
      endTime: end,
      status: "Scheduled",
    };
    scheduling.run(() => onCreate(job));
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="New bulk order"
      description="Split an order into several trades placed between a start and end time."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={scheduling.pending}>
            Cancel
          </Button>
          <Button variant={side === "Buy" ? "success" : "danger"} onClick={create} loading={scheduling.pending}>
            {!scheduling.pending && <CalendarClock />}
            Schedule {Number(trades) || 0} trades
          </Button>
        </>
      }
    >
      <div onKeyDown={enterToNextField} className="space-y-4">
        <SegmentedControl className="w-full sm:w-56" options={["Buy", "Sell"]} value={side} onChange={(v) => setSide(v as BulkJob["side"])} tones={{ Buy: "success", Sell: "danger" }} />
        <FormGrid cols={2}>
          <Field label="Market">
            <Select
              options={SEGMENTS}
              value={market}
              onChange={(v) => {
                setMarket(v);
                setSymbol("");
              }}
            />
          </Field>
          <Field label="Script" required error={show(errors.symbol)}>
            <Select options={SCRIPT_UNIVERSE.filter((s) => s.segment === market).map((s) => s.symbol)} placeholder="Select script" value={symbol} onChange={setSymbol} invalid={!!show(errors.symbol)} />
          </Field>
          <Field label="Client" required error={show(errors.client)}>
            <Select options={clientOptions} placeholder="Select client" value={client} onChange={setClient} invalid={!!show(errors.client)} />
          </Field>
          <Field label="Lots per trade" required error={show(errors.lots)}>
            <Input data-autofocus type="number" min={1} value={lots} onChange={(e) => setLots(e.target.value)} invalid={!!show(errors.lots)} />
          </Field>
          <Field label="No of trades">
            <Select options={TRADE_COUNTS} value={trades} onChange={setTrades} />
          </Field>
          <Field label="Date">
            <DatePicker value={date} onChange={setDate} />
          </Field>
          <Field label="Start time">
            <TimePicker value={start} onChange={setStart} minuteStep={5} />
          </Field>
          <Field label="End time" error={show(errors.end)}>
            <TimePicker value={end} onChange={setEnd} minuteStep={5} />
          </Field>
        </FormGrid>
      </div>
    </Modal>
  );
}
