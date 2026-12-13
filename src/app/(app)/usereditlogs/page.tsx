import type { Metadata } from "next";
import { UserEditLogsView } from "@/components/features/logs/user-edit-logs-view";

export const metadata: Metadata = { title: "User Edit Logs" };

export default function UsereditlogsPage() {
  return <UserEditLogsView />;
}
