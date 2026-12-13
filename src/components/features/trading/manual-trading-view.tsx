"use client";

import { useState } from "react";
import { Ban, Eraser, Send } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  ConfirmDialog,
  DataTable,
  DateTimePicker,
  Field,
  Input,
  PageHeader,
  SegmentedControl,
  Select,
  StatusBadge,
  Tooltip,
  enterToNextField,
  type Column,
  useInitialLoad,
  useSimulatedAction,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { CLIENTS, SEGMENTS, clientOptions, type Segment } from "@/lib/mock/common";
import { MANUAL_TRADES, findScript, scriptsBySegment, toWatchRow, type ManualTrade } from "@/lib/mock/trading";
import { cn } from "@/lib/utils";
import { fmtPrice, fmtQty } from "./format";

type TradeType = ManualTrade["tradeType"];

interface Form {
  tradeType: TradeType;
  brokerage: "With" | "Without";
  highLow: boolean;
  mode: string;
  market: string;
  script: string;
  client: string;
  orderType: "MARKET" | "LIMIT";
  lot: string;
  price: string;
  rate: string;
  strike: string;
  optionType: string;
  dateTime: string;
}

const EMPTY: Form = {
  tradeType: "Buy",
  brokerage: "With",
  highLow: true,
  mode: "NORMAL",
  market: "",
  script: "",
  client: "",
  orderType: "MARKET",
  lot: "1",
  price: "",
  rate: "",
  strike: "",
  optionType: "",
  dateTime: "",
};

const USD_MARKETS: Segment[] = ["COMEX", "FOREX", "GLOBAL"];
const OPTION_MARKETS: Segment[] = ["NOPT", "MOPT"];
const accent: Record<TradeType, string> = {
  Buy: "border-t-success",
  Sell: "border-t-danger",
  BF: "border-t-primary",
  CF: "border-t-warning",
};

const BROKERAGE_RATE = 0.0003;

