import type { Metadata } from "next";
import { Suspense } from "react";
import { AssignPermissionView } from "@/components/features/users/assign-permission-view";
import { LoadingState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Assign Permissions" };

type Params = Promise<{ id: string }>;

async function AssignPermission({ params }: { params: Params }) {
  const { id } = await params;
  return <AssignPermissionView key={id} roleId={decodeURIComponent(id)} />;
}

export default function AssignPermissionPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<LoadingState label="Loading permissions..." />}>
      <AssignPermission params={params} />
    </Suspense>
  );
}
