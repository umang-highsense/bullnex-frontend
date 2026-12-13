import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountFormView } from "@/components/features/account/account-form-view";
import { LoadingState } from "@/components/ui/states";
import { ACCOUNT_TYPES, type AccountType } from "@/lib/mock/common";
import { emptyAccountForm } from "@/lib/mock/accounts";

export const metadata: Metadata = { title: "Create Account" };

type SearchParams = Promise<{ type?: string | string[] }>;

// Reads ?type= (request-time data), so it streams inside a Suspense boundary.
async function CreateAccount({ searchParams }: { searchParams: SearchParams }) {
  const { type } = await searchParams;
  const preset = ACCOUNT_TYPES.find((t) => t === type) as AccountType | undefined;
  return <AccountFormView mode="create" initialValues={emptyAccountForm(preset ?? "")} />;
}

export default function CreateAccountPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<LoadingState label="Loading form..." />}>
      <CreateAccount searchParams={searchParams} />
    </Suspense>
  );
}
