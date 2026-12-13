import type { Metadata } from "next";
import { JvView } from "@/components/features/finance/jv-view";

export const metadata: Metadata = { title: "JV" };

export default function JvPage() {
  return <JvView />;
}
