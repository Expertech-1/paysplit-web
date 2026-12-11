import type { Metadata } from "next";
import { Suspense } from "react";

import { KycStatusSection } from "@/components/kyc/kyc-status-section";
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
      <section aria-labelledby="salary-heading" className="rounded-xl border bg-card p-6">
        <h2 id="salary-heading" className="text-lg font-semibold">
          Your salary account
        </h2>
        <p className="mt-2 text-muted-foreground">
          No salary received yet. Your account details, wallets and splits will appear here once setup is complete.
        </p>
      </section>
    </div>
  );
}
