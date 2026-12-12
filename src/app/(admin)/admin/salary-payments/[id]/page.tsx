import type { Metadata } from "next";
import Link from "next/link";

import { DetailsList } from "@/components/admin/details-list";
import { EmptyState, Section } from "@/components/admin/section";
import { PageHeader } from "@/components/layout/page-header";
import { SplitBreakdown } from "@/components/splits/split-breakdown";
import { StatusBadge } from "@/components/states/status-badge";
import { fullName, RECEIPT_ORIGIN } from "@/features/admin/labels";
import { ADMIN_PATH, ADMIN_SALARY_PAYMENTS_PATH, adminPayInPath, adminUserPath } from "@/features/admin/paths";
import { adminCaller, orNotFound } from "@/features/admin/server";
import { EXECUTION_STATUS, TRIGGER_LABELS } from "@/features/splits/labels";
import { getReceipt } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

export const metadata: Metadata = { title: "Salary payment" };

/** FR-31: one confirmed payment and what its split did. */
export default async function AdminSalaryPaymentPage({ params }: PageProps<"/admin/salary-payments/[id]">) {
  const { id } = await params;
  const receipt = await orNotFound(getReceipt(id, await adminCaller()));
  const origin = RECEIPT_ORIGIN[receipt.origin];
  const title = `${formatMoney(receipt.amount)} for ${fullName(receipt.user)}`;

  return (
    <div className="grid gap-6">
      <PageHeader
        title={title}
        crumbs={[
          { label: "Admin", href: ADMIN_PATH },
          { label: "Salary payments", href: ADMIN_SALARY_PAYMENTS_PATH },
          { label: formatDateTime(receipt.paidAt) },
        ]}
      />
      <Section title="Payment">
        <DetailsList
          items={[
            ["Type", <StatusBadge key="origin" tone={origin.tone}>{origin.label}</StatusBadge>],
            [
              "User",
              <Link key="user" href={adminUserPath(receipt.user.id)} className="text-primary underline">
                {fullName(receipt.user)}
              </Link>,
            ],
            ["Paid", formatDateTime(receipt.paidAt)],
            ["Amount", formatMoney(receipt.amount)],
            ["Provider fee (paid by PaySplit)", formatMoney(receipt.fee)],
            ["Sender", [receipt.senderName, receipt.senderBank].filter(Boolean).join(", ") || "Not given"],
            ["Narration", receipt.narration ?? "None"],
            ["Provider", receipt.provider],
            ["Provider reference", <span key="ref" className="font-mono text-sm break-all">{receipt.providerReference}</span>],
            ...(receipt.adminPayInId
              ? [
                  [
                    "Test pay-in",
                    <Link key="pay-in" href={adminPayInPath(receipt.adminPayInId)} className="text-primary underline">
                      Open the test pay-in
                    </Link>,
                  ] as const,
                ]
              : []),
          ]}
        />
      </Section>
      {receipt.split ? (
        <div className="grid gap-4">
          <h2 className="flex flex-wrap items-center gap-3 text-lg font-semibold">
            Split
            <StatusBadge tone={EXECUTION_STATUS[receipt.split.status].tone}>
              {EXECUTION_STATUS[receipt.split.status].label}
            </StatusBadge>
            <span className="text-sm font-normal text-muted-foreground">{TRIGGER_LABELS[receipt.split.trigger]}</span>
          </h2>
          <SplitBreakdown execution={receipt.split} />
        </div>
      ) : (
        <Section title="Split">
          <EmptyState title="Not split yet">
            This payment hasn&apos;t been split. It stays in the user&apos;s salary account until a split runs.
          </EmptyState>
        </Section>
      )}
    </div>
  );
}
