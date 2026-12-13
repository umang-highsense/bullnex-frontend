import type { Metadata } from "next";
import { BannedScriptView } from "@/components/features/settings/banned-script-view";

export const metadata: Metadata = { title: "Banned and Blocked Script" };

export default function BannedAndBlockedScriptPage() {
  return <BannedScriptView />;
}
