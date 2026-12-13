import type { Metadata } from "next";
import { RejectionLogsView } from "@/components/features/logs/rejection-logs-view";

export const metadata: Metadata = { title: "Rejection Logs" };

export default function RejectionlogsPage() {
  return <RejectionLogsView />;
}
