import type { Metadata } from "next";
import { LotQtyApprovedView } from "@/components/features/settings/lot-qty-approved-view";

export const metadata: Metadata = { title: "Set Master Wise Lot Qty Approved" };

export default function SetMasterWiseLotQtyApprovedPage() {
  return <LotQtyApprovedView />;
}
