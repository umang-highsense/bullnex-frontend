import type { Metadata } from "next";
import { ClientCrDrView } from "@/components/features/reports/client-cr-dr-view";

export const metadata: Metadata = { title: "Client Cr Dr Reports" };

export default function ClientCrDrReportsPage() {
  return <ClientCrDrView />;
}
