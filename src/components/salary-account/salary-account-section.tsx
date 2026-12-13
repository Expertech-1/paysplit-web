import "server-only";

import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api/http";
import { getKycStatus, type KycStatus } from "@/lib/api/kyc";
import { getSalaryAccount, type SalaryAccount } from "@/lib/api/salary-account";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";

import { SalaryAccountCard } from "./salary-account-card";

/** Loads the salary account card on its own, so a failure here leaves the rest of the dashboard up. */
export async function SalaryAccountSection() {
  const caller = { accessToken: await requireAccessToken() };
  let account: SalaryAccount;
  let kycApproved: boolean;
  let identity: KycStatus["identity"];
  try {
    const [loaded, kyc] = await Promise.all([getSalaryAccount(caller), getKycStatus(caller)]);
    account = loaded;
    kycApproved = kyc.status === "approved";
    identity = kyc.identity;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    console.error("Salary account could not be loaded", { error: error instanceof Error ? error.name : "unknown" });
    return (
      <section aria-labelledby="salary-heading" className="grid gap-2 rounded-2xl border bg-card p-6">
        <h2 id="salary-heading" className="text-lg font-semibold">
          Salary account
        </h2>
        <p role="status" className="text-muted-foreground">
          We couldn&apos;t load your salary account just now. Refresh the page to try again.
        </p>
      </section>
    );
  }
  return <SalaryAccountCard account={account} identity={identity} kycApproved={kycApproved} />;
}
