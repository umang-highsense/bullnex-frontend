"use client";

import { Banknote, Landmark, Scale, TrendingUp } from "lucide-react";
import { formatDate, TotalsRow, type Column } from "@/components/ui";
import { personName } from "@/lib/mock/finance";
import { clientOverallRows, type ClientOverallRow } from "@/lib/mock/reports";
import { formatAmount } from "@/lib/utils";
import { bookFilter, clientCodeFilter, dateRangeFilter, masterFilter, matchesClient } from "./filter-presets";
import { Amount, CrDr, PersonCell, sum } from "./report-kit";
import { fv, ReportScreen, type FilterDef } from "./report-screen";

const balance = (r: ClientOverallRow) => r.cash + r.valan + r.settlement;

const filters: FilterDef[] = [bookFilter, dateRangeFilter("Period"), masterFilter, clientCodeFilter];

const columns: Column<ClientOverallRow>[] = [
  { key: "code", header: "Client", sortable: true, accessor: (r) => `${r.code} ${personName(r.code)}`, cell: (r) => <PersonCell code={r.code} /> },
  { key: "master", header: "Master", sortable: true, accessor: (r) => personName(r.master), cell: (r) => <span className="text-muted">{personName(r.master)}</span> },
  { key: "cash", header: "Cash", align: "right", sortable: true, cell: (r) => <Amount value={r.cash} tone="signed" /> },
  { key: "valan", header: "Valan", align: "right", sortable: true, cell: (r) => <Amount value={r.valan} tone="signed" /> },
  { key: "settlement", header: "Settlement", align: "right", sortable: true, cell: (r) => <Amount value={r.settlement} tone="signed" /> },
  { key: "balance", header: "Balance", align: "right", sortable: true, accessor: balance, cell: (r) => <CrDr value={balance(r)} /> },
];

const signedTile = (n: number) => `${formatAmount(Math.abs(n))} ${n >= 0 ? "Cr" : "Dr"}`;

export function AdminClientOverallView() {
  return (
    <ReportScreen
      title="Admin Side Client Overall Report"
      description="Cash, valan and settlement position of every client in one place."
      section="Reports"
      data={clientOverallRows}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterFn={(r, v) => r.book === fv.str(v, "book") && matchesClient(r.code, v)}
      stats={(rows) => {
        const cash = sum(rows, (r) => r.cash);
        const valan = sum(rows, (r) => r.valan);
        const settle = sum(rows, (r) => r.settlement);
        const net = cash + valan + settle;
        return [
          { label: "Total Cash", value: signedTile(cash), icon: <Banknote />, tone: cash >= 0 ? "success" : "danger" },
          { label: "Total Valan", value: signedTile(valan), icon: <TrendingUp />, tone: valan >= 0 ? "success" : "danger" },
          { label: "Total Settlement", value: signedTile(settle), icon: <Landmark />, tone: settle >= 0 ? "success" : "danger" },
          { label: "Net Balance", value: signedTile(net), icon: <Scale />, tone: net >= 0 ? "success" : "danger", hint: `${rows.length} clients` },
        ];
      }}
      tableTitle={(v) => `${fv.str(v, "book")} book`}
      tableDescription={(_, v) => {
        const d = fv.range(v, "dates");
        return d.from ? `Period ${formatDate(d.from)} – ${formatDate(d.to || d.from)}` : "All dates";
      }}
      searchPlaceholder="Search client, master..."
      footer={(rows) => (
        <TotalsRow
          aligns={["left", "left", "right", "right", "right", "right"]}
          cells={[
            `Total (${rows.length})`,
            "",
            <Amount key="c" value={sum(rows, (r) => r.cash)} tone="signed" />,
            <Amount key="v" value={sum(rows, (r) => r.valan)} tone="signed" />,
            <Amount key="s" value={sum(rows, (r) => r.settlement)} tone="signed" />,
            <CrDr key="b" value={sum(rows, balance)} />,
          ]}
        />
      )}
    />
  );
}
