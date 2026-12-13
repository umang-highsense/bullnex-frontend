import type { Metadata } from "next";
import { BrokerRefreshView } from "@/components/features/settings/settings-screens";

export const metadata: Metadata = { title: "Broker Refresh" };

export default function BrokerRefreshPage() {
  return <BrokerRefreshView />;
}
