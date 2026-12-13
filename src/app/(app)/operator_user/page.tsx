import type { Metadata } from "next";
import { OperatorUserView } from "@/components/features/users/operator-user-view";

export const metadata: Metadata = { title: "Operator User Log" };

export default function OperatorUserPage() {
  return <OperatorUserView />;
}
