import type { Metadata } from "next";

import { AuthHeader } from "@/components/auth/auth-header";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <div className="grid gap-5">
      <AuthHeader title="Create an account" description="Enter your details to create your PaySplit account." />
      <RegisterForm />
    </div>
  );
}
