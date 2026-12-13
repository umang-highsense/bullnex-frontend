import type { Metadata } from "next";
import { MarginManagementView } from "@/components/features/trading/margin-management-view";

export const metadata: Metadata = { title: "Margin Management" };

export default function MarginManagementPage() {
  return <MarginManagementView />;
}
