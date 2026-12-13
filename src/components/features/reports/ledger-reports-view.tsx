"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, FileText, Scale } from "lucide-react";
import { Button, DataTable, formatDate, KeyValue, Modal, Tooltip, TotalsRow, type Column } from "@/components/ui";
import { personLabel, personName } from "@/lib/mock/finance";
import { ledgerReportRows, ledgerStatement, type LedgerLine, type LedgerReportRow } from "@/lib/mock/reports";
import { formatAmount } from "@/lib/utils";
import { bookFilter, clientCodeFilter, dateRangeFilter, masterFilter, matchesClient } from "./filter-presets";
import { Amount, CrDr, ExportMenu, PersonCell, sum } from "./report-kit";
import { fv, ReportScreen, type FilterDef } from "./report-screen";

const closing = (r: LedgerReportRow) => r.opening + r.credit - r.debit;
const filters: FilterDef[] = [bookFilter, dateRangeFilter(), masterFilter, clientCodeFilter];
const crDrText = (n: number) => `${formatAmount(Math.abs(n))} ${n >= 0 ? "Cr" : "Dr"}`;

const statementColumns: Column<LedgerLine & { balance: number }>[] = [
  { key: "date", header: "Date", cell: (l) => formatDate(l.date) },
  { key: "particulars", header: "Particulars" },
  { key: "debit", header: "Debit", align: "right", cell: (l) => <Amount value={l.debit} tone="dr" /> },
  { key: "credit", header: "Credit", align: "right", cell: (l) => <Amount value={l.credit} tone="cr" /> },
  { key: "balance", header: "Balance", align: "right", cell: (l) => <CrDr value={l.balance} /> },
];

export function LedgerReportsView() {
  const [statement, setStatement] = useState<LedgerReportRow | null>(null);

  const columns: Column<LedgerReportRow>[] = [
    { key: "code", header: "Client", sortable: true, accessor: (r) => `${r.code} ${personName(r.code)}`, cell: (r) => <PersonCell code={r.code} /> },
    { key: "master", header: "Master", accessor: (r) => personName(r.master), cell: (r) => <span className="text-muted">{personName(r.master)}</span> },
    { key: "opening", header: "Opening", align: "right", sortable: true, cell: (r) => <CrDr value={r.opening} /> },
    { key: "debit", header: "Debit", align: "right", sortable: true, cell: (r) => <Amount value={r.debit} tone="dr" /> },
    { key: "credit", header: "Credit", align: "right", sortable: true, cell: (r) => <Amount value={r.credit} tone="cr" /> },
    { key: "closing", header: "Closing Balance", align: "right", sortable: true, accessor: closing, cell: (r) => <CrDr value={closing(r)} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <Tooltip content="View statement">
          <Button variant="ghost" size="icon-sm" aria-label={`View statement of ${r.code}`} onClick={() => setStatement(r)}>
            <FileText />
          </Button>
        </Tooltip>
      ),
    },
  ];

  const lines = statement
    ? ledgerStatement(statement).reduce<(LedgerLine & { balance: number })[]>((acc, l) => {
        const prev = acc.length ? acc[acc.length - 1].balance : statement.opening;
        acc.push({ ...l, balance: prev + l.credit - l.debit });
        return acc;
      }, [])
    : [];

  return (
    <ReportScreen
      title="Ledger Reports"
      description="Opening, debit, credit and closing balance per client ledger."
      section="Reports"
      data={ledgerReportRows}
      rowKey={(r) => r.id}
      columns={columns}
      filters={filters}
      filterFn={(r, v) => r.book === fv.str(v, "book") && matchesClient(r.code, v)}
      selectable
      stats={(rows) => {
        const dr = sum(rows, (r) => r.debit);
        const cr = sum(rows, (r) => r.credit);
        const net = sum(rows, closing);
        return [
          { label: "Total Debit", value: formatAmount(dr), icon: <ArrowUpRight />, tone: "danger" },
          { label: "Total Credit", value: formatAmount(cr), icon: <ArrowDownLeft />, tone: "success" },
          { label: "Net Closing", value: crDrText(net), icon: <Scale />, tone: net >= 0 ? "success" : "danger" },
          { label: "Ledgers", value: String(rows.length), icon: <FileText />, tone: "info", hint: "clients in report" },
        ];
      }}
      tableTitle={(v) => `${fv.str(v, "book")} ledger`}
      searchPlaceholder="Search client..."
      footer={(rows) => (
        <TotalsRow
          leadingEmpty={1}
          aligns={["left", "left", "right", "right", "right", "right", "right"]}
          cells={[
            `Total (${rows.length})`,
            "",
            <CrDr key="o" value={sum(rows, (r) => r.opening)} />,
            <Amount key="d" value={sum(rows, (r) => r.debit)} tone="dr" />,
            <Amount key="c" value={sum(rows, (r) => r.credit)} tone="cr" />,
            <CrDr key="b" value={sum(rows, closing)} />,
            "",
          ]}
        />
      )}
    >
      <Modal
        open={!!statement}
        onClose={() => setStatement(null)}
        size="xl"
        title="Ledger statement"
        description={statement ? `${personLabel(statement.code)} · ${statement.book} book` : undefined}
        footer={
          <>
            {statement && <ExportMenu title={`Statement ${statement.code}`} count={lines.length} />}
            <Button onClick={() => setStatement(null)}>Close</Button>
          </>
        }
      >
        {statement && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-x-6 rounded-xl border border-line bg-subtle/50 px-4 py-2 sm:grid-cols-2">
              <KeyValue label="Opening balance" value={<CrDr value={statement.opening} />} />
              <KeyValue label="Closing balance" value={<CrDr value={closing(statement)} />} />
            </div>
            <DataTable
              bare
              searchable={false}
              pageSize={false}
              columns={statementColumns}
              data={lines}
              rowKey={(_, i) => i}
              footer={(rows) => (
                <TotalsRow
                  aligns={["left", "left", "right", "right", "right"]}
                  cells={[
                    "Total",
                    "",
                    <Amount key="d" value={sum(rows, (l) => l.debit)} tone="dr" />,
                    <Amount key="c" value={sum(rows, (l) => l.credit)} tone="cr" />,
                    <CrDr key="b" value={closing(statement)} />,
                  ]}
                />
              )}
            />
          </div>
        )}
      </Modal>
    </ReportScreen>
  );
}
