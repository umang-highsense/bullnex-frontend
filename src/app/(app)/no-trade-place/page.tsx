import type { Metadata } from "next";
import { NoTradePlaceView } from "@/components/features/reports/no-trade-place-view";

export const metadata: Metadata = { title: "No Trade Place" };

export default function NoTradePlacePage() {
  return <NoTradePlaceView />;
}
