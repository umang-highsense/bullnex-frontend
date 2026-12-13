import type { Metadata } from "next";
import { CashBookView } from "@/components/features/finance/cash-book-view";

export const metadata: Metadata = { title: "Cash Book" };

export default function AddCashBookPage() {
  return <CashBookView />;
}
