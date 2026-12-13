"use client";

import { Gauge, IndianRupee, TrendingDown, Zap } from "lucide-react";
import { Badge, StatusBadge, TotalsRow, type Column } from "@/components/ui";
import { Amount, DateTimeCell, PersonCell, sum } from "@/components/features/reports/report-kit";
import { clientCodeFilter, clientFilter, matchesClient } from "@/components/features/reports/filter-presets";
import { fv, ReportScreen, type FilterDef } from "@/components/features/reports/report-screen";
import { autoSquareOffs, type AutoSquareOff } from "@/lib/mock/logs";
import { formatAmount } from "@/lib/utils";

const filters: FilterDef[] = [
  clientFilter,
  { kind: "date", key: "date", label: "Date" },
  clientCodeFilter,
];

const columns: Column<AutoSquareOff>[] = [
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
  { key: "qty", header: "Qty", align: "right", sortable: true, cell: (r) => r.qty.toLocaleString("en-IN") },
  { key: "price", header: "Price", align: "right", sortable: true, cell: (r) => formatAmount(r.price) },
  { key: "amount", header: "Amount", align: "right", sortable: true, cell: (r) => <Amount value={r.amount} /> },
  { key: "m2m", header: "M2M Loss", align: "right", sortable: true, cell: (r) => <Amount value={r.m2m} tone="signed" /> },
  {
    key: "marginUsed",
    header: "Margin Used",
    align: "center",
    sortable: true,
    cell: (r) => <Badge tone={r.marginUsed >= 95 ? "danger" : "warning"}>{r.marginUsed.toFixed(2)}%</Badge>,
  },
  { key: "time", header: "O. Time", sortable: true, cell: (r) => <DateTimeCell value={r.time} /> },
];

export function AutoSquareOffView() {
  return (
    <ReportScreen
      title="Auto Square Off List"
      description="Positions the system closed automatically when margin usage crossed the limit."
      section="Log"
      data={autoSquareOffs}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterCols={3}
      filterFn={(r, v) => {
        const date = fv.str(v, "date");
        return (!date || r.date === date) && matchesClient(r.client, v);
      }}
      stats={(rows) => [
        { label: "Square Offs", value: String(rows.length), icon: <Zap />, tone: "warning" },
        { label: "Amount Closed", value: formatAmount(sum(rows, (r) => r.amount)), icon: <IndianRupee />, tone: "primary" },
        { label: "Total M2M Loss", value: formatAmount(sum(rows, (r) => r.m2m)), icon: <TrendingDown />, tone: "danger" },
        {
          label: "Avg Margin Used",
          value: `${rows.length ? (sum(rows, (r) => r.marginUsed) / rows.length).toFixed(2) : "0.00"}%`,
          icon: <Gauge />,
          tone: "info",
        },
      ]}
      searchPlaceholder="Search client, symbol..."
      footer={(rows) => (
        <TotalsRow
          aligns={["left", "left", "center", "right", "right", "right", "right"]}
          cells={[
            `Total (${rows.length})`,
            "",
            "",
            sum(rows, (r) => r.qty).toLocaleString("en-IN"),
            "",
            <Amount key="a" value={sum(rows, (r) => r.amount)} />,
            <Amount key="m" value={sum(rows, (r) => r.m2m)} tone="signed" />,
          ]}
        />
      )}
    />
  );
}
