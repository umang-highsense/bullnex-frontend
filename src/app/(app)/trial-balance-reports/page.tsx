import type { Metadata } from "next";
import { TrialBalanceView } from "@/components/features/reports/trial-balance-view";

export const metadata: Metadata = { title: "Trial Balance Reports" };

export default function TrialBalanceReportsPage() {
  return <TrialBalanceView />;
}
