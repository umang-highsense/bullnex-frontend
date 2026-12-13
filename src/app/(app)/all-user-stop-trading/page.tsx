import type { Metadata } from "next";
import { StopTradingView } from "@/components/features/settings/stop-trading-view";

export const metadata: Metadata = { title: "All User Stop Trading" };

export default function AllUserStopTradingPage() {
  return <StopTradingView />;
}
