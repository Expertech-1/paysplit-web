import type { Metadata } from "next";

import { BeneficiariesPanel } from "@/components/beneficiaries/beneficiaries-panel";
import { PageHeader } from "@/components/layout/page-header";
import { listBanksIfAvailable, listBeneficiaries } from "@/lib/api/beneficiaries";
import { requireAccessToken } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Destinations" };

export default async function DestinationsPage() {
  const caller = { accessToken: await requireAccessToken() };
  const [beneficiaries, banks] = await Promise.all([listBeneficiaries(caller), listBanksIfAvailable(caller)]);

  return (
    <div className="grid gap-6">
      <PageHeader title="Destinations" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Destinations" }]} />
      <BeneficiariesPanel beneficiaries={beneficiaries} banks={banks} />
    </div>
  );
}
