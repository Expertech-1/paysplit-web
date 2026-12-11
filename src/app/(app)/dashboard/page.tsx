import type { Metadata } from "next";
import { Suspense } from "react";

import { KycStatusSection } from "@/components/kyc/kyc-status-section";
import { SalaryAccountSection } from "@/components/salary-account/salary-account-section";
import { LoadingState } from "@/components/states/loading-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Welcome, {user.firstName}</h1>
      {!user.emailVerified && (
        <Alert role="status">
          <AlertTitle>Verify your email to continue setup</AlertTitle>
          <AlertDescription>
            Open the verification link we sent to {user.email}. You can set up your profile and salary account after
            that.
          </AlertDescription>
        </Alert>
      )}
      {user.emailVerified && (
        <Suspense fallback={<LoadingState label="Loading your verification status…" />}>
          <KycStatusSection />
        </Suspense>
      )}
      {user.emailVerified && (
        <Suspense fallback={<LoadingState label="Loading your salary account…" />}>
          <SalaryAccountSection />
        </Suspense>
      )}
    </div>
  );
}
