import type { Metadata } from "next";
import Link from "next/link";

import { KycWizard } from "@/components/kyc/kyc-wizard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getKycStatus } from "@/lib/api/kyc";
import { requireAccessToken, requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Verify your identity" };

// Identity and selfie checks wait on the verification provider.
export const maxDuration = 60;

export default async function VerifyPage() {
  const user = await requireUser();

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-medium">Complete KYC</h1>
        <nav aria-label="Breadcrumb">
          <ol className="flex gap-2 text-sm text-muted-foreground">
            <li>
              <Link href="/dashboard" className="text-primary hover:underline">
                Dashboard
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">Onboarding</li>
          </ol>
        </nav>
      </div>
      {user.emailVerified ? (
        <KycWizard
          initialKyc={await getKycStatus({ accessToken: await requireAccessToken() })}
          profile={{ country: user.country, phoneNumber: user.phoneNumber }}
        />
      ) : (
        <Alert role="status">
          <AlertTitle>Verify your email first</AlertTitle>
          <AlertDescription>
            Open the verification link we sent to {user.email}. Identity verification opens once your email is
            confirmed.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
