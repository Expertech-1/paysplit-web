import { CircleAlert, Clock, Lock } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { SalaryAccount } from "@/lib/api/salary-account";
import { StatusBadge } from "@/components/states/status-badge";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

import { AccountNumberReveal } from "@/components/account/account-number-reveal";
import { HideableAmount } from "./hideable-amount";
import { RefreshWhilePending } from "./refresh-while-pending";
import { RequestAccountButton } from "./request-account-button";

type SalaryAccountCardProps = {
  account: SalaryAccount;
  kycApproved: boolean;
};

/** FR-07: the user's dedicated salary account, from "verify first" to balance and receipts. */
export function SalaryAccountCard({ account, kycApproved }: SalaryAccountCardProps) {
  return (
    <section aria-labelledby="salary-heading" className="grid gap-4 rounded-2xl border bg-card p-6">
      <h2 id="salary-heading" className="text-lg font-semibold">
        Salary account
      </h2>
      <SalaryAccountBody account={account} kycApproved={kycApproved} />
    </section>
  );
}

function SalaryAccountBody({ account, kycApproved }: SalaryAccountCardProps) {
  if (account.status === "active" && account.account) {
    return <ActiveAccount account={account} details={account.account} />;
  }
  if (account.status === "pending") {
    return (
      <>
        <RefreshWhilePending />
        <p role="status" className="flex items-start gap-2 text-muted-foreground">
          <Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          We&apos;re opening your salary account with our banking partner. This usually takes a few seconds; the
          details will appear here.
        </p>
      </>
    );
  }
  if (account.status === "failed") {
    return (
      <>
        <p className="flex items-start gap-2 text-destructive">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          We couldn&apos;t open your salary account. Try again; if it fails again, contact support.
        </p>
        <RequestAccountButton label="Try again" />
      </>
    );
  }
  if (kycApproved) {
    return (
      <>
        <p className="text-muted-foreground">
          Get a dedicated account number your employer can pay your salary into.
        </p>
        <RequestAccountButton label="Get my salary account" />
      </>
    );
  }
  return (
    <>
      <p className="flex items-start gap-2 text-muted-foreground">
        <Lock aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        Your salary account opens as soon as your identity is verified.
      </p>
      <Button asChild size="lg" variant="outline" className="w-fit">
        <Link href="/verify">Verify your identity</Link>
      </Button>
    </>
  );
}

function ActiveAccount({
  account,
  details,
}: {
  account: SalaryAccount;
  details: NonNullable<SalaryAccount["account"]>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <div className="grid gap-1">
          <p className="text-muted-foreground">Salary account balance</p>
          {account.balance && <HideableAmount text={formatMoney(account.balance)} label="balance" />}
          <p className="text-sm text-muted-foreground">Salary received and not yet split.</p>
        </div>
        <dl className="grid gap-3">
          <div className="grid gap-1">
            <dt className="text-sm text-muted-foreground">Account number</dt>
            <dd>
              <AccountNumberReveal accountNumber={details.accountNumber} label="salary account" />
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-sm text-muted-foreground">Account name</dt>
            <dd className="font-medium">{details.accountName}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-sm text-muted-foreground">Bank</dt>
            <dd className="font-medium">{details.bankName}</dd>
          </div>
        </dl>
        <p className="text-sm text-muted-foreground">Share these details with your employer or payroll team.</p>
      </div>
      <RecentReceipts receipts={account.recentReceipts} />
    </div>
  );
}

function RecentReceipts({ receipts }: { receipts: SalaryAccount["recentReceipts"] }) {
  return (
    <div className="grid content-start gap-3">
      <h3 className="font-medium">Salary received</h3>
      {receipts.length === 0 ? (
        <p className="text-muted-foreground">
          No salary received yet. Payments into your account show up here within a minute.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {receipts.map((receipt) => (
            <li key={receipt.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div className="grid justify-items-start">
                {receipt.origin === "admin_test" ? (
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    PaySplit test pay-in <StatusBadge tone="neutral">Test, not salary</StatusBadge>
                  </span>
                ) : (
                  <span className="font-medium">{receipt.senderName ?? "Incoming transfer"}</span>
                )}
                <span className="text-sm text-muted-foreground">
                  {[receipt.senderBank, formatDateTime(receipt.paidAt)].filter(Boolean).join(" · ")}
                </span>
              </div>
              <span className="font-medium text-success tabular-nums">
                <span className="sr-only">Received </span>+{formatMoney(receipt.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
