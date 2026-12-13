import type { Metadata } from "next";
import Link from "next/link";

import { DetailsList } from "@/components/admin/details-list";
import { Button } from "@/components/ui/button";
import { EmptyState, Section } from "@/components/lists/section";
import { PageHeader } from "@/components/layout/page-header";
import { RefreshWhilePending } from "@/components/salary-account/refresh-while-pending";
import { SplitBreakdown } from "@/components/splits/split-breakdown";
import { StatusBadge } from "@/components/states/status-badge";
import { fullName, PAY_IN_STATUS } from "@/features/admin/labels";
import { isWaiting, payInProgress, type PayInProgress } from "@/features/admin/pay-in-progress";
import { ADMIN_PATH, ADMIN_PAY_INS_PATH, adminSalaryPaymentPath, adminUserPath } from "@/features/admin/paths";
import { adminCaller, orNotFound } from "@/features/admin/server";
import { EXECUTION_STATUS } from "@/features/splits/labels";
import { getPayIn } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

export const metadata: Metadata = { title: "Test pay-in" };

const STILL_WAITING = "This page refreshes for about a minute; reload it to check again after that.";
const NO_SPLIT_TEXT: Record<PayInProgress, string> = {
  awaiting_provider: `The user's rules split the money once the provider confirms it. ${STILL_WAITING}`,
  awaiting_split: `The provider confirmed the money; the split is starting. ${STILL_WAITING}`,
  splitting: STILL_WAITING,
  no_split: "No split ran: the user had no active rules, or nothing was left to split. The money stayed in their salary account.",
  done: "Nothing was split because the pay-in failed.",
};

/** FR-32: a test pay-in's provider status and, once confirmed, the split it caused. */
export default async function AdminPayInPage({ params }: PageProps<"/admin/pay-ins/[id]">) {
  const { id } = await params;
  const { payIn, progress } = await loadPayIn(id);
  const status = PAY_IN_STATUS[payIn.status];

  return (
    <div className="grid gap-6">
      {isWaiting(progress) && <RefreshWhilePending />}
      <PageHeader
        title={`Test pay-in of ${formatMoney(payIn.submitted)}`}
        crumbs={[
          { label: "Admin", href: ADMIN_PATH },
          { label: "Test pay-ins", href: ADMIN_PAY_INS_PATH },
          { label: formatDateTime(payIn.createdAt) },
        ]}
      />
      <Section title="Status">
        <div role="status" className="grid gap-1">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          <p className="text-muted-foreground">{status.detail}</p>
          {payIn.failureReason && <p>Reason from the provider: {payIn.failureReason}</p>}
        </div>
        {payIn.checkoutUrl && (
          <div className="grid gap-2">
            <p>
              Pay it on the provider&apos;s sandbox checkout with the gateway&apos;s test card. The checkout brings you back
              here when it is done.
            </p>
            <Button asChild size="lg" className="w-fit">
              <a href={payIn.checkoutUrl} rel="noopener noreferrer">
                Pay in the sandbox
              </a>
            </Button>
          </div>
        )}
        <DetailsList
          items={[
            [
              "User",
              <Link key="user" href={adminUserPath(payIn.user.id)} className="text-primary underline">
                {fullName(payIn.user)}
              </Link>,
            ],
            ["Started by", fullName(payIn.admin)],
            ["Started", formatDateTime(payIn.createdAt)],
            ["Amount asked for", formatMoney(payIn.submitted)],
            ["Amount confirmed", payIn.confirmed ? formatMoney(payIn.confirmed) : "Not yet"],
            ["Confirmed", payIn.confirmedAt ? formatDateTime(payIn.confirmedAt) : "Not yet"],
            ["Provider reference", <span key="ref" className="font-mono text-sm break-all">{payIn.id}</span>],
            ...(payIn.salaryReceiptId
              ? [
                  [
                    "Salary payment",
                    <Link key="receipt" href={adminSalaryPaymentPath(payIn.salaryReceiptId)} className="text-primary underline">
                      Open the payment
                    </Link>,
                  ] as const,
                ]
              : []),
          ]}
        />
      </Section>
      {payIn.split ? (
        <div className="grid gap-4">
          <h2 className="flex flex-wrap items-center gap-3 text-lg font-semibold">
            Split
            <StatusBadge tone={EXECUTION_STATUS[payIn.split.status].tone}>{EXECUTION_STATUS[payIn.split.status].label}</StatusBadge>
          </h2>
          <SplitBreakdown execution={payIn.split} />
        </div>
      ) : (
        <Section title="Split">
          <EmptyState title="No split yet">
            {NO_SPLIT_TEXT[progress]}
          </EmptyState>
        </Section>
      )}
    </div>
  );
}

/** The pay-in and where it is, as of this request. */
async function loadPayIn(id: string) {
  const payIn = await orNotFound(getPayIn(id, await adminCaller()));
  return { payIn, progress: payInProgress(payIn, Date.now()) };
}
