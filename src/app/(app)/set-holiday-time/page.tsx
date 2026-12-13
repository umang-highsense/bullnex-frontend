import type { Metadata } from "next";
import { SetHolidayTimeView } from "@/components/features/settings/admin-side-screens";

export const metadata: Metadata = { title: "Set Master Wise Holiday Time" };

export default function SetHolidayTimePage() {
  return <SetHolidayTimeView />;
}
