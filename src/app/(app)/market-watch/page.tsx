import type { Metadata } from "next";
import { MarketWatchView } from "@/components/features/trading/market-watch-view";

export const metadata: Metadata = { title: "Market Watch" };

export default function MarketWatchPage() {
  return <MarketWatchView />;
}
