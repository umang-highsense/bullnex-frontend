import type { Metadata } from "next";
import { AccountListView } from "@/components/features/users/account-list-view";

export const metadata: Metadata = { title: "All User" };

export default function AllUserPage() {
  return (
    <AccountListView
      title="All User"
      description="Every account you can see, with its upline chain, downline and last trade."
    />
  );
}
