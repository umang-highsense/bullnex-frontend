"use client";

import { ArrowDownLeft, ArrowUpRight, FilePlus2, Plus, Trash2 } from "lucide-react";
import { Badge, ButtonLink, formatDate, StatusBadge, TotalsRow, type BadgeTone, type Column } from "@/components/ui";
import { Amount, DateTimeCell, PersonCell, sum } from "@/components/features/reports/report-kit";
import { clientCodeFilter, clientFilter, dateRangeFilter, matchesClient } from "@/components/features/reports/filter-presets";
import { fv, inRange, ReportScreen, type FilterDef } from "@/components/features/reports/report-screen";
import { ledgerLogs, type LedgerLog } from "@/lib/mock/logs";
import { formatAmount } from "@/lib/utils";

const logTone: Record<LedgerLog["logType"], BadgeTone> = { Created: "success", Updated: "warning", Deleted: "danger" };
const signed = (r: LedgerLog) => (r.entry === "Receive" ? r.amount : -r.amount);

const filters: FilterDef[] = [
  { kind: "segmented", key: "type", label: "Type", options: ["All", "Cash", "Deposit"], defaultValue: "All" },
  clientFilter,
  dateRangeFilter(),
  clientCodeFilter,
];

const columns: Column<LedgerLog>[] = [
  { key: "client", header: "Client", sortable: true, cell: (r) => <PersonCell code={r.client} /> },
  { key: "type", header: "Type", cell: (r) => <Badge>{r.type}</Badge> },
  { key: "voucher", header: "Code", cell: (r) => <span className="font-mono text-xs">{r.voucher}</span> },
  { key: "date", header: "Date", sortable: true, cell: (r) => formatDate(r.date) },
  { key: "entry", header: "Entry", cell: (r) => <StatusBadge status={r.entry === "Receive" ? "Cr" : "Dr"} /> },
  { key: "amount", header: "Amount", align: "right", sortable: true, accessor: signed, cell: (r) => <Amount value={r.amount} tone={r.entry === "Receive" ? "cr" : "dr"} /> },
  { key: "remark", header: "Remark", cell: (r) => <span className="text-muted">{r.remark}</span> },
  { key: "logType", header: "Log Type", cell: (r) => <Badge tone={logTone[r.logType]} dot>{r.logType}</Badge> },
  { key: "actionBy", header: "Action By", cell: (r) => <span className="text-muted">{r.actionBy}</span> },
  { key: "ip", header: "User IP", cell: (r) => <span className="font-mono text-xs text-muted">{r.ip}</span> },
  { key: "time", header: "O. Time", sortable: true, cell: (r) => <DateTimeCell value={r.time} /> },
];

export function LedgerLogView() {
  return (
    <ReportScreen
      title="Ledger Log"
      description="Audit trail of cash and deposit ledger entries – created, edited or deleted."
      section="Log"
      data={ledgerLogs}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterFn={(r, v) => {
        const type = fv.str(v, "type");
        return (type === "All" || r.type === type) && inRange(r.date, fv.range(v, "dates")) && matchesClient(r.client, v);
      }}
      headerActions={
        <ButtonLink href="/cash-and-deposit-entry" variant="secondary">
          <Plus />
          Add Entry
        </ButtonLink>
      }
      tabs={[
        { value: "all", label: "All" },
        { value: "created", label: "Created", predicate: (r) => r.logType === "Created" },
        { value: "updated", label: "Updated", predicate: (r) => r.logType === "Updated" },
        { value: "deleted", label: "Deleted", predicate: (r) => r.logType === "Deleted" },
      ]}
      stats={(rows) => [
        { label: "Received (Cr)", value: formatAmount(sum(rows.filter((r) => r.entry === "Receive"), (r) => r.amount)), icon: <ArrowDownLeft />, tone: "success" },
        { label: "Paid (Dr)", value: formatAmount(sum(rows.filter((r) => r.entry === "Payment"), (r) => r.amount)), icon: <ArrowUpRight />, tone: "danger" },
        { label: "Entries Logged", value: String(rows.length), icon: <FilePlus2 />, tone: "info" },
        { label: "Deleted Entries", value: String(rows.filter((r) => r.logType === "Deleted").length), icon: <Trash2 />, tone: "warning" },
      ]}
      searchPlaceholder="Search client, code, remark..."
      footer={(rows) => (
        <TotalsRow
          aligns={["left", "left", "left", "left", "left", "right"]}
          cells={[`Net (${rows.length})`, "", "", "", "", <Amount key="n" value={sum(rows, signed)} tone="signed" />]}
        />
      )}
    />
  );
}
