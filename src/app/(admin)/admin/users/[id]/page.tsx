import type { Metadata } from "next";
import Link from "next/link";

import { DetailsList } from "@/components/admin/details-list";
import { PayInsTable } from "@/components/admin/pay-ins-table";
import { ReceiptsTable } from "@/components/admin/receipts-table";
import { DataTable, EmptyState, Section } from "@/components/lists/section";
import { SplitsTable } from "@/components/admin/splits-table";
import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/states/status-badge";
import { Button } from "@/components/ui/button";
import { fullName, INELIGIBLE_REASON, KYC_STATUS, SALARY_ACCOUNT_STATUS } from "@/features/admin/labels";
import { ADMIN_PATH, ADMIN_USERS_PATH, newPayInPathFor } from "@/features/admin/paths";
import { adminCaller, orNotFound } from "@/features/admin/server";
import { IDENTITY_LABELS } from "@/features/kyc/schemas";
import { allocationLabel, DESTINATION_TYPE_LABELS, RULE_STATUS } from "@/features/split-rules/labels";
import { WALLET_CATEGORY_LABELS } from "@/features/wallets/schemas";
import { getUser, type AdminUserDetail } from "@/lib/api/admin";
import { formatDate, formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

export const metadata: Metadata = { title: "User details" };

/** FR-30: one customer's verification, salary account, destinations, rules and money movements. */
export default async function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const detail = await orNotFound(getUser(id, await adminCaller()));
  const { user } = detail;
  const name = fullName(user);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={name}
        crumbs={[{ label: "Admin", href: ADMIN_PATH }, { label: "Users", href: ADMIN_USERS_PATH }, { label: name }]}
      />
      <ProfileSection detail={detail} />
      <SalaryAccountSection detail={detail} />
      <Section title="Salary payments">
        {detail.salaryReceipts.length === 0 ? (
          <EmptyState title="No salary payments yet">Nothing has arrived in this user&apos;s salary account.</EmptyState>
        ) : (
          <ReceiptsTable receipts={detail.salaryReceipts} showUser={false} />
        )}
      </Section>
      <Section title="Test pay-ins">
        {detail.payIns.length === 0 ? (
          <EmptyState title="No test pay-ins yet">Test pay-ins started for this user appear here.</EmptyState>
        ) : (
          <PayInsTable payIns={detail.payIns} />
        )}
      </Section>
      <Section title="Split runs">
        {detail.splits.length === 0 ? (
          <EmptyState title="No splits yet">A split runs when salary or a test pay-in arrives.</EmptyState>
        ) : (
          <SplitsTable splits={detail.splits} />
        )}
      </Section>
      <RulesSection detail={detail} />
      <div className="grid gap-6 lg:grid-cols-2">
        <WalletsSection detail={detail} />
        <BeneficiariesSection detail={detail} />
      </div>
    </div>
  );
}

function ProfileSection({ detail: { user, kyc } }: { detail: AdminUserDetail }) {
  const status = KYC_STATUS[user.kycStatus];
  return (
    <Section title="Profile and identity">
      <DetailsList
        items={[
          ["Email", <>{user.email} {!user.emailVerified && <span className="text-muted-foreground">(not verified)</span>}</>],
          ["Phone", user.phoneNumber ?? "Not given"],
          ["Country", user.country ?? "Not given"],
          ["Joined", formatDate(user.createdAt)],
          ["Identity verification", <StatusBadge key="kyc" tone={status.tone}>{status.label}</StatusBadge>],
          [
            "Identity number",
            kyc.identity ? `${IDENTITY_LABELS[kyc.identity.type].short} ${kyc.identity.maskedNumber}` : "Not verified",
          ],
          ["Selfie check", kyc.livenessVerifiedAt ? formatDateTime(kyc.livenessVerifiedAt) : "Not done"],
          ["Approved", kyc.approvedAt ? formatDateTime(kyc.approvedAt) : "Not yet"],
        ]}
      />
    </Section>
  );
}

