import type { Metadata } from "next";
import { RoleView } from "@/components/features/users/role-view";

export const metadata: Metadata = { title: "Roles" };

export default function RolePage() {
  return <RoleView />;
}
