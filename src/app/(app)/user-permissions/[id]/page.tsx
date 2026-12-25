import type { Metadata } from "next";
import { Suspense } from "react";
import { UserPermissionEditView } from "@/components/features/users/user-permission-edit-view";
import { LoadingState } from "@/components/ui/states";

export const metadata: Metadata = { title: "User Permissions" };

type Params = Promise<{ id: string }>;

async function EditUserPermissions({ params }: { params: Params }) {
  const { id } = await params;
  const userId = Number(id);
  return <UserPermissionEditView key={id} userId={Number.isInteger(userId) && userId > 0 ? userId : 0} />;
}

export default function EditUserPermissionsPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<LoadingState label="Loading permissions..." />}>
      <EditUserPermissions params={params} />
    </Suspense>
  );
}
