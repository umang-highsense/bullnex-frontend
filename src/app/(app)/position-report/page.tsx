import type { Metadata } from "next";
import { PositionReportView } from "@/components/features/trading/position-report-view";

export const metadata: Metadata = { title: "Position Report" };

export default function PositionReportPage() {
  return <PositionReportView />;
}
