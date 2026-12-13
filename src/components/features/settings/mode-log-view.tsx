"use client";

import { Badge, StatusBadge, formatDate, type Column } from "@/components/ui";
import { scriptOptionsFor, clientSelectOptions, MARKET_OPTIONS, modeLogs, type FormValues, type ModeLog } from "@/lib/mock/settings";
import { formatAmount } from "@/lib/utils";
import type { FieldDef } from "./form-fields";
import { SettingsListView } from "./settings-list-view";

const filters: FieldDef[] = [
  { name: "market", label: "Market", type: "select", options: MARKET_OPTIONS, placeholder: "All markets", resets: ["script"] },
  {
    name: "script",
    label: "Script Name",
    type: "select",
    options: (v) => scriptOptionsFor(typeof v.market === "string" ? v.market : ""),
    placeholder: "All scripts",
  },
  { name: "client", label: "Client", type: "select", options: clientSelectOptions, placeholder: "All clients" },
  { name: "dates", label: "Date Range", type: "daterange", placeholder: "Any date" },
];

const match = (r: ModeLog, f: FormValues) => {
  const [from, to] = Array.isArray(f.dates) ? f.dates : ["", ""];
  const day = r.orderTime.slice(0, 10);
  return (
    (!f.market || r.market === f.market) &&
    (!f.script || r.symbol === f.script) &&
    (!f.client || r.client === f.client) &&
    (!from || day >= from) &&
    (!to || day <= to)
  );
};

const time = (iso: string) => `${formatDate(iso.slice(0, 10))}, ${iso.slice(11, 19)}`;

const columns: Column<ModeLog>[] = [
  { key: "action", header: "Action", sortable: true, cell: (r) => <StatusBadge status={r.action} /> },
  {
    key: "client",
    header: "Client",
    sortable: true,
    accessor: (r) => `${r.client} ${r.clientName}`,
    cell: (r) => (
      <div>
        <p className="font-medium text-fg">{r.clientName}</p>
        <p className="text-xs text-muted">{r.client}</p>
      </div>
    ),
  },
  {
    key: "symbol",
    header: "Symbol",
    sortable: true,
    cell: (r) => (
      <div>
        <p className="font-medium text-fg">{r.symbol}</p>
        <p className="text-xs text-muted">{r.market}</p>
      </div>
    ),
  },
  { key: "type", header: "Type", sortable: true },
  { key: "mode", header: "Mode", sortable: true, cell: (r) => <Badge tone={r.mode === "PRO" ? "warning" : "info"}>{r.mode}</Badge> },
  { key: "lot", header: "Lot", align: "right", sortable: true, className: "tabular-nums" },
  { key: "qty", header: "Qty", align: "right", sortable: true, className: "tabular-nums", cell: (r) => formatAmount(r.qty) },
  {
    key: "orderPrice",
    header: "Order Price",
    align: "right",
    sortable: true,
    className: "tabular-nums",
    cell: (r) => formatAmount(r.orderPrice),
  },
  {
    key: "message",
    header: "Message",
    cell: (r) => <span className={r.message.startsWith("Order rejected") ? "text-danger" : "text-muted"}>{r.message}</span>,
  },
  { key: "userIp", header: "User IP", className: "tabular-nums text-muted" },
  { key: "orderTime", header: "O.Time", sortable: true, className: "whitespace-nowrap tabular-nums", cell: (r) => time(r.orderTime) },
];

export function ModeLogView() {
  return (
    <SettingsListView
      section="Log"
      title="Mode Log"
      description="Orders with the NORMAL / PRO mode they were placed in."
      filters={filters}
      filterCols={4}
      match={match}
      rows={modeLogs}
      columns={columns}
      rowKey={(r) => r.id}
      tableTitle="Mode log"
      exportName="mode-log"
      exportRow={(r) => ({
        Action: r.action,
        Client: `${r.client} ${r.clientName}`,
        Market: r.market,
        Symbol: r.symbol,
        Type: r.type,
        Mode: r.mode,
        Lot: r.lot,
        Qty: r.qty,
        "Order Price": r.orderPrice,
        Message: r.message,
        "User IP": r.userIp,
        "O.Time": time(r.orderTime),
      })}
    />
  );
}
