import type { Metadata } from "next";
import { ChangePasswordView } from "@/components/features/account/change-password-view";

export const metadata: Metadata = { title: "Change Password" };

export default function ChangePasswordPage() {
  return <ChangePasswordView />;
}
