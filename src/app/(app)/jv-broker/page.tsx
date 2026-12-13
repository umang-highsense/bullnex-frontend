import type { Metadata } from "next";
import { JvBrokerView } from "@/components/features/finance/jv-broker-view";

export const metadata: Metadata = { title: "JV Broker" };

export default function JvBrokerPage() {
  return <JvBrokerView />;
}
