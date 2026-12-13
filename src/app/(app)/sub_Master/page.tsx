import type { Metadata } from "next";
import { AccountListView } from "@/components/features/users/account-list-view";

export const metadata: Metadata = { title: "Super Master" };

export default function SuperMasterPage() {
  return (
    <AccountListView
      title="Super Master"
      description="Super masters with their masters, dealers, brokers and clients."
      type="Super Master"
    />
  );
}
