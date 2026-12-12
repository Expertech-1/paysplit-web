import type { Metadata } from "next";

import { AuthHeader } from "@/components/auth/auth-header";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <div className="grid gap-5">
      <AuthHeader title="Forgot your password?" description="Enter your email and we'll send you a link to set a new one." />
      <ForgotPasswordForm />
    </div>
  );
}