function SalaryAccountSection({ detail: { user, salaryAccount } }: { detail: AdminUserDetail }) {
  const status = SALARY_ACCOUNT_STATUS[salaryAccount.status];
  const { eligible, reason } = user.payInEligibility;
  return (
    <Section
      title="Salary account"
      action={
        eligible ? (
          <Button asChild size="lg">
            <Link href={newPayInPathFor(user.id)}>Start test pay-in</Link>
          </Button>
        ) : undefined
      }
    >
      {!eligible && <p className="text-muted-foreground">{reason ? INELIGIBLE_REASON[reason] : "Not eligible for a test pay-in."}</p>}
      <DetailsList
        items={[
          ["Status", <StatusBadge key="status" tone={status.tone}>{status.label}</StatusBadge>],
          ["Bank", salaryAccount.bankName ?? "None yet"],
          ["Account name", salaryAccount.accountName ?? "None yet"],
          ["Account number", salaryAccount.accountNumberLast4 ? `Ending ${salaryAccount.accountNumberLast4}` : "None yet"],
          ["Unallocated balance", salaryAccount.balance ? formatMoney(salaryAccount.balance) : "None yet"],
        ]}
      />
    </Section>
  );
}

function RulesSection({ detail: { splitRules } }: { detail: AdminUserDetail }) {
  return (
    <Section title="Split rules">
      {splitRules.length === 0 ? (
        <EmptyState title="No split rules yet">Without active rules, money stays in the salary account.</EmptyState>
      ) : (
        <DataTable caption="Split rules in priority order" head={["Priority", "Rule", "Amount", "Destination", "Status"]}>
          {splitRules.map((rule) => {
            const status = RULE_STATUS[rule.status];
            return (
              <tr key={rule.id} className="align-top">
                <td className="px-4 py-3 tabular-nums">{rule.priority}</td>
                <th scope="row" className="px-4 py-3 font-medium">
                  {rule.name}
                </th>
                <td className="px-4 py-3">{allocationLabel(rule.allocation)}</td>
                <td className="px-4 py-3">
                  {rule.destination.name}
                  <span className="block text-muted-foreground">{DESTINATION_TYPE_LABELS[rule.destination.type]}</span>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                </td>
              </tr>
            );
          })}
        </DataTable>
      )}
    </Section>
  );
}

function WalletsSection({ detail: { wallets } }: { detail: AdminUserDetail }) {
  return (
    <Section title="Wallets">
      {wallets.length === 0 ? (
        <EmptyState title="No wallets yet">This user hasn&apos;t created a wallet.</EmptyState>
      ) : (
        <DataTable caption="Wallets" head={["Wallet", "Balance", "Target"]} minWidth="min-w-[480px]">
          {wallets.map((wallet) => (
            <tr key={wallet.id} className="align-top">
              <th scope="row" className="px-4 py-3 font-medium">
                {wallet.name}
                <span className="block font-normal text-muted-foreground">{WALLET_CATEGORY_LABELS[wallet.category]}</span>
              </th>
              <td className="px-4 py-3 tabular-nums">{formatMoney(wallet.balance)}</td>
              <td className="px-4 py-3 tabular-nums">{wallet.target ? formatMoney(wallet.target) : "None"}</td>
            </tr>
          ))}
        </DataTable>
      )}
    </Section>
  );
}

function BeneficiariesSection({ detail: { beneficiaries } }: { detail: AdminUserDetail }) {
  return (
    <Section title="Beneficiaries">
      {beneficiaries.length === 0 ? (
        <EmptyState title="No beneficiaries yet">This user hasn&apos;t saved a bank account to pay.</EmptyState>
      ) : (
        <DataTable caption="Beneficiaries" head={["Beneficiary", "Bank account"]} minWidth="min-w-[480px]">
          {beneficiaries.map((beneficiary) => (
            <tr key={beneficiary.id} className="align-top">
              <th scope="row" className="px-4 py-3 font-medium">
                {beneficiary.name}
                <span className="block font-normal text-muted-foreground">{beneficiary.accountName}</span>
              </th>
              <td className="px-4 py-3">
                {beneficiary.bankName}, ending {beneficiary.accountNumberLast4}
              </td>
            </tr>
          ))}
        </DataTable>
      )}
    </Section>
  );
}
