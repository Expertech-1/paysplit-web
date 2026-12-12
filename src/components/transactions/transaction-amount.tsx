import { amountSign } from "@/features/transactions/labels";
import type { TransactionSummary } from "@/lib/api/transactions";
import { formatMoney } from "@/lib/format/money";
import { cn } from "@/lib/utils";

const DIRECTION_TEXT: Record<TransactionSummary["direction"], string> = {
  in: "Money in",
  out: "Money out",
  internal: "Moved between your accounts",
};

const DIRECTION_CLASS: Record<TransactionSummary["direction"], string> = {
  in: "text-success",
  out: "text-destructive",
  internal: "text-primary",
};

/** The amount with its sign; the direction is also spelled out for screen readers, never colour alone. */
export function TransactionAmount({
  transaction,
  className,
}: {
  transaction: Pick<TransactionSummary, "amount" | "direction">;
  className?: string;
}) {
  return (
    <span className={cn("font-medium tabular-nums", DIRECTION_CLASS[transaction.direction], className)}>
      <span className="sr-only">{DIRECTION_TEXT[transaction.direction]}: </span>
      <span aria-hidden="true">{amountSign(transaction.direction)}</span>
      {formatMoney(transaction.amount)}
    </span>
  );
}
