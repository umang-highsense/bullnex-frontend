"use client";

import { AlertOctagon, Ban, ShieldAlert, Users } from "lucide-react";
import { Badge, StatusBadge, type Column } from "@/components/ui";
import { DateTimeCell, PersonCell } from "@/components/features/reports/report-kit";
import { clientCodeFilter, clientFilter, dateRangeFilter, marketFilter, matchesClient, scriptFilter } from "@/components/features/reports/filter-presets";
import { fv, inRange, ReportScreen, type FilterDef } from "@/components/features/reports/report-screen";
import { REJECTION_REASONS, rejectionLogs, type RejectionLog } from "@/lib/mock/logs";
import { formatAmount } from "@/lib/utils";

const filters: FilterDef[] = [
  marketFilter,
  scriptFilter,
  clientFilter,
  dateRangeFilter(),
  { kind: "select", key: "reason", label: "Reason", options: REJECTION_REASONS, placeholder: "All reasons" },
  clientCodeFilter,
];

const columns: Column<RejectionLog>[] = [
  { key: "action", header: "Action", cell: (r) => <Badge tone={r.action === "Place" ? "info" : "warning"}>{r.action}</Badge> },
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
  { key: "side", header: "Type", align: "center", cell: (r) => <StatusBadge status={r.side} /> },
  { key: "lot", header: "Lot", align: "right", sortable: true },
  { key: "qty", header: "Qty", align: "right", sortable: true, cell: (r) => r.qty.toLocaleString("en-IN") },
  { key: "orderPrice", header: "Order Price", align: "right", sortable: true, cell: (r) => formatAmount(r.orderPrice) },
  {
    key: "message",
    header: "Message",
    sortable: true,
    cell: (r) => (
      <span className="inline-flex items-center gap-1.5 text-danger">
        <Ban className="size-3.5" aria-hidden />
        {r.message}
      </span>
    ),
  },
  { key: "ip", header: "User IP", cell: (r) => <span className="font-mono text-xs text-muted">{r.ip}</span> },
  { key: "time", header: "O. Time", sortable: true, cell: (r) => <DateTimeCell value={r.time} /> },
];

function topReason(rows: RejectionLog[]) {
  const counts = new Map<string, number>();
  rows.forEach((r) => counts.set(r.message, (counts.get(r.message) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
}

export function RejectionLogsView() {
  return (
    <ReportScreen
      title="Rejection Logs"
      description="Orders the system refused, and why."
      section="Log"
      data={rejectionLogs}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterCols={3}
      filterFn={(r, v) => {
        const market = fv.arr(v, "market");
        const script = fv.str(v, "script");
        const reason = fv.str(v, "reason");
        return (
          (market.length === 0 || market.includes(r.segment)) &&
          (!script || r.symbol === script) &&
          (!reason || r.message === reason) &&
          inRange(r.time, fv.range(v, "dates")) &&
          matchesClient(r.client, v)
        );
      }}
      stats={(rows) => {
        const top = topReason(rows);
        return [
          { label: "Rejected Orders", value: String(rows.length), icon: <AlertOctagon />, tone: "danger" },
          { label: "Clients Affected", value: String(new Set(rows.map((r) => r.client)).size), icon: <Users />, tone: "warning" },
          { label: "Margin Rejections", value: String(rows.filter((r) => r.message === "Insufficient margin").length), icon: <ShieldAlert />, tone: "info" },
          { label: "Top Reason", value: top ? String(top[1]) : "0", icon: <Ban />, tone: "primary", hint: top?.[0] ?? "–" },
        ];
      }}
      tabs={[
        { value: "all", label: "All" },
        { value: "place", label: "Place", predicate: (r) => r.action === "Place" },
        { value: "modify", label: "Modify", predicate: (r) => r.action === "Modify" },
      ]}
      searchPlaceholder="Search client, symbol, message..."
    />
  );
}
