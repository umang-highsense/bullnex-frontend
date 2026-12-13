import type { Metadata } from "next";
import { AccountListView } from "@/components/features/users/account-list-view";

export const metadata: Metadata = { title: "Broker" };

export default function BrokerPage() {
  return (
    <AccountListView
      title="Broker"
      description="Brokers linked to clients for brokerage sharing."
      type="Broker"
    />
  );
}
