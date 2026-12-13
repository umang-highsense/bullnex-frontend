import type { Metadata } from "next";
import { LotQtyDataView } from "@/components/features/settings/lot-qty-data-view";

export const metadata: Metadata = { title: "Set Master Wise Lot Qty Data" };

export default function SetMasterWiseLotQtyDataPage() {
  return <LotQtyDataView />;
}
