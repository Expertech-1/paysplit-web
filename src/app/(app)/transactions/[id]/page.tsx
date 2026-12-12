import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { FormAlert } from "@/components/form/form-alert";
import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/states/status-badge";
import { TransactionAmount } from "@/components/transactions/transaction-amount";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { splitPath } from "@/features/splits/paths";
import { categoryLabel, STATUS, TYPE_LABELS } from "@/features/transactions/labels";
import { receiptPath, transactionPath, TRANSACTIONS_PATH } from "@/features/transactions/paths";
import { DOWNLOAD_ERRORS } from "@/features/transactions/statement";
import { ApiError } from "@/lib/api/http";
import { getTransaction, type Transaction } from "@/lib/api/transactions";
import { requireAccessToken } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { oneOf } from "@/lib/list-params";

export const metadata: Metadata = { title: "Transaction details" };

const AMOUNT_LABEL: Record<Transaction["direction"], string> = {
  in: "Amount received",
  out: "Amount sent",
  internal: "Amount moved",
};

const DOWNLOAD_ERROR_KEYS = Object.keys(DOWNLOAD_ERRORS) as (keyof typeof DOWNLOAD_ERRORS)[];

const party = ({ name, detail }: Transaction["source"]) => (detail ? `${name}, ${detail}` : name);

/** FR-23: one transaction in full, with its receipt once it is successful. */
export default async function TransactionPage({ params, searchParams }: PageProps<"/transactions/[id]">) {
  const { id } = await params;
  const transaction = await loadTransaction(id, await requireAccessToken());
  const downloadError = oneOf((await searchParams).downloadError, DOWNLOAD_ERROR_KEYS);
  const status = STATUS[transaction.status];

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Transaction details"
        crumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Transactions", href: TRANSACTIONS_PATH },
          { label: transaction.description },
        ]}
      />
      <article
        aria-labelledby="amount-label"
        className="mx-auto grid w-full max-w-2xl gap-6 rounded-2xl border bg-card p-4 md:p-8"
      >
        <header className="grid justify-items-center gap-2 border-b pb-6 text-center">
          <p id="amount-label" className="text-muted-foreground">
            {AMOUNT_LABEL[transaction.direction]}
          </p>
          <TransactionAmount transaction={transaction} className="text-4xl font-semibold" />
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          <p className="font-medium">{transaction.description}</p>
        </header>
        {transaction.statusNote && (
          <Alert
            variant={transaction.status === "failed" || transaction.status === "reversed" ? "destructive" : "default"}
          >
            <AlertDescription>{transaction.statusNote}</AlertDescription>
          </Alert>
        )}
        <dl className="grid gap-4">
          {detailsOf(transaction).map(([term, value]) => (
            <div key={term} className="grid gap-1 sm:grid-cols-[12rem_1fr] sm:gap-4">
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="break-words sm:text-right">{value}</dd>
            </div>
          ))}
        </dl>
        <footer className="grid justify-items-end gap-3 border-t pt-6">
          {transaction.receiptAvailable ? (
            <>
              <FormAlert message={downloadError && DOWNLOAD_ERRORS[downloadError]} />
              <Button asChild size="lg">
                <a href={receiptPath(transaction.id)}>
                  <Download aria-hidden="true" />
                  Download receipt (PDF)
                </a>
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{DOWNLOAD_ERRORS.not_ready}</p>
          )}
        </footer>
      </article>
    </div>
  );
}

type Detail = [term: string, value: React.ReactNode];

/** The rows of the details list; rows with nothing to show are left out. */
function detailsOf(transaction: Transaction): Detail[] {
  const category = categoryLabel(transaction.category);
  const { split, fee, providerReference, relatedTransactionId, completedAt } = transaction;
  const rows: (Detail | false | null)[] = [
    [
      "Reference",
      <span key="reference" className="font-mono break-all">
        {transaction.id}
      </span>,
    ],
    ["Type", TYPE_LABELS[transaction.type]],
    ["From", party(transaction.source)],
    ["To", party(transaction.destination)],
    category !== null && ["Category", category],
    ["Date and time", formatDateTime(transaction.createdAt)],
    completedAt !== null && completedAt !== transaction.createdAt && ["Completed", formatDateTime(completedAt)],
    split && [
      "Split rule",
      <Link key="split" href={splitPath(split.executionId)} className="text-primary underline">
        {split.ruleName}
      </Link>,
    ],
    transaction.narration !== null && ["Narration", transaction.narration],
    providerReference !== null && [
      "Provider reference",
      <span key="provider" className="break-all">
        {providerReference}
      </span>,
    ],
    fee && ["Provider fee", `${formatMoney(fee)}, paid by PaySplit`],
    relatedTransactionId !== null && [
      transaction.type === "reversal" ? "Original transfer" : "Money returned in",
      <Link key="related" href={transactionPath(relatedTransactionId)} className="text-primary underline">
        View transaction
      </Link>,
    ],
  ];
  return rows.filter((row): row is Detail => Boolean(row));
}

async function loadTransaction(id: string, accessToken: string): Promise<Transaction> {
  try {
    return await getTransaction(id, { accessToken });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}
