import type { Metadata } from "next";
import { BulkTradingView } from "@/components/features/trading/bulk-trading-view";

export const metadata: Metadata = { title: "Bulk Trading" };

export default function BulkTradingPage() {
  return <BulkTradingView />;
}
