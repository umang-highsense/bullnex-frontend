import type { Metadata } from "next";
import { AddExpiryView } from "@/components/features/settings/settings-screens";

export const metadata: Metadata = { title: "Add Expiry" };

export default function AddExpiryPage() {
  return <AddExpiryView />;
}
