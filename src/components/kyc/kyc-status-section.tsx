import "server-only";

import Link from "next/link";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api/http";
import { getKycStatus, type KycStatus } from "@/lib/api/kyc";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";

import { KycStatusCard } from "./kyc-status-card";

/** Loads the KYC card on its own, so a failure here does not take the whole dashboard down. */
export async function KycStatusSection() {
  let kyc: KycStatus;
  try {
    kyc = await getKycStatus({ accessToken: await requireAccessToken() });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    console.error("KYC status could not be loaded", { error: error instanceof Error ? error.name : "unknown" });
    return (
      <section aria-labelledby="kyc-heading" className="grid gap-2 rounded-2xl border bg-card p-6">
        <h2 id="kyc-heading" className="text-lg font-semibold">
          Identity verification
        </h2>
        <p role="status" className="text-muted-foreground">
          We couldn&apos;t load your verification status just now. Refresh the page, or{" "}
          <Link href="/verify" className="text-primary underline-offset-4 hover:underline">
            open identity verification
          </Link>
          .
        </p>
      </section>
    );
  }
  return <KycStatusCard kyc={kyc} />;
}
