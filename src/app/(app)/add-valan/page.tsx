import type { Metadata } from "next";
import { AddValanView } from "@/components/features/settings/add-valan-view";

export const metadata: Metadata = { title: "Add Valan" };

export default function AddValanPage() {
  return <AddValanView />;
}
