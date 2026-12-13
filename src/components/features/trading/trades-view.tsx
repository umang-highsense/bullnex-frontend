"use client";

import { useMemo, useState } from "react";
import {
  CheckCheck,
  Clock3,
  Download,
  ListChecks,
  Monitor,
  Pencil,
  PlayCircle,
  RotateCcw,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  DateTimePicker,
  DropdownMenu,
  EmptyState,
  Field,
  FilterBar,
  FormGrid,
  Input,
  Modal,
  PageHeader,
  RadioGroup,
  SegmentedControl,
  Select,
  StatCard,
  StatusBadge,
  TabPanel,
  Tabs,
  Tooltip,
  enterToNextField,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { SEGMENTS, brokerOptions, clientOptions } from "@/lib/mock/common";
import { MASTER_TYPES, SCRIPT_UNIVERSE, TRADES, TRADE_ORDER_TYPES, type Trade } from "@/lib/mock/trading";
import { cn } from "@/lib/utils";
import { fmtPrice, fmtQty } from "./format";

interface Filters {
  mode: string;
  from: string;
  to: string;
  market: string;
  script: string;
  strike: string;
  client: string;
  side: string;
  orderType: string;
  broker: string;
  masterType: string;
}
const EMPTY: Filters = { mode: "ALL", from: "", to: "", market: "", script: "", strike: "", client: "", side: "", orderType: "", broker: "", masterType: "" };

const toTime = (s: string) => new Date(s).getTime();

function nowStamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const mon = d.toLocaleString("en-GB", { month: "short" });
  return `${p(d.getDate())} ${mon} ${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function TradesView() {
  const toast = useToast();
  const [rows, setRows] = useState<Trade[]>(TRADES);
  const [deleted, setDeleted] = useState<Trade[]>([]);
  const [tab, setTab] = useState<"Executed" | "Pending">("Executed");
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [editing, setEditing] = useState<Trade | null>(null);
  const [toDelete, setToDelete] = useState<Trade | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setDraft((d) => ({ ...d, [k]: v }));

  // Simulated loading, scoped per section: tiles + trades table on first load,
  // table while filtering or changing a trade, Export / Restore buttons on their own.
  const initialLoad = useInitialLoad(650);
  const fetching = useSimulatedAction(550);
  const acting = useSimulatedAction(550);
  const exporting = useSimulatedAction(700);
  const restoring = useSimulatedAction(450);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      rows.filter(
        (t) =>
          (applied.mode === "ALL" || t.mode === applied.mode) &&
          (!applied.from || toTime(t.orderTime) >= new Date(applied.from).getTime()) &&
          (!applied.to || toTime(t.orderTime) <= new Date(applied.to).getTime()) &&
          (!applied.market || t.segment === applied.market) &&
          (!applied.script || t.symbol === applied.script) &&
          (!applied.strike || t.symbol.includes(applied.strike.trim())) &&
          (!applied.client || t.clientCode === applied.client) &&
          (!applied.side || t.side === applied.side) &&
          (!applied.orderType || t.orderType === applied.orderType) &&
          (!applied.broker || t.broker === applied.broker) &&
          (!applied.masterType || t.masterType === applied.masterType),
      ),
    [rows, applied],
  );
  const executed = filtered.filter((t) => t.status === "Executed");
  const pending = filtered.filter((t) => t.status === "Pending");
  const current = tab === "Executed" ? executed : pending;

  function remove(t: Trade) {
    acting.run(() => {
      setRows((list) => list.filter((x) => x.id !== t.id));
      setDeleted((d) => [t, ...d.filter((x) => x.id !== t.id)]);
      toast({ title: "Trade deleted", description: `${t.tid} · ${t.symbol} ${t.side} ${t.lot} lot` });
    });
  }

  function execute(t: Trade) {
    acting.run(() => {
      setRows((list) => list.map((x) => (x.id === t.id ? { ...x, status: "Executed", executeTime: nowStamp(), netPrice: x.orderPrice } : x)));
      toast({ title: "Order executed", description: `${t.symbol} ${t.side} @ ${fmtPrice(t.orderPrice)}` });
    });
  }

  function restore(t: Trade) {
    if (restoring.pending) return;
    setRestoringId(t.id);
    restoring.run(() => {
      setDeleted((d) => d.filter((x) => x.id !== t.id));
      setRows((list) => (list.some((x) => x.id === t.id) ? list : [t, ...list]));
      setRestoringId(null);
      toast({ title: "Trade restored", description: t.tid });
    });
  }

  const menuFor = (t: Trade) => [
    { label: "Edit trade", icon: <Pencil />, onClick: () => setEditing(t) },
    ...(t.status === "Pending" ? [{ label: "Execute now", icon: <PlayCircle />, onClick: () => execute(t) }] : []),
    { label: "Delete trade", icon: <Trash2 />, tone: "danger" as const, separator: true, onClick: () => setToDelete(t) },
  ];

  const columns: Column<Trade>[] = [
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
    {
      key: "clientName",
      header: "Name",
      sortable: true,
      cell: (t) => (
        <div>
          <p className="font-medium text-fg">{t.clientName}</p>
          <p className="text-xs text-muted">{t.clientCode}</p>
        </div>
      ),
    },
    {
      key: "symbol",
      header: "Symbol",
      sortable: true,
      cell: (t) => (
        <div>
          <p className="font-semibold text-fg">{t.symbol}</p>
          <p className="text-xs text-muted">
            {t.segment} · {t.expiry}
          </p>
        </div>
      ),
    },
    { key: "side", header: "B/S", sortable: true, cell: (t) => <StatusBadge status={t.side} /> },
    { key: "lot", header: "Lot", align: "right", sortable: true },
    { key: "qty", header: "Qty", align: "right", sortable: true, cell: (t) => fmtQty(t.qty) },
    { key: "orderPrice", header: "Order Price", align: "right", sortable: true, cell: (t) => fmtPrice(t.orderPrice) },
    { key: "netPrice", header: "Net Price", align: "right", cell: (t) => fmtPrice(t.netPrice, t.orderPrice) },
    {
      key: "ltp",
      header: "LTP",
      align: "right",
      cell: (t) => {
        const pnl = t.side === "Buy" ? t.ltp - t.netPrice : t.netPrice - t.ltp;
        return <span className={cn("font-medium", pnl > 0 ? "text-success" : pnl < 0 ? "text-danger" : "text-muted")}>{fmtPrice(t.ltp)}</span>;
      },
    },
    { key: "usdRate", header: "$ Rate", align: "right", cell: (t) => (t.usdRate ? fmtPrice(t.usdRate) : <span className="text-faint">—</span>) },
    { key: "orderType", header: "Type", sortable: true, cell: (t) => <Badge tone={t.orderType === "MARKET" ? "neutral" : "info"}>{t.orderType}</Badge> },
    { key: "orderTime", header: "O. Time", sortable: true, accessor: (t) => toTime(t.orderTime), cell: (t) => <span className="text-xs">{t.orderTime}</span> },
    { key: "executeTime", header: "Execute", cell: (t) => <span className="text-xs text-muted">{t.executeTime}</span> },
    { key: "tid", header: "TID.N", cell: (t) => <span className="font-mono text-xs">{t.tid}</span> },
    { key: "addedBy", header: "Added By" },
    { key: "ip", header: "IP", cell: (t) => <span className="font-mono text-xs text-muted">{t.ip}</span> },
    { key: "mode", header: "Mode", cell: (t) => <Badge tone={t.mode === "PRO" ? "warning" : "neutral"}>{t.mode}</Badge> },
    { key: "actions", header: "", align: "right", cell: (t) => <DropdownMenu items={menuFor(t)} /> },
  ];

  return (
    <>
      <PageHeader
        title="Trades"
        description="Executed and pending trades for every client, with full audit details."
        breadcrumbs={[{ label: "Trades" }, { label: "Trades" }]}
        actions={
          <Button
            variant="outline"
            loading={exporting.pending}
            onClick={() => {
              const n = current.length;
              const label = tab.toLowerCase();
              exporting.run(() => toast({ title: "Export ready", description: `${n} ${label} trades exported to Excel` }));
            }}
          >
            {!exporting.pending && <Download />}
            Export
          </Button>
        }
      />

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard label="Total Trades" value={fmtQty(rows.length)} icon={<ListChecks />} hint="today" loading={initialLoad} />
          <StatCard label="Executed" value={fmtQty(rows.filter((t) => t.status === "Executed").length)} icon={<CheckCheck />} tone="success" hint="filled orders" loading={initialLoad} />
          <StatCard label="Pending / Limit" value={fmtQty(rows.filter((t) => t.status === "Pending").length)} icon={<Clock3 />} tone="warning" hint="waiting for price" loading={initialLoad} />
          <StatCard
            label="Deleted"
            value={fmtQty(deleted.length)}
            icon={<Trash2 />}
            tone="danger"
            loading={initialLoad}
            hint={
              <button type="button" onClick={() => setShowDeleted(true)} className="font-medium text-primary hover:underline">
                Review deleted trades
              </button>
            }
          />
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
            setDraft(EMPTY);
            fetching.run(() => setApplied(EMPTY), 350);
          }}
        >
          <Field label="Mode">
            <RadioGroup
              className="h-10 items-center"
              options={[
                { value: "ALL", label: "All" },
                { value: "NORMAL", label: "Normal" },
                { value: "PRO", label: "Pro" },
              ]}
              value={draft.mode}
              onChange={(v) => set("mode", v)}
            />
          </Field>
          <Field label="Start Date">
            <DateTimePicker value={draft.from} onChange={(v) => set("from", v)} placeholder="From" />
          </Field>
          <Field label="End Date">
            <DateTimePicker value={draft.to} onChange={(v) => set("to", v)} placeholder="To" min={draft.from || undefined} />
          </Field>
          <Field label="Market">
            <Select options={SEGMENTS} placeholder="All markets" value={draft.market} onChange={(v) => set("market", v)} clearable />
          </Field>
          <Field label="Script">
            <Select
              options={SCRIPT_UNIVERSE.filter((s) => !draft.market || s.segment === draft.market).map((s) => s.symbol)}
              placeholder="All scripts"
              value={draft.script}
              onChange={(v) => set("script", v)}
              clearable
            />
          </Field>
          <Field label="Strike">
            <Input placeholder="e.g. 25000" inputMode="numeric" value={draft.strike} onChange={(e) => set("strike", e.target.value)} />
          </Field>
          <Field label="Client">
            <Select options={clientOptions} placeholder="All clients" value={draft.client} onChange={(v) => set("client", v)} clearable />
          </Field>
          <Field label="Buy / Sell">
            <Select options={["Buy", "Sell"]} placeholder="Both" value={draft.side} onChange={(v) => set("side", v)} clearable />
          </Field>
          <Field label="Order Type">
            <Select options={TRADE_ORDER_TYPES} placeholder="All types" value={draft.orderType} onChange={(v) => set("orderType", v)} clearable />
          </Field>
          <Field label="Broker">
            <Select options={brokerOptions} placeholder="All brokers" value={draft.broker} onChange={(v) => set("broker", v)} clearable />
          </Field>
          <Field label="Master Type">
            <Select options={MASTER_TYPES} placeholder="All" value={draft.masterType} onChange={(v) => set("masterType", v)} clearable />
          </Field>
        </FilterBar>

        <Card className="overflow-hidden">
          <div className="px-2 pt-1 sm:px-3">
            <Tabs
              value={tab}
              onChange={(v) => setTab(v as "Executed" | "Pending")}
              items={[
                { value: "Executed", label: "Executed Trades", icon: <CheckCheck />, count: executed.length },
                { value: "Pending", label: "Pending Trades", icon: <Clock3 />, count: pending.length },
              ]}
            />
          </div>
          <TabPanel value={tab}>
            <DataTable
              bare
              columns={columns}
              data={current}
              rowKey={(t) => t.id}
              searchPlaceholder="Search name, symbol, TID..."
              rowClassName={(t) => (t.side === "Buy" ? "border-l-2 border-l-success" : "border-l-2 border-l-danger")}
              emptyTitle={`No ${tab.toLowerCase()} trades`}
              loading={initialLoad ? "skeleton" : fetching.pending || acting.pending}
            />
          </TabPanel>
        </Card>
      </div>

      {editing && (
        <EditTradeModal
          key={editing.id}
          trade={editing}
          onClose={() => setEditing(null)}
          onSave={(t) => {
            setRows((list) => list.map((x) => (x.id === t.id ? t : x)));
            setEditing(null);
            toast({ title: "Trade updated", description: `${t.tid} · ${t.symbol} ${t.side} ${t.lot} lot @ ${fmtPrice(t.orderPrice)}` });
          }}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          open
          onClose={() => setToDelete(null)}
          title="Delete trade?"
          confirmLabel="Delete"
          description={
            <>
              <span className="font-medium text-fg">
                {toDelete.tid} · {toDelete.symbol} {toDelete.side} {toDelete.lot} lot
              </span>{" "}
              for {toDelete.clientName} will be removed and its position reversed. You can restore it from Deleted.
            </>
          }
          onConfirm={() => remove(toDelete)}
        />
      )}

      <Modal open={showDeleted} onClose={() => setShowDeleted(false)} size="xl" title="Deleted trades" description="Trades removed in this session.">
        {deleted.length === 0 ? (
          <EmptyState title="No deleted trades" description="Trades you delete will show here." />
        ) : (
          <div className="-mx-5 -my-5">
            <DataTable
              bare
              columns={[
                ...columns.filter((c) => ["clientName", "symbol", "side", "lot", "qty", "orderPrice", "orderType", "orderTime", "addedBy", "ip"].includes(c.key)),
                {
                  key: "restore",
                  header: "",
                  align: "right",
                  cell: (t: Trade) => (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={restoring.pending && restoringId === t.id}
                      disabled={restoring.pending}
                      onClick={() => restore(t)}
                    >
                      {!(restoring.pending && restoringId === t.id) && <RotateCcw />}
                      Restore
                    </Button>
                  ),
                },
              ]}
              data={deleted}
              rowKey={(t) => t.id}
              pageSize={5}
            />
          </div>
        )}
      </Modal>
    </>
  );
}

function EditTradeModal({ trade, onClose, onSave }: { trade: Trade; onClose: () => void; onSave: (t: Trade) => void }) {
  const lotSize = trade.qty / trade.lot;
  const [side, setSide] = useState(trade.side);
  const [lot, setLot] = useState(String(trade.lot));
  const [price, setPrice] = useState(String(trade.orderPrice));
  const [orderType, setOrderType] = useState(trade.orderType);
  const lots = Number(lot);
  const px = Number(price);
  const lotError = !lots || lots < 1 ? "Enter at least 1 lot" : undefined;
  const priceError = !px || px <= 0 ? "Enter a valid price" : undefined;
  // Save spinner lives on this modal's button only; the trade commits when it ends.
  const saving = useSimulatedAction(550);

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit trade ${trade.tid}`}
      description={`${trade.symbol} · ${trade.clientName} (${trade.clientCode})`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving.pending}>
            Cancel
          </Button>
          <Button
            disabled={!!lotError || !!priceError}
            loading={saving.pending}
            onClick={() => {
              const diff = trade.netPrice - trade.orderPrice;
              const next = { ...trade, side, lot: lots, qty: lots * lotSize, orderPrice: px, netPrice: px + (side === trade.side ? diff : -diff), orderType };
              saving.run(() => onSave(next));
            }}
          >
            Save changes
          </Button>
        </>
      }
    >
      <div onKeyDown={enterToNextField} className="space-y-4">
        <SegmentedControl
          className="w-full sm:w-56"
          options={["Buy", "Sell"]}
          value={side}
          onChange={(v) => setSide(v as Trade["side"])}
          tones={{ Buy: "success", Sell: "danger" }}
        />
        <FormGrid cols={2}>
          <Field label="Lot" required error={lotError} hint={`Lot size ${lotSize} · Qty ${fmtQty((lots || 0) * lotSize)}`}>
            <Input data-autofocus type="number" min={1} value={lot} onChange={(e) => setLot(e.target.value)} invalid={!!lotError} />
          </Field>
          <Field label="Order Price" required error={priceError}>
            <Input type="number" step="0.05" value={price} onChange={(e) => setPrice(e.target.value)} invalid={!!priceError} />
          </Field>
          <Field label="Order Type" className="sm:col-span-2">
            <Select options={TRADE_ORDER_TYPES} value={orderType} onChange={setOrderType} />
          </Field>
        </FormGrid>
      </div>
    </Modal>
  );
}
