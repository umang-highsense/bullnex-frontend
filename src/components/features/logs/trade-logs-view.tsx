"use client";

import { CheckCircle2, ListOrdered, Pencil, Trash2 } from "lucide-react";
import { Badge, StatusBadge, type BadgeTone, type Column } from "@/components/ui";
import { DateTimeCell, PersonCell } from "@/components/features/reports/report-kit";
import { clientCodeFilter, clientFilter, dateRangeFilter, marketFilter, matchesClient, scriptFilter } from "@/components/features/reports/filter-presets";
import { fv, inRange, ReportScreen, type FilterDef, type FilterValues } from "@/components/features/reports/report-screen";
import { tradeLogs, type TradeLog, type TradeLogAction } from "@/lib/mock/logs";
import { formatAmount } from "@/lib/utils";

const actionTone: Record<TradeLogAction, BadgeTone> = { Placed: "info", Updated: "warning", Deleted: "danger", Executed: "success" };

const filters: FilterDef[] = [
  { kind: "checks", key: "actions", label: "Show only", options: ["Updated", "Deleted"] },
  marketFilter,
  scriptFilter,
  clientFilter,
  dateRangeFilter(),
  clientCodeFilter,
];

const columns: Column<TradeLog>[] = [
  { key: "action", header: "Action", sortable: true, cell: (r) => <Badge tone={actionTone[r.action]} dot>{r.action}</Badge> },
  { key: "client", header: "Client", sortable: true, cell: (r) => <PersonCell code={r.client} /> },
  {
    key: "symbol",
    header: "Symbol",
    sortable: true,
    cell: (r) => (
      <div>
        <p className="font-medium text-fg">{r.symbol}</p>
        <p className="text-xs text-muted">{r.segment}</p>
      </div>
    ),
  },
  { key: "side", header: "B/S", align: "center", cell: (r) => <StatusBadge status={r.side} /> },
  { key: "orderType", header: "Order Type" },
  { key: "lot", header: "Lot", align: "right", sortable: true },
  { key: "qty", header: "Qty", align: "right", sortable: true, cell: (r) => r.qty.toLocaleString("en-IN") },
  { key: "orderPrice", header: "Order Price", align: "right", sortable: true, cell: (r) => formatAmount(r.orderPrice) },
  { key: "ltp", header: "LTP", align: "right", cell: (r) => formatAmount(r.ltp) },
  { key: "actionBy", header: "Action By", cell: (r) => <span className="text-muted">{r.actionBy}</span> },
  { key: "ip", header: "User IP", cell: (r) => <span className="font-mono text-xs text-muted">{r.ip}</span> },
  { key: "orderTime", header: "O. Time", sortable: true, cell: (r) => <DateTimeCell value={r.orderTime} /> },
  { key: "executedTime", header: "Executed Time", sortable: true, cell: (r) => <DateTimeCell value={r.executedTime} /> },
];

function filterFn(r: TradeLog, v: FilterValues) {
  const actions = fv.arr(v, "actions");
  const market = fv.arr(v, "market");
  const script = fv.str(v, "script");
  return (
    (actions.length === 0 || actions.includes(r.action)) &&
    (market.length === 0 || market.includes(r.segment)) &&
    (!script || r.symbol === script) &&
    inRange(r.orderTime, fv.range(v, "dates")) &&
    matchesClient(r.client, v)
  );
}

export function TradeLogsView() {
  return (
    <ReportScreen
      title="Trade Logs"
      description="Every order placed, modified, deleted or executed, with who did it and from where."
      section="Log"
      data={tradeLogs}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterCols={3}
      filterFn={filterFn}
      stats={(rows) => [
        { label: "Total Log Entries", value: String(rows.length), icon: <ListOrdered />, tone: "info" },
        { label: "Executed", value: String(rows.filter((r) => r.action === "Executed").length), icon: <CheckCircle2 />, tone: "success" },
        { label: "Updated", value: String(rows.filter((r) => r.action === "Updated").length), icon: <Pencil />, tone: "warning" },
        { label: "Deleted", value: String(rows.filter((r) => r.action === "Deleted").length), icon: <Trash2 />, tone: "danger" },
      ]}
      tabs={[
        { value: "all", label: "All" },
        { value: "buy", label: "Buy", predicate: (r) => r.side === "Buy" },
        { value: "sell", label: "Sell", predicate: (r) => r.side === "Sell" },
      ]}
      searchPlaceholder="Search client, symbol, IP..."
    />
  );
}
