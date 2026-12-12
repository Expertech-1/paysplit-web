import type { Metadata } from "next";

import { AuthHeader } from "@/components/auth/auth-header";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Set a new password" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;

  return (
    <div className="grid gap-5">
      <AuthHeader title="Set a new password" description="Choose a new password. You'll sign in again on every device." />
      <ResetPasswordForm token={typeof token === "string" ? token : undefined} />
    </div>
  );
}
