import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/states/status-badge";
import { TransactionAmount } from "@/components/transactions/transaction-amount";
import { categoryLabel, shortReference, STATUS, TYPE_LABELS } from "@/features/transactions/labels";
import { transactionPath } from "@/features/transactions/paths";
import type { TransactionSummary } from "@/lib/api/transactions";
import { formatDateTime } from "@/lib/format/date";

const HEAD = "px-4 py-3 font-medium";
const CELL = "px-4 py-3";

/** FR-22: one row per movement of the user's money, each opening its details. */
export function TransactionsTable({ transactions }: { transactions: TransactionSummary[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[880px] text-left text-sm">
        <caption className="sr-only">Transactions, newest first</caption>
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th scope="col" className={HEAD}>
              Reference
            </th>
            <th scope="col" className={HEAD}>
              Description
            </th>
            <th scope="col" className={HEAD}>
              Category
            </th>
            <th scope="col" className={HEAD}>
              Date
            </th>
            <th scope="col" className={HEAD}>
              Status
            </th>
            <th scope="col" className={`${HEAD} text-right`}>
              Amount
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {transactions.map((transaction) => {
            const status = STATUS[transaction.status];
            const category = categoryLabel(transaction.category);
            return (
              <tr key={transaction.id} className="hover:bg-muted/50">
                <td className={`${CELL} font-mono text-muted-foreground`}>{shortReference(transaction.id)}</td>
                <th scope="row" className={`${CELL} font-normal`}>
                  <Link
                    href={transactionPath(transaction.id)}
                    className="group inline-flex items-center gap-1 font-medium text-foreground hover:text-primary hover:underline"
                  >
                    {transaction.description}
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 text-muted-foreground group-hover:text-primary"
                    />
                  </Link>
                  <span className="block text-muted-foreground">{TYPE_LABELS[transaction.type]}</span>
                </th>
                <td className={CELL}>
                  {category && <span className="inline-flex rounded-md border px-2 py-0.5">{category}</span>}
                </td>
                <td className={`${CELL} whitespace-nowrap`}>{formatDateTime(transaction.createdAt)}</td>
                <td className={CELL}>
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                </td>
                <td className={`${CELL} text-right whitespace-nowrap`}>
                  <TransactionAmount transaction={transaction} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
