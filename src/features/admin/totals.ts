import { formatMoney, type Money } from "@/lib/format/money";

/** Totals per currency as one line; nothing received yet reads as ₦0.00. */
export function formatTotals(totals: readonly Money[]): string {
  if (totals.length === 0) return formatMoney({ amountMinor: "0", currency: "NGN" });
  return totals.map(formatMoney).join(" + ");
}
