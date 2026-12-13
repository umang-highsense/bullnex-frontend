import type { Metadata } from "next";
import { StatusScreen } from "@/components/layout/status-screen";

export const metadata: Metadata = { title: "Not authorised" };

export default function UnauthorizedPage() {
  return (
    <StatusScreen
      code="403"
      title="You don't have access to this page"
      description="Your role doesn't include permission for this section. Ask an administrator if you need access."
    />
  );
}
