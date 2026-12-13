import type { Metadata } from "next";
import { AdminClientOverallView } from "@/components/features/reports/admin-client-overall-view";

export const metadata: Metadata = { title: "Admin Side Client Overall Report" };

export default function AdminSideClientOverallReportPage() {
  return <AdminClientOverallView />;
}
