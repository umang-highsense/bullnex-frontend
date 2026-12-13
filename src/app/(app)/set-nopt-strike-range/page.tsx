import type { Metadata } from "next";
import { NoptStrikeRangeView } from "@/components/features/settings/nopt-strike-range-view";

export const metadata: Metadata = { title: "Set NOPT Strike Range" };

export default function SetNoptStrikeRangePage() {
  return <NoptStrikeRangeView />;
}
