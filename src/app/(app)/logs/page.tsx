import type { Metadata } from "next";
import { TradeLogsView } from "@/components/features/logs/trade-logs-view";

export const metadata: Metadata = { title: "Trade Logs" };

export default function LogsPage() {
  return <TradeLogsView />;
}
