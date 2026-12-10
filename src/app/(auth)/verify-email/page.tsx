import type { Metadata } from "next";

import { AuthHeader } from "@/components/auth/auth-header";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";

export const metadata: Metadata = { title: "Verify your email" };

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const { token } = await searchParams;

  return (
    <div className="grid gap-5">
      <AuthHeader title="Verify your email" description="Confirm this is your email address to finish creating your account." />
      <VerifyEmailForm token={typeof token === "string" ? token : undefined} />
    </div>
  );
}
