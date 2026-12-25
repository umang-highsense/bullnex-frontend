import type { Metadata } from "next";
import { UserPermissionsView } from "@/components/features/users/user-permissions-view";

export const metadata: Metadata = { title: "User Permissions" };

export default function UserPermissionsPage() {
  return <UserPermissionsView />;
}
