import type { Metadata } from "next";

import { BeneficiariesPanel } from "@/components/beneficiaries/beneficiaries-panel";
import { PageHeader } from "@/components/layout/page-header";
import { WalletsPanel } from "@/components/wallets/wallets-panel";
import { listBanksIfAvailable, listBeneficiaries } from "@/lib/api/beneficiaries";
import { listWallets } from "@/lib/api/wallets";
import { requireAccessToken } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Destinations" };

export default async function DestinationsPage() {
  const caller = { accessToken: await requireAccessToken() };
  const [wallets, beneficiaries, banks] = await Promise.all([
    listWallets(caller),
    listBeneficiaries(caller),
    listBanksIfAvailable(caller),
  ]);

  return (
    <div className="grid gap-6">
      <PageHeader title="Destinations" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Destinations" }]} />
      <WalletsPanel list={wallets} />
      <BeneficiariesPanel beneficiaries={beneficiaries} banks={banks} />
    </div>
  );
}
