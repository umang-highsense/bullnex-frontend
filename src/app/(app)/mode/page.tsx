import type { Metadata } from "next";
import { ModeLogView } from "@/components/features/settings/mode-log-view";

export const metadata: Metadata = { title: "Mode Log" };

export default function ModePage() {
  return <ModeLogView />;
}
