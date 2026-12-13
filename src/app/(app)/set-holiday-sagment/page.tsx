import type { Metadata } from "next";
import { SetHolidaySegmentView } from "@/components/features/settings/admin-side-screens";

export const metadata: Metadata = { title: "Set Master Wise Holiday Segment" };

export default function SetHolidaySagmentPage() {
  return <SetHolidaySegmentView />;
}
