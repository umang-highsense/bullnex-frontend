import type { Metadata } from "next";
import { AllowBlockScriptView } from "@/components/features/settings/settings-screens";

export const metadata: Metadata = { title: "Allow Block Script" };

export default function AllowBlockScriptPage() {
  return <AllowBlockScriptView />;
}
