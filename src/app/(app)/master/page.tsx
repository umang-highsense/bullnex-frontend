import type { Metadata } from "next";
import { AccountListView } from "@/components/features/users/account-list-view";

export const metadata: Metadata = { title: "Master" };

export default function MasterPage() {
  return (
    <AccountListView
      title="Master"
      description="Masters with their dealers, brokers and clients."
      type="Master"
    />
  );
}
