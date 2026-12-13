import type { Metadata } from "next";
import { AccountListView } from "@/components/features/users/account-list-view";

export const metadata: Metadata = { title: "Client" };

export default function CustomerPage() {
  return (
    <AccountListView
      title="Client"
      description="Client (trading) accounts with their upline and last trade."
      type="Client"
    />
  );
}
