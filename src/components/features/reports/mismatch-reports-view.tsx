"use client";

import { AlertTriangle, CheckCircle2, Sigma, Users } from "lucide-react";
import { Badge, TotalsRow, type Column } from "@/components/ui";
import { personName } from "@/lib/mock/finance";
import { mismatchDiff, mismatchRows, mismatchTotal, type MismatchRow } from "@/lib/mock/reports";
import { cn, formatAmount } from "@/lib/utils";
import { clientCodeFilter, masterFilter, matchesClient, valanFilter } from "./filter-presets";
import { Amount, PersonCell, sum } from "./report-kit";
import { fv, ReportScreen, type FilterDef } from "./report-screen";

const filters: FilterDef[] = [valanFilter, masterFilter, clientCodeFilter];
const isMismatch = (r: MismatchRow) => mismatchDiff(r) !== 0;

const flag = (on: boolean, tone: "danger" | "info") =>
  cn("rounded-md px-1.5 py-0.5", on && (tone === "danger" ? "bg-danger-soft" : "bg-info-soft"));

const columns: Column<MismatchRow>[] = [
  { key: "code", header: "User", sortable: true, accessor: (r) => `${r.code} ${personName(r.code)}`, cell: (r) => <PersonCell code={r.code} /> },
  { key: "backEntry", header: "Back Entry", align: "right", sortable: true, cell: (r) => <span className={flag(r.backEntry < 0, "danger")}><Amount value={r.backEntry} tone="signed" /></span> },
  { key: "oldBalance", header: "Old Balance", align: "right", sortable: true, cell: (r) => <Amount value={r.oldBalance} tone="signed" /> },
  { key: "entry", header: "Entry", align: "right", sortable: true, cell: (r) => <Amount value={r.entry} tone="signed" /> },
  { key: "week", header: "Week", align: "right", sortable: true, cell: (r) => <span className={flag(r.week < 0, "danger")}><Amount value={r.week} tone="signed" /></span> },
  { key: "jv", header: "JV", align: "right", sortable: true, cell: (r) => <Amount value={r.jv} tone="signed" /> },
  { key: "total", header: "Total", align: "right", sortable: true, accessor: mismatchTotal, cell: (r) => <span className={cn("font-medium", flag(mismatchTotal(r) < 0, "info"))}><Amount value={mismatchTotal(r)} tone="signed" /></span> },
  { key: "newTrialBalance", header: "New Trial Balance", align: "right", sortable: true, cell: (r) => <Amount value={r.newTrialBalance} tone="signed" /> },
  {
    key: "mismatch",
    header: "Mismatch",
    align: "right",
    sortable: true,
    accessor: mismatchDiff,
    cell: (r) =>
      isMismatch(r) ? (
        <Badge tone="warning" dot>
          {formatAmount(mismatchDiff(r))}
        </Badge>
      ) : (
        <Badge tone="success">Matched</Badge>
      ),
  },
];

export function MismatchReportsView() {
  return (
    <ReportScreen
      title="Mismatch Reports"
      description="Old balance + entries + week + JV compared with the new trial balance."
      section="Reports"
      data={mismatchRows}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterCols={3}
      filterFn={(r, v) => {
        const valan = fv.str(v, "valan");
        return (!valan || r.valan === valan) && matchesClient(r.code, v);
      }}
      selectable
      tabs={[
        { value: "all", label: "All" },
        { value: "mismatch", label: "Mismatched", predicate: isMismatch },
        { value: "matched", label: "Matched", predicate: (r) => !isMismatch(r) },
      ]}
      stats={(rows) => {
        const bad = rows.filter(isMismatch);
        return [
          { label: "Users Checked", value: String(rows.length), icon: <Users />, tone: "info" },
          { label: "Mismatched", value: String(bad.length), icon: <AlertTriangle />, tone: "warning" },
          { label: "Matched", value: String(rows.length - bad.length), icon: <CheckCircle2 />, tone: "success" },
          { label: "Total Difference", value: formatAmount(sum(bad, mismatchDiff)), icon: <Sigma />, tone: "danger" },
        ];
      }}
      searchPlaceholder="Search user..."
      footer={(rows) => (
        <TotalsRow
          leadingEmpty={1}
          aligns={["left", "right", "right", "right", "right", "right", "right", "right", "right"]}
          cells={[
            `Total (${rows.length})`,
            <Amount key="be" value={sum(rows, (r) => r.backEntry)} tone="signed" />,
            <Amount key="ob" value={sum(rows, (r) => r.oldBalance)} tone="signed" />,
            <Amount key="en" value={sum(rows, (r) => r.entry)} tone="signed" />,
            <Amount key="wk" value={sum(rows, (r) => r.week)} tone="signed" />,
            <Amount key="jv" value={sum(rows, (r) => r.jv)} tone="signed" />,
            <Amount key="tt" value={sum(rows, mismatchTotal)} tone="signed" />,
            <Amount key="nt" value={sum(rows, (r) => r.newTrialBalance)} tone="signed" />,
            <Amount key="mm" value={sum(rows, mismatchDiff)} tone="signed" />,
          ]}
        />
      )}
    />
  );
}
