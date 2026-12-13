import type { Metadata } from "next";
import { AllReportsView } from "@/components/features/reports/all-reports-view";

export const metadata: Metadata = { title: "All Reports" };

export default function AllReportsPage() {
  return <AllReportsView />;
}
