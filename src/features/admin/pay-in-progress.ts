import type { AdminPayIn } from "@/lib/api/admin";

/** The split normally starts within seconds of the provider's confirmation. */
const SPLIT_GRACE_MS = 2 * 60_000;

export type PayInProgress = "awaiting_provider" | "awaiting_split" | "splitting" | "no_split" | "done";

/**
 * Where a test pay-in is. A confirmed pay-in with no split after the grace period was not split:
 * the user had no active rules or nothing was left to split, so the money stayed in the account.
 */
export function payInProgress(payIn: Pick<AdminPayIn, "status" | "confirmedAt" | "split">, now: number): PayInProgress {
  if (payIn.status === "queued" || payIn.status === "pending") return "awaiting_provider";
  if (payIn.status === "failed") return "done";
  if (payIn.split) return payIn.split.status === "pending" ? "splitting" : "done";
  const confirmedAt = payIn.confirmedAt ? Date.parse(payIn.confirmedAt) : now;
  return now - confirmedAt < SPLIT_GRACE_MS ? "awaiting_split" : "no_split";
}

export const isWaiting = (progress: PayInProgress) =>
  progress === "awaiting_provider" || progress === "awaiting_split" || progress === "splitting";
