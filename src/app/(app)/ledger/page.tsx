import type { Metadata } from "next";
import { LedgerLogView } from "@/components/features/logs/ledger-log-view";

export const metadata: Metadata = { title: "Ledger Log" };

export default function LedgerPage() {
  return <LedgerLogView />;
}
