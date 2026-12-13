import type { Metadata } from "next";
import { AccountListView } from "@/components/features/users/account-list-view";

export const metadata: Metadata = { title: "Dealer" };

export default function DealerPage() {
  return (
    <AccountListView
      title="Dealer"
      description="Dealers and their clients."
      type="Dealer"
    />
  );
}
