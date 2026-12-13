import type { Metadata } from "next";
import { LedgerReportsView } from "@/components/features/reports/ledger-reports-view";

export const metadata: Metadata = { title: "Ledger Reports" };

export default function LedgerReportsPage() {
  return <LedgerReportsView />;
}
