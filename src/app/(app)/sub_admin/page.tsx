import type { Metadata } from "next";
import { AccountListView } from "@/components/features/users/account-list-view";

export const metadata: Metadata = { title: "Sub Admin" };

export default function SubAdminPage() {
  return (
    <AccountListView
      title="Sub Admin"
      description="Sub admins created by the Super Admin, with their downline."
      type="Sub Admin"
    />
  );
}
