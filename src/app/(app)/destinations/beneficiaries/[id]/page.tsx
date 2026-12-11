import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BeneficiaryActions } from "@/components/beneficiaries/beneficiary-actions";
import { PageHeader } from "@/components/layout/page-header";
import { AccountNumberReveal } from "@/components/account/account-number-reveal";
import { DESTINATIONS_PATH } from "@/features/beneficiaries/paths";
import { CATEGORY_LABELS } from "@/features/beneficiaries/schemas";
import { getBeneficiary, listBanksIfAvailable, type Beneficiary } from "@/lib/api/beneficiaries";
import { ApiError } from "@/lib/api/http";
import { requireAccessToken } from "@/lib/auth/session";
import { formatDate } from "@/lib/format/date";

export const metadata: Metadata = { title: "Beneficiary" };

/** FR-13: one beneficiary's details, its split rule and its transfers. */
export default async function BeneficiaryPage({ params }: PageProps<"/destinations/beneficiaries/[id]">) {
  const { id } = await params;
  const caller = { accessToken: await requireAccessToken() };
  const [beneficiary, banks] = await Promise.all([loadBeneficiary(id, caller), listBanksIfAvailable(caller)]);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={beneficiary.name}
        crumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Destinations", href: DESTINATIONS_PATH },
          { label: beneficiary.name },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_1fr]">
        <section aria-labelledby="details-heading" className="grid content-start gap-5 rounded-2xl border bg-card p-6">
          <h2 id="details-heading" className="text-lg font-semibold">
            Account details
          </h2>
          <dl className="grid gap-4">
            <Detail term="Account number">
              <AccountNumberReveal accountNumber={beneficiary.accountNumber} label={`${beneficiary.name} account`} />
            </Detail>
            <Detail term="Account name">{beneficiary.accountName}</Detail>
            <Detail term="Bank">{beneficiary.bankName}</Detail>
            <Detail term="Category">{CATEGORY_LABELS[beneficiary.category]}</Detail>
            {beneficiary.narration && <Detail term="Payment narration">{beneficiary.narration}</Detail>}
            <Detail term="Date added">{formatDate(beneficiary.createdAt)}</Detail>
          </dl>
          <BeneficiaryActions beneficiary={beneficiary} banks={banks} />
        </section>
        <div className="grid content-start gap-6">
          <section aria-labelledby="rule-heading" className="grid gap-2 rounded-2xl border bg-card p-6">
            <h2 id="rule-heading" className="text-lg font-semibold">
              Linked split rule
            </h2>
            <p className="text-muted-foreground">
              No split rule sends money to {beneficiary.name} yet.
            </p>
          </section>
          <section aria-labelledby="transfers-heading" className="grid gap-2 rounded-2xl border bg-card p-6">
            <h2 id="transfers-heading" className="text-lg font-semibold">
              Transfer history
            </h2>
            <p className="text-muted-foreground">No transfers to {beneficiary.name} yet.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

function Detail({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

async function loadBeneficiary(id: string, caller: { accessToken: string }): Promise<Beneficiary> {
  try {
    return await getBeneficiary(id, caller);
  } catch (error) {
    // 400 is a malformed id, 404 one that is not the user's or was removed.
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}
