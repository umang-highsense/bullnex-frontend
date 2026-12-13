import type { Metadata } from "next";
import { OldCreateAccountView } from "@/components/features/account/old-create-account-view";

export const metadata: Metadata = { title: "Old Create Design" };

export default function OldCreateAccountPage() {
  return <OldCreateAccountView />;
}
