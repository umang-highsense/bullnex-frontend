import type { Metadata } from "next";
import { SummaryReportView } from "@/components/features/reports/summary-report-view";

export const metadata: Metadata = { title: "Summary Report" };

export default function SummaryReportPage() {
  return <SummaryReportView />;
}
