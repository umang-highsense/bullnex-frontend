import type { Metadata } from "next";
import { AddHolidayView } from "@/components/features/settings/admin-side-screens";

export const metadata: Metadata = { title: "Add Holiday" };

export default function AddHolidayPage() {
  return <AddHolidayView />;
}
