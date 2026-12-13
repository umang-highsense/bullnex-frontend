import type { Metadata } from "next";
import { AutoSquareOffView } from "@/components/features/logs/auto-square-off-view";

export const metadata: Metadata = { title: "Auto Square Off List" };

export default function AutoSquareOffListPage() {
  return <AutoSquareOffView />;
}
