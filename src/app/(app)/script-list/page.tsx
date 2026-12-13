import type { Metadata } from "next";
import { ScriptListView } from "@/components/features/settings/settings-screens";

export const metadata: Metadata = { title: "Script List" };

export default function ScriptListPage() {
  return <ScriptListView />;
}
