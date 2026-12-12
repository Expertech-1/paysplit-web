import type { Metadata } from "next";
import Link from "next/link";

import { PayInsTable } from "@/components/admin/pay-ins-table";
import { ReceiptsTable } from "@/components/admin/receipts-table";
import { EmptyState, Section } from "@/components/admin/section";
import { StatCard } from "@/components/admin/stat-card";
import { Button } from "@/components/ui/button";
import { ADMIN_NEW_PAY_IN_PATH, ADMIN_PAY_INS_PATH, ADMIN_SALARY_PAYMENTS_PATH } from "@/features/admin/paths";
import { adminCaller } from "@/features/admin/server";
import { formatTotals } from "@/features/admin/totals";
import { getOverview, listPayIns, listReceipts } from "@/lib/api/admin";

export const metadata: Metadata = { title: "Admin overview" };

const RECENT = { limit: 5, offset: 0 };

/** FR-29: how many users there are, what has been received, and the latest activity. */
export default async function AdminOverviewPage() {
  const caller = await adminCaller();
  const [overview, payIns, receipts] = await Promise.all([
    getOverview(caller),
    listPayIns(RECENT, caller),
    listReceipts(RECENT, caller),
  ]);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-medium">Admin overview</h1>
        <Button asChild size="lg">
          <Link href={ADMIN_NEW_PAY_IN_PATH}>New test pay-in</Link>
        </Button>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard term="Users" value={String(overview.users.total)} />
        <StatCard
          term="Verified users"
          value={String(overview.users.verified)}
          detail={`${overview.users.unverified} not verified yet`}
        />
        <StatCard term="Salary received" value={formatTotals(overview.confirmedSalary)} detail="Confirmed by the provider" />
        <StatCard term="Test pay-ins received" value={formatTotals(overview.confirmedTestPayIns)} detail="Not counted as salary" />
      </dl>
      <Section title="Latest test pay-ins" action={<Link href={ADMIN_PAY_INS_PATH} className="text-sm text-primary underline">All test pay-ins</Link>}>
        {payIns.payIns.length === 0 ? (
          <EmptyState title="No test pay-ins yet">
            Start one to send test money into a verified user&apos;s salary account and watch their rules split it.
          </EmptyState>
        ) : (
          <PayInsTable payIns={payIns.payIns} />
        )}
      </Section>
      <Section
        title="Latest salary payments"
        action={<Link href={ADMIN_SALARY_PAYMENTS_PATH} className="text-sm text-primary underline">All salary payments</Link>}
      >
        {receipts.receipts.length === 0 ? (
          <EmptyState title="No salary payments yet">
            Payments appear here once the provider confirms money arrived in a user&apos;s salary account.
          </EmptyState>
        ) : (
          <ReceiptsTable receipts={receipts.receipts} />
        )}
      </Section>
    </div>
  );
}
