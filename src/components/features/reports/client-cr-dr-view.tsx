"use client";

import { ArrowDownLeft, ArrowUpRight, Scale, Users } from "lucide-react";
import { Badge, StatusBadge, TotalsRow, type Column } from "@/components/ui";
import { personName } from "@/lib/mock/finance";
import { clientCrDrRows, type ClientCrDrRow } from "@/lib/mock/reports";
import { formatAmount } from "@/lib/utils";
import { clientCodeFilter, dateRangeFilter, masterFilter, matchesClient } from "./filter-presets";
import { Amount, CrDr, PersonCell, sum } from "./report-kit";
import { fv, ReportScreen, type FilterDef } from "./report-screen";

const bal = (r: ClientCrDrRow) => r.credit - r.debit;

const filters: FilterDef[] = [
  { kind: "segmented", key: "book", label: "Type", options: ["Cash", "Valan"], defaultValue: "Cash" },
  {
    kind: "segmented",
    key: "market",
    label: "Valan Type",
    options: ["All", "MCX", "NSE"],
    defaultValue: "All",
    visibleWhen: (v) => v.book === "Valan",
  },
  dateRangeFilter(),
  masterFilter,
  clientCodeFilter,
];

const columns: Column<ClientCrDrRow>[] = [
  { key: "code", header: "Client", sortable: true, accessor: (r) => `${r.code} ${personName(r.code)}`, cell: (r) => <PersonCell code={r.code} /> },
  { key: "master", header: "Master", accessor: (r) => personName(r.master), cell: (r) => <span className="text-muted">{personName(r.master)}</span> },
  { key: "market", header: "Market", cell: (r) => <Badge tone="neutral">{r.market}</Badge> },
  { key: "credit", header: "Credit", align: "right", sortable: true, cell: (r) => <Amount value={r.credit} tone="cr" /> },
  { key: "debit", header: "Debit", align: "right", sortable: true, cell: (r) => <Amount value={r.debit} tone="dr" /> },
  { key: "balance", header: "Balance", align: "right", sortable: true, accessor: bal, cell: (r) => <CrDr value={bal(r)} /> },
  { key: "side", header: "Side", align: "center", accessor: (r) => (bal(r) >= 0 ? "Cr" : "Dr"), cell: (r) => <StatusBadge status={bal(r) >= 0 ? "Cr" : "Dr"} /> },
];

export function ClientCrDrView() {
  return (
    <ReportScreen
      title="Client Cr Dr Reports"
      description="Which clients are in credit and which owe money, by cash or valan."
      section="Reports"
      data={clientCrDrRows}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterCols={3}
      filterFn={(r, v) => {
        const book = fv.str(v, "book");
        const market = fv.str(v, "market");
        return r.book === book && (book === "Cash" || market === "All" || r.market === market) && matchesClient(r.code, v);
      }}
      selectable
      tabs={[
        { value: "all", label: "All" },
        { value: "cr", label: "Credit (Cr)", predicate: (r) => bal(r) >= 0 },
        { value: "dr", label: "Debit (Dr)", predicate: (r) => bal(r) < 0 },
      ]}
      stats={(rows) => {
        const crRows = rows.filter((r) => bal(r) >= 0);
        const drRows = rows.filter((r) => bal(r) < 0);
        const net = sum(rows, bal);
        return [
          { label: "Clients in Credit", value: formatAmount(sum(crRows, bal)), icon: <ArrowDownLeft />, tone: "success", hint: `${crRows.length} clients` },
          { label: "Clients in Debit", value: formatAmount(-sum(drRows, bal)), icon: <ArrowUpRight />, tone: "danger", hint: `${drRows.length} clients` },
          { label: "Net Position", value: `${formatAmount(Math.abs(net))} ${net >= 0 ? "Cr" : "Dr"}`, icon: <Scale />, tone: net >= 0 ? "success" : "danger" },
          { label: "Total Clients", value: String(rows.length), icon: <Users />, tone: "info" },
        ];
      }}
      searchPlaceholder="Search client..."
      footer={(rows) => (
        <TotalsRow
          leadingEmpty={1}
          aligns={["left", "left", "left", "right", "right", "right", "center"]}
          cells={[
            `Total (${rows.length})`,
            "",
            "",
            <Amount key="c" value={sum(rows, (r) => r.credit)} tone="cr" />,
            <Amount key="d" value={sum(rows, (r) => r.debit)} tone="dr" />,
            <CrDr key="b" value={sum(rows, bal)} />,
            "",
          ]}
        />
      )}
    />
  );
}
