import type { Metadata } from "next";
import { ManualTradingView } from "@/components/features/trading/manual-trading-view";

export const metadata: Metadata = { title: "Manual Trading" };

export default function ManualTradingPage() {
  return <ManualTradingView />;
}
