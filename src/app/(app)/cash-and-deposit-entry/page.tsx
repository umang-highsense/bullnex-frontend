import type { Metadata } from "next";
import { CashDepositEntryView } from "@/components/features/finance/cash-deposit-entry-view";

export const metadata: Metadata = { title: "Cash and Deposit Entry" };

export default function CashAndDepositEntryPage() {
  return <CashDepositEntryView />;
}
