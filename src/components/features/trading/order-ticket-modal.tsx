"use client";

import { useState } from "react";
import {
  Button,
  Field,
  FormGrid,
  Input,
  Modal,
  SegmentedControl,
  Select,
} from "@/components/ui";
import { useToast } from "@/components/providers/toast-provider";
import { clientOptions, type Script } from "@/lib/mock/common";
import { cn, formatAmount, formatPercent, pnlClass } from "@/lib/utils";

export type Side = "BUY" | "SELL";

export interface Quote {
  bid: number;
  ask: number;
  high: number;
  low: number;
  ltp?: number;
}

/**
 * Buy/Sell order ticket. Opened from Market Watch (bid/ask click),
 * the Dashboard quote tiles and quick-order card.
 */
export function OrderTicketModal({
  open,
  onClose,
  script,
  side = "BUY",
  quote,
}: {
  open: boolean;
  onClose: () => void;
  script: Script | null;
  side?: Side;
  /** Real quote to show; otherwise derived from script.ltp. */
  quote?: Quote;
}) {
  if (!open || !script) return null;
  // Remount per script/side so the form starts fresh each time it opens.
  return <Ticket key={`${script.symbol}-${side}`} script={script} initialSide={side} quote={quote} onClose={onClose} />;
}

function Ticket({
  script,
  initialSide,
  quote,
  onClose,
}: {
  script: Script;
  initialSide: Side;
  quote?: Quote;
  onClose: () => void;
}) {
  const toast = useToast();
  const [side, setSide] = useState<Side>(initialSide);
  const [orderType, setOrderType] = useState("MARKET");
  const [lots, setLots] = useState("1");
  const [price, setPrice] = useState(String(script.ltp));
  const [client, setClient] = useState("");

  const ltp = quote?.ltp ?? script.ltp;
  const bid = quote?.bid ?? ltp * 0.9998;
  const ask = quote?.ask ?? ltp * 1.0002;
  const high = quote?.high ?? ltp * 1.011;
  const low = quote?.low ?? ltp * 0.988;
  const qty = (Number(lots) || 0) * script.lotSize;
  const execPrice = orderType === "MARKET" ? (side === "BUY" ? ask : bid) : Number(price) || 0;

  function submit() {
    toast({
      title: `${side === "BUY" ? "Buy" : "Sell"} order placed`,
      description: `${script.symbol} · ${lots} lot (${qty} qty) @ ${formatAmount(execPrice)}`,
    });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          {script.symbol}
          <span className="text-sm font-normal text-muted">
            {script.segment} · {script.expiry}
          </span>
        </span>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={side === "BUY" ? "success" : "danger"} onClick={submit}>
            {side === "BUY" ? "Place Buy Order" : "Place Sell Order"}
          </Button>
        </>
      }
    >
      <div className="mb-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {[
          { label: "Bid", value: formatAmount(bid), className: "text-danger" },
          { label: "Ask", value: formatAmount(ask), className: "text-success" },
          { label: "LTP", value: formatAmount(ltp) },
          { label: "Change", value: formatPercent(script.change), className: pnlClass(script.change) },
          { label: "High", value: formatAmount(high) },
          { label: "Low", value: formatAmount(low) },
        ].map((t) => (
          <div key={t.label} className="rounded-lg bg-subtle px-3 py-2">
            <p className="text-[11px] uppercase tracking-wide text-muted">{t.label}</p>
            <p className={cn("text-sm font-semibold tabular-nums text-fg", t.className)}>{t.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <SegmentedControl
          className="sm:w-56"
          options={[
            { value: "BUY", label: "Buy" },
            { value: "SELL", label: "Sell" },
          ]}
          value={side}
          onChange={(v) => setSide(v as Side)}
          tones={{ BUY: "success", SELL: "danger" }}
        />
        <SegmentedControl
          className="sm:w-56"
          options={[
            { value: "MARKET", label: "Market" },
            { value: "LIMIT", label: "Limit" },
          ]}
          value={orderType}
          onChange={setOrderType}
        />
      </div>

      <FormGrid cols={2}>
        <Field label="Client" required>
          <Select options={clientOptions} placeholder="Select client" value={client} onChange={setClient} />
        </Field>
        <Field label="Lots" hint={`Lot size ${script.lotSize} · Qty ${qty}`}>
          <Input type="number" min={1} value={lots} onChange={(e) => setLots(e.target.value)} />
        </Field>
        <Field label="Price" hint={orderType === "MARKET" ? "Executes at market price" : undefined}>
          <Input
            type="number"
            step="0.05"
            value={orderType === "MARKET" ? execPrice.toFixed(2) : price}
            disabled={orderType === "MARKET"}
            onChange={(e) => setPrice(e.target.value)}
          />
        </Field>
        <Field label="Order value">
          <Input value={formatAmount(qty * execPrice)} readOnly className="bg-subtle font-medium" />
        </Field>
      </FormGrid>
    </Modal>
  );
}