function formatStamp(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())} ${d.toLocaleString("en-GB", { month: "short" })} ${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function ManualTradingView() {
  const toast = useToast();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [trades, setTrades] = useState<ManualTrade[]>(MANUAL_TRADES);
  const [toCancel, setToCancel] = useState<ManualTrade | null>(null);

  // Simulated loading, scoped: Submit button while placing, table skeleton on
  // first load, table dimmed while a trade is cancelled.
  const initialLoad = useInitialLoad(600);
  const submitting = useSimulatedAction(650);
  const cancelling = useSimulatedAction(500);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const script = form.script ? findScript(form.script) : undefined;
  const quote = script ? toWatchRow(script) : null;
  const market = form.market as Segment | "";
  const isUsd = !!market && USD_MARKETS.includes(market);
  const isOption = !!market && OPTION_MARKETS.includes(market);
  const lots = Number(form.lot) || 0;
  const qty = script ? lots * script.lotSize : 0;
  const price = Number(form.price) || 0;
  const brokerage = form.brokerage === "With" ? price * BROKERAGE_RATE : 0;
  const buying = form.tradeType === "Buy" || form.tradeType === "BF";
  const netPrice = buying ? price + brokerage : price - brokerage;

  function pickMarket(v: string) {
    setForm((f) => ({ ...f, market: v, script: "", price: "", strike: "", optionType: "" }));
    setErrors((e) => ({ ...e, market: undefined }));
  }

  function pickScript(v: string) {
    const s = findScript(v);
    const m = s?.symbol.match(/(\d+)\s+(CE|PE)$/);
    setForm((f) => ({ ...f, script: v, price: s ? String(s.ltp) : "", strike: m?.[1] ?? f.strike, optionType: m?.[2] ?? f.optionType }));
    setErrors((e) => ({ ...e, script: undefined, price: undefined }));
  }

  function validate() {
    const e: Partial<Record<keyof Form, string>> = {};
    if (!form.mode) e.mode = "Select a mode";
    if (!form.market) e.market = "Select a market";
    if (!form.script) e.script = "Select a script";
    if (!form.client) e.client = "Select a client";
    if (lots < 1) e.lot = "At least 1 lot";
    if (price <= 0) e.price = "Enter a valid price";
    else if (form.highLow && quote && (price < quote.low || price > quote.high))
      e.price = `Must be between ${fmtPrice(quote.low)} and ${fmtPrice(quote.high)}`;
    if (isUsd && !(Number(form.rate) > 0)) e.rate = "Enter the $ rate";
    if (isOption && !form.optionType) e.optionType = "Select CE or PE";
    return e;
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      toast({ title: "Check the form", description: `${Object.keys(e).length} field(s) need attention`, tone: "error" });
      return;
    }
    if (submitting.pending) return;
    const client = CLIENTS.find((c) => c.code === form.client);
    const stamp = form.dateTime ? formatStamp(form.dateTime) : formatStamp(new Date().toISOString());
    const row: ManualTrade = {
      id: `MT-${305 + trades.length}`,
      time: stamp,
      clientCode: form.client,
      clientName: client?.name ?? form.client,
      market: form.market as Segment,
      symbol: form.script,
      tradeType: form.tradeType,
      qty,
      lot: lots,
      orderPrice: price,
      netPrice,
      usdRate: isUsd ? Number(form.rate) : null,
      ip: "103.21.58.14",
      addedBy: "Admin",
      status: "Active",
    };
    const resetPrice = script ? String(script.ltp) : "";
    submitting.run(() => {
      setTrades((list) => [{ ...row, id: `MT-${305 + list.length}` }, ...list]);
      toast({
        title: `${row.tradeType} trade added`,
        description: `${row.symbol} · ${lots} lot (${fmtQty(qty)} qty) @ ${fmtPrice(price)} for ${row.clientName}`,
      });
      setForm((f) => ({ ...f, lot: "1", price: resetPrice }));
    });
  }

  function clear() {
    setForm(EMPTY);
    setErrors({});
    toast({ title: "Form cleared", tone: "info" });
  }

  const columns: Column<ManualTrade>[] = [
    { key: "time", header: "Time", sortable: true, cell: (t) => <span className="text-xs">{t.time}</span> },
    {
      key: "clientName",
      header: "Client",
      sortable: true,
      cell: (t) => (
        <div>
          <p className="font-medium text-fg">{t.clientName}</p>
          <p className="text-xs text-muted">{t.clientCode}</p>
        </div>
      ),
    },
    { key: "market", header: "Market", cell: (t) => <Badge tone="primary">{t.market}</Badge> },
    { key: "symbol", header: "Script", sortable: true, cell: (t) => <span className="font-semibold">{t.symbol}</span> },
    {
      key: "tradeType",
      header: "B/S",
      cell: (t) =>
        t.tradeType === "Buy" || t.tradeType === "Sell" ? <StatusBadge status={t.tradeType} /> : <Badge tone={t.tradeType === "BF" ? "info" : "warning"}>{t.tradeType}</Badge>,
    },
    { key: "qty", header: "Qty", align: "right", cell: (t) => fmtQty(t.qty) },
    { key: "lot", header: "Lot", align: "right" },
    { key: "orderPrice", header: "Order Price", align: "right", sortable: true, cell: (t) => fmtPrice(t.orderPrice) },
    { key: "netPrice", header: "Net Price", align: "right", cell: (t) => fmtPrice(t.netPrice, t.orderPrice) },
    { key: "usdRate", header: "$ Rate", align: "right", cell: (t) => (t.usdRate ? fmtPrice(t.usdRate) : <span className="text-faint">—</span>) },
    { key: "ip", header: "User IP", cell: (t) => <span className="font-mono text-xs text-muted">{t.ip}</span> },
    { key: "addedBy", header: "Added By" },
    { key: "status", header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
    {
      key: "cancel",
      header: "",
      align: "right",
      cell: (t) => (
        <Tooltip content={t.status === "Cancelled" ? "Already cancelled" : "Cancel this trade"} side="left">
          <Button
            size="icon-sm"
            variant="ghost"
            className="hover:bg-danger-soft hover:text-danger"
            aria-label={`Cancel ${t.id}`}
            disabled={t.status === "Cancelled" || cancelling.pending}
            onClick={() => setToCancel(t)}
          >
            <Ban />
          </Button>
        </Tooltip>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Manual Trading"
        description="Enter a trade on behalf of a client. Press Enter to jump to the next field."
        breadcrumbs={[{ label: "Trades" }, { label: "Manual Trading" }]}
      />

      <div className="space-y-6">
        <Card className={cn("overflow-hidden border-t-4 transition-colors duration-300", accent[form.tradeType])}>
          <CardHeader
            title="New manual trade"
            description="Fields marked * are required."
            actions={
              <Badge tone={buying ? "success" : "danger"} dot>
                {form.tradeType === "BF" ? "Brought forward (Buy)" : form.tradeType === "CF" ? "Carry forward (Sell)" : form.tradeType}
              </Badge>
            }
          />
          <form onSubmit={submit} onKeyDown={enterToNextField} noValidate className="flex flex-col gap-6 p-5 lg:flex-row">
            <div className="space-y-5 lg:w-64 lg:shrink-0 lg:border-r lg:border-line lg:pr-6">
              <Field label="Trade Type" required>
                <SegmentedControl
                  className="w-full"
                  options={["Buy", "Sell", "BF", "CF"]}
                  value={form.tradeType}
                  onChange={(v) => set("tradeType", v as TradeType)}
                  tones={{ Buy: "success", Sell: "danger", BF: "success", CF: "danger" }}
                />
              </Field>
              <Field label="Brokerage" hint={form.brokerage === "With" ? `${(BROKERAGE_RATE * 100).toFixed(2)}% added to net price` : "Net price = order price"}>
                <SegmentedControl className="w-full" options={["With", "Without"]} value={form.brokerage} onChange={(v) => set("brokerage", v as Form["brokerage"])} />
              </Field>
              <div className="rounded-lg border border-line bg-subtle/60 p-3">
                <Checkbox label="Price within High / Low" description="Reject prices outside today's range" checked={form.highLow} onCheckedChange={(v) => set("highLow", v)} />
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div className="rounded-md bg-surface px-2 py-1.5">
                    <p className="text-muted">High</p>
                    <p className="font-semibold text-success">{quote ? fmtPrice(quote.high) : "—"}</p>
                  </div>
                  <div className="rounded-md bg-surface px-2 py-1.5">
                    <p className="text-muted">Low</p>
                    <p className="font-semibold text-danger">{quote ? fmtPrice(quote.low) : "—"}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Field label="Mode" required error={errors.mode}>
                  <Select options={["NORMAL", "PRO"]} value={form.mode} onChange={(v) => set("mode", v)} invalid={!!errors.mode} />
                </Field>
                <Field label="Market" required error={errors.market}>
                  <Select options={SEGMENTS} placeholder="Select market" value={form.market} onChange={pickMarket} invalid={!!errors.market} />
                </Field>
                <Field label="Script" required error={errors.script} hint={script ? `${script.expiry} · Lot ${script.lotSize}` : undefined}>
                  <Select
                    options={market ? scriptsBySegment(market).map((s) => s.symbol) : []}
                    placeholder={market ? "Select script" : "Pick a market first"}
                    disabled={!market}
                    value={form.script}
                    onChange={pickScript}
                    invalid={!!errors.script}
                  />
                </Field>
                <Field label="Client" required error={errors.client}>
                  <Select options={clientOptions} placeholder="Select user" value={form.client} onChange={(v) => set("client", v)} invalid={!!errors.client} />
                </Field>

                {isOption && (
                  <>
                    <Field label="Strike" className="animate-rise-in">
                      <Input placeholder="Strike" inputMode="numeric" value={form.strike} onChange={(e) => set("strike", e.target.value)} />
                    </Field>
                    <Field label="Option Type" required error={errors.optionType} className="animate-rise-in">
                      <Select options={["CE", "PE"]} placeholder="CE / PE" value={form.optionType} onChange={(v) => set("optionType", v)} invalid={!!errors.optionType} />
                    </Field>
                  </>
                )}

                <Field label="Order Type">
                  <SegmentedControl
                    className="w-full"
                    options={[
                      { value: "MARKET", label: "Market" },
                      { value: "LIMIT", label: "Limit" },
                    ]}
                    value={form.orderType}
                    onChange={(v) => set("orderType", v as Form["orderType"])}
                  />
                </Field>
                <Field label="Lot" required error={errors.lot}>
                  <Input type="number" min={1} value={form.lot} onChange={(e) => set("lot", e.target.value)} invalid={!!errors.lot} />
                </Field>
                <Field label="Qty" hint="Lot × lot size">
                  <Input value={qty ? fmtQty(qty) : ""} placeholder="Auto" readOnly tabIndex={-1} className="bg-subtle font-medium" />
                </Field>
                <Field label="Price" required error={errors.price}>
                  <Input type="number" step="0.05" placeholder="Price" value={form.price} onChange={(e) => set("price", e.target.value)} invalid={!!errors.price} />
                </Field>

                {isUsd && (
                  <Field label="$ Rate" required error={errors.rate} hint="USD → INR conversion" className="animate-rise-in">
                    <Input type="number" step="0.01" placeholder="e.g. 84.72" value={form.rate} onChange={(e) => set("rate", e.target.value)} invalid={!!errors.rate} />
                  </Field>
                )}

                <Field label="Trade Date & Time" hint="Leave empty to use the current time" className="sm:col-span-2">
                  <DateTimePicker value={form.dateTime} onChange={(v) => set("dateTime", v)} placeholder="Now" />
                </Field>
              </div>

              <div className="flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
                  <div>
                    <dt className="text-xs text-muted">Net price</dt>
                    <dd className="font-semibold text-fg">{price ? fmtPrice(netPrice, price) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Trade value</dt>
                    <dd className="font-semibold text-fg">{price && qty ? `₹${fmtPrice(netPrice * qty * (isUsd ? Number(form.rate) || 1 : 1), 100)}` : "—"}</dd>
                  </div>
                </dl>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button variant="outline" onClick={clear} disabled={submitting.pending}>
                    <Eraser />
                    Clear
                  </Button>
                  <Button type="submit" variant={buying ? "success" : "danger"} loading={submitting.pending}>
                    {!submitting.pending && <Send />}
                    Submit {form.tradeType}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </Card>

        <DataTable
          title="Manual trades"
          description="Trades entered manually, newest first."
          columns={columns}
          data={trades}
          rowKey={(t) => t.id}
          rowClassName={(t) => (t.status === "Cancelled" ? "opacity-60" : undefined)}
          searchPlaceholder="Search client, script..."
          emptyTitle="No manual trades yet"
          emptyDescription="Submit the form above to add one."
          loading={initialLoad ? "skeleton" : submitting.pending || cancelling.pending}
        />
      </div>

      {toCancel && (
        <ConfirmDialog
          open
          onClose={() => setToCancel(null)}
          title="Cancel manual trade?"
          confirmLabel="Cancel trade"
          cancelLabel="Keep"
          description={
            <>
              <span className="font-medium text-fg">
                {toCancel.symbol} {toCancel.tradeType} {toCancel.lot} lot @ {fmtPrice(toCancel.orderPrice)}
              </span>{" "}
              for {toCancel.clientName} will be cancelled and reversed.
            </>
          }
          onConfirm={() => {
            const target = toCancel;
            cancelling.run(() => {
              setTrades((list) => list.map((t) => (t.id === target.id ? { ...t, status: "Cancelled" } : t)));
              toast({ title: "Trade cancelled", description: `${target.id} · ${target.symbol}`, tone: "info" });
            });
          }}
        />
      )}
    </>
  );
}
