import type { StatusTone } from "@/components/states/status-badge";
import { CATEGORY_LABELS as BENEFICIARY_CATEGORY_LABELS } from "@/features/beneficiaries/schemas";
import { WALLET_CATEGORY_LABELS } from "@/features/wallets/schemas";
import type { TransactionStatus, TransactionSummary, TransactionType } from "@/lib/api/transactions";

export const TYPE_LABELS: Record<TransactionType, string> = {
  salary_received: "Salary received",
  test_pay_in: "Test pay-in",
  wallet_allocation: "To wallet",
  wallet_withdrawal: "Wallet to salary account",
  beneficiary_transfer: "To beneficiary",
  reversal: "Returned to salary account",
};

export const STATUS: Record<TransactionStatus, { label: string; tone: StatusTone }> = {
  successful: { label: "Successful", tone: "success" },
  pending: { label: "Pending", tone: "info" },
  retrying: { label: "Retrying", tone: "info" },
  failed: { label: "Failed", tone: "danger" },
  reversed: { label: "Reversed", tone: "danger" },
};

const CATEGORY_LABELS: Record<string, string> = {
  ...BENEFICIARY_CATEGORY_LABELS,
  ...WALLET_CATEGORY_LABELS,
  salary: "Salary",
};

/** "Savings" for "savings"; unknown categories are shown as sent. */
export function categoryLabel(category: string | null): string | null {
  if (category === null) return null;
  return CATEGORY_LABELS[category] ?? category;
}

/** The sign shown before an amount, from the user's point of view; internal moves have none. */
export function amountSign(direction: TransactionSummary["direction"]): string {
  if (direction === "in") return "+";
  if (direction === "out") return "−";
  return "";
}

/** A short form of the reference for tables; the full one is on the details page and receipt. */
export function shortReference(id: string): string {
  return id.slice(0, 8).toUpperCase();
}
