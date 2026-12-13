import type { Metadata } from "next";
import { SetHolidayFormView } from "@/components/features/settings/admin-side-screens";

export const metadata: Metadata = { title: "Set Master Wise Holiday Form" };

export default function SetHolidayFormPage() {
  return <SetHolidayFormView />;
}
