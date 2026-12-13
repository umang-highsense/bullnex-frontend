"use client";

import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Users } from "lucide-react";
import { Badge, TotalsRow, type Column } from "@/components/ui";
import { trialBalanceRows, type TrialBalanceRow } from "@/lib/mock/reports";
import { formatAmount } from "@/lib/utils";
import { clientCodeFilter, dateRangeFilter } from "./filter-presets";
import { Amount, PersonCell, sum } from "./report-kit";
import { fv, matches, ReportScreen, type FilterDef } from "./report-screen";

const GROUPS = ["Client", "Master", "Broker", "System"];
const groupTone = { Client: "primary", Master: "info", Broker: "warning", System: "neutral" } as const;

const filters: FilterDef[] = [
  dateRangeFilter("As on period"),
  { kind: "multi", key: "group", label: "Account Group", options: GROUPS, placeholder: "All groups" },
  clientCodeFilter,
];

const columns: Column<TrialBalanceRow>[] = [
  { key: "code", header: "Account", sortable: true, accessor: (r) => `${r.code} ${r.name}`, cell: (r) => <PersonCell code={r.code} name={r.name} /> },
  { key: "group", header: "Group", sortable: true, cell: (r) => <Badge tone={groupTone[r.group]}>{r.group}</Badge> },
  { key: "debit", header: "Debit (Dr)", align: "right", sortable: true, cell: (r) => <Amount value={r.debit} tone="dr" /> },
  { key: "credit", header: "Credit (Cr)", align: "right", sortable: true, cell: (r) => <Amount value={r.credit} tone="cr" /> },
];

export function TrialBalanceView() {
  return (
    <ReportScreen
      title="Trial Balance Reports"
      description="Closing balance of every account in debit or credit; both sides must match."
      section="Reports"
      data={trialBalanceRows}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterCols={3}
      filterFn={(r, v) => {
        const groups = fv.arr(v, "group");
        return (groups.length === 0 || groups.includes(r.group)) && matches(fv.str(v, "q"), r.code, r.name);
      }}
      selectable
      tabs={[
        { value: "all", label: "All accounts" },
        { value: "dr", label: "Debit", predicate: (r) => r.debit > 0 },
        { value: "cr", label: "Credit", predicate: (r) => r.credit > 0 },
      ]}
      stats={(rows) => {
        const dr = sum(rows, (r) => r.debit);
        const cr = sum(rows, (r) => r.credit);
        const diff = Math.round((cr - dr) * 100) / 100;
        return [
          { label: "Total Debit", value: formatAmount(dr), icon: <ArrowUpRight />, tone: "danger" },
          { label: "Total Credit", value: formatAmount(cr), icon: <ArrowDownLeft />, tone: "success" },
          {
            label: "Difference",
            value: formatAmount(Math.abs(diff)),
            icon: <CheckCircle2 />,
            tone: diff === 0 ? "success" : "warning",
            change: { value: diff === 0 ? "Balanced" : "Not balanced (filtered view)", tone: diff === 0 ? "success" : "danger" },
          },
          { label: "Accounts", value: String(rows.length), icon: <Users />, tone: "info" },
        ];
      }}
      searchPlaceholder="Search account..."
      footer={(rows) => (
        <TotalsRow
          leadingEmpty={1}
          aligns={["left", "left", "right", "right"]}
          cells={[
            `Total (${rows.length})`,
            "",
            <Amount key="d" value={sum(rows, (r) => r.debit)} tone="dr" />,
            <Amount key="c" value={sum(rows, (r) => r.credit)} tone="cr" />,
          ]}
        />
      )}
    />
  );
}
