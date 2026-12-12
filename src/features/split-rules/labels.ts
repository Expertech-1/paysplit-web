import type { StatusTone } from "@/components/states/status-badge";
import { formatMoney, type Money } from "@/lib/format/money";
import { basisPointsToPercent } from "@/lib/format/money-input";

type Allocation = { method: "fixed"; amount: Money } | { method: "percentage"; basisPoints: number };

/** "₦50,000.00" or "25% of salary". */
export function allocationLabel(allocation: Allocation): string {
  return allocation.method === "fixed"
    ? formatMoney(allocation.amount)
    : `${basisPointsToPercent(allocation.basisPoints)}% of salary`;
}

export const RULE_STATUS: Record<"draft" | "active" | "paused", { label: string; tone: StatusTone }> = {
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "neutral" },
  draft: { label: "Draft", tone: "info" },
};

/** FR-17: why an active rule cannot move money yet, and what to do about it. */
export const BLOCKED_REASON: Record<"kyc_required" | "salary_account_required", { text: string; href: string; action: string }> = {
  kyc_required: { text: "Waiting on identity verification.", href: "/verify", action: "Verify identity" },
  salary_account_required: { text: "Waiting on your salary account.", href: "/dashboard", action: "Get salary account" },
};

export const DESTINATION_TYPE_LABELS = { wallet: "Wallet", beneficiary: "Beneficiary" } as const;
