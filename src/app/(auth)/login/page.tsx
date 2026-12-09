import type { Metadata } from "next";

import { AuthHeader } from "@/components/auth/auth-header";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, reason } = await searchParams;

  return (
    <div className="grid gap-5">
      <AuthHeader title="Welcome back!" description="Please enter your details to sign in to your account." />
      {reason === "session-expired" && (
        <Alert role="status">
          <AlertDescription>Your session ended. Sign in again to continue.</AlertDescription>
        </Alert>
      )}
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </div>
  );
}
