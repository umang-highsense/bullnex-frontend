import type { Metadata } from "next";
import { LoginView } from "@/components/features/account/login-view";

export const metadata: Metadata = { title: "Sign In" };

export default function LoginPage() {
  return <LoginView />;
}
