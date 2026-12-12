import type { Metadata } from "next";
import Link from "next/link";

import { DetailsList } from "@/components/admin/details-list";
import { EmptyState, Section } from "@/components/admin/section";
import { PageHeader } from "@/components/layout/page-header";
import { RefreshWhilePending } from "@/components/salary-account/refresh-while-pending";
import { SplitBreakdown } from "@/components/splits/split-breakdown";
import { StatusBadge } from "@/components/states/status-badge";
import { fullName, PAY_IN_STATUS } from "@/features/admin/labels";
import { ADMIN_PATH, ADMIN_PAY_INS_PATH, adminSalaryPaymentPath, adminUserPath } from "@/features/admin/paths";
import { adminCaller, orNotFound } from "@/features/admin/server";
import { EXECUTION_STATUS } from "@/features/splits/labels";
import { getPayIn } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

export const metadata: Metadata = { title: "Test pay-in" };

/** FR-32: a test pay-in's provider status and, once confirmed, the split it caused. */
export default async function AdminPayInPage({ params }: PageProps<"/admin/pay-ins/[id]">) {
  const { id } = await params;
  const payIn = await orNotFound(getPayIn(id, await adminCaller()));
  const status = PAY_IN_STATUS[payIn.status];
  // Refresh until the provider has answered and the split has finished.
  const waiting =
    payIn.status === "queued" ||
    payIn.status === "pending" ||
    (payIn.status === "confirmed" && (!payIn.split || payIn.split.status === "pending"));

  return (
    <div className="grid gap-6">
      {waiting && <RefreshWhilePending />}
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
            {payIn.status === "failed"
              ? "Nothing was split because the pay-in failed."
              : payIn.status === "confirmed"
                ? "The split is being set up. This page refreshes on its own."
                : "The user's rules split the money once the provider confirms it. This page refreshes on its own."}
          </EmptyState>
        </Section>
      )}
    </div>
  );
}
