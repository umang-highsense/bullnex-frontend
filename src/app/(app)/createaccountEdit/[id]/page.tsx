import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CreateAccountView } from "@/components/features/account/create-account-view";
import { LoadingState } from "@/components/ui/states";
import { getAccountFormById } from "@/lib/mock/accounts";

export const metadata: Metadata = { title: "Edit Account" };

type Params = Promise<{ id: string }>;

async function EditAccount({ params }: { params: Params }) {
  const { id } = await params;
  const values = getAccountFormById(decodeURIComponent(id));
  if (!values) notFound();
  return <CreateAccountView mode="edit" initialValues={values} accountId={id} />;
}

export default function EditAccountPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<LoadingState label="Loading account..." />}>
      <EditAccount params={params} />
    </Suspense>
  );
}
