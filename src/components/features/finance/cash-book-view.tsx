"use client";

import { ArrowDownLeft, ArrowUpRight, BookOpen, Plus, Wallet } from "lucide-react";
import { ButtonLink, enterToNextField, formatDate, TotalsRow, type Column } from "@/components/ui";
import { Amount, PersonCell, sum } from "@/components/features/reports/report-kit";
import { bookFilter, clientCodeFilter, clientFilter, dateRangeFilter, matchesClient } from "@/components/features/reports/filter-presets";
import { fv, inRange, ReportScreen, type FilterDef } from "@/components/features/reports/report-screen";
import { CASH_BOOK_OPENING, cashBookEntries, type CashBookEntry, type CashMode } from "@/lib/mock/finance";
import { formatAmount } from "@/lib/utils";

const filters: FilterDef[] = [bookFilter, clientFilter, dateRangeFilter(), clientCodeFilter];
const crDr = (n: number) => `${formatAmount(Math.abs(n))} ${n >= 0 ? "Cr" : "Dr"}`;

const columns: Column<CashBookEntry>[] = [
  { key: "date", header: "Date", sortable: true, cell: (r) => formatDate(r.date) },
  { key: "voucher", header: "Voucher", cell: (r) => <span className="font-mono text-xs">{r.voucher}</span> },
  { key: "account", header: "Account", sortable: true, cell: (r) => <PersonCell code={r.account} /> },
  { key: "particulars", header: "Particulars", cell: (r) => <span className="text-muted">{r.particulars}</span> },
  { key: "receipt", header: "Receipt (Cr)", align: "right", sortable: true, cell: (r) => <Amount value={r.receipt} tone="cr" /> },
  { key: "payment", header: "Payment (Dr)", align: "right", sortable: true, cell: (r) => <Amount value={r.payment} tone="dr" /> },
];

export function CashBookView() {
  return (
    <div onKeyDown={enterToNextField}>
      <ReportScreen
        title="Cash Book"
        description="Day-wise receipts and payments for the cash, deposit and settlement books."
        section="Financials"
        data={cashBookEntries}
        rowKey={(r) => r.id}
        columns={columns}
        filters={filters}
        filterFn={(r, v) => r.mode === fv.str(v, "book") && inRange(r.date, fv.range(v, "dates")) && matchesClient(r.account, v)}
        headerActions={
          <ButtonLink href="/cash-and-deposit-entry">
            <Plus />
            New Entry
          </ButtonLink>
        }
        tabs={[
          { value: "all", label: "All" },
          { value: "receipts", label: "Receipts", predicate: (r) => r.receipt > 0 },
          { value: "payments", label: "Payments", predicate: (r) => r.payment > 0 },
        ]}
        stats={(rows, v) => {
          const opening = CASH_BOOK_OPENING[(fv.str(v, "book") || "Cash") as CashMode];
          const rec = sum(rows, (r) => r.receipt);
          const pay = sum(rows, (r) => r.payment);
          const close = opening + rec - pay;
          return [
            { label: "Opening Balance", value: crDr(opening), icon: <BookOpen />, tone: "info" },
            { label: "Total Receipts", value: formatAmount(rec), icon: <ArrowDownLeft />, tone: "success", hint: `${rows.filter((r) => r.receipt > 0).length} entries` },
            { label: "Total Payments", value: formatAmount(pay), icon: <ArrowUpRight />, tone: "danger", hint: `${rows.filter((r) => r.payment > 0).length} entries` },
            { label: "Closing Balance", value: crDr(close), icon: <Wallet />, tone: close >= 0 ? "success" : "danger" },
          ];
        }}
        tableTitle={(v) => `${fv.str(v, "book")} book`}
        searchPlaceholder="Search voucher, account..."
        footer={(rows) => (
          <TotalsRow
            aligns={["left", "left", "left", "left", "right", "right"]}
            cells={[
              `Total (${rows.length})`,
              "",
              "",
              "",
              <Amount key="r" value={sum(rows, (r) => r.receipt)} tone="cr" />,
              <Amount key="p" value={sum(rows, (r) => r.payment)} tone="dr" />,
            ]}
          />
        )}
      />
    </div>
  );
}
