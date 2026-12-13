import type { Metadata } from "next";
import { MismatchReportsView } from "@/components/features/reports/mismatch-reports-view";

export const metadata: Metadata = { title: "Mismatch Reports" };

export default function MismatchReportsPage() {
  return <MismatchReportsView />;
}
