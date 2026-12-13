import type { Metadata } from "next";
import { AlertSettingsView } from "@/components/features/account/alert-settings-view";

export const metadata: Metadata = { title: "Alert Setting" };

export default function AlertSettingPage() {
  return <AlertSettingsView />;
}
