import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { SplitRulesPanel } from "@/components/split-rules/split-rules-panel";
import { DESTINATION_TYPE_LABELS } from "@/features/split-rules/labels";
import { listBeneficiaries } from "@/lib/api/beneficiaries";
import { listSplitRules } from "@/lib/api/split-rules";
import { listWallets } from "@/lib/api/wallets";
import { requireAccessToken } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Split rules" };

export default async function SplitRulesPage() {
  const caller = { accessToken: await requireAccessToken() };
  const [rules, wallets, beneficiaries] = await Promise.all([
    listSplitRules(caller),
    listWallets(caller),
    listBeneficiaries(caller),
  ]);
  const destinations = [
    ...wallets.wallets.map((wallet) => ({
      value: `wallet:${wallet.id}`,
      label: `${wallet.name} (${DESTINATION_TYPE_LABELS.wallet})`,
    })),
    ...beneficiaries.map((beneficiary) => ({
      value: `beneficiary:${beneficiary.id}`,
      label: `${beneficiary.name} (${DESTINATION_TYPE_LABELS.beneficiary})`,
    })),
  ];

  return (
    <div className="grid gap-6">
      <PageHeader title="Split rules" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Split rules" }]} />
      <p className="max-w-3xl text-muted-foreground">
        Rules run in priority order when your salary arrives. Percentages are taken from the whole salary. A rule that
        does not fit in what is left is skipped, never part-paid, and anything left stays in your salary account.
      </p>
      <SplitRulesPanel rules={rules} destinations={destinations} />
    </div>
  );
}
