import type { Metadata } from "next";
import { SetMasterWiseLotQtyView } from "@/components/features/settings/admin-side-screens";

export const metadata: Metadata = { title: "Set Master Wise Lot Qty" };

export default function SetMasterWiseLotQtyPage() {
  return <SetMasterWiseLotQtyView />;
}
