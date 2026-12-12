import type { StatusTone } from "@/components/states/status-badge";
import type { SplitAllocationResult, SplitExecutionSummary, SplitPreview } from "@/lib/api/splits";

type Label = { label: string; tone: StatusTone };

export const EXECUTION_STATUS: Record<SplitExecutionSummary["status"], Label> = {
  successful: { label: "Completed", tone: "success" },
  pending: { label: "In progress", tone: "info" },
  partially_completed: { label: "Partly completed", tone: "danger" },
  failed: { label: "Failed", tone: "danger" },
};

export const ALLOCATION_STATUS: Record<SplitAllocationResult["status"], Label> = {
  successful: { label: "Sent", tone: "success" },
  pending: { label: "Sending", tone: "info" },
  failed: { label: "Failed", tone: "danger" },
  skipped: { label: "Skipped", tone: "neutral" },
};

type TransferStatus = NonNullable<SplitAllocationResult["transfer"]>["status"];
export const TRANSFER_STATUS: Record<TransferStatus, Label> = {
  queued: { label: "Queued", tone: "info" },
  pending: { label: "Waiting on the bank", tone: "info" },
  successful: { label: "Paid", tone: "success" },
  failed: { label: "Failed, money returned", tone: "danger" },
  reversed: { label: "Reversed, money returned", tone: "danger" },
};

export const TRIGGER_LABELS: Record<SplitExecutionSummary["trigger"], string> = {
  automatic: "Salary arrived",
  manual: "Run Now",
  admin_test: "PaySplit test pay-in",
};

type SkipReason = NonNullable<SplitAllocationResult["skipReason"]>;
export const SKIP_REASON: Record<SkipReason, string> = {
  insufficient_funds: "Not enough left after higher-priority rules.",
  rounds_to_zero: "The percentage of this amount rounds down to ₦0.00.",
};

type BlockedReason = NonNullable<SplitPreview["blockedReason"]>;
/** Why Run Now is not available, and the next step. */
export const RUN_BLOCKED: Record<BlockedReason, { text: string; href: string; action: string }> = {
  kyc_required: { text: "Verify your identity to run splits.", href: "/verify", action: "Verify identity" },
  salary_account_required: {
    text: "Get your salary account first. Splits run on salary paid into it.",
    href: "/dashboard",
    action: "Get salary account",
  },
  no_active_rules: { text: "You have no active split rules.", href: "/rules", action: "Set up split rules" },
  nothing_to_split: {
    text: "All the salary in your account has been split. Run Now works once new salary arrives.",
    href: "/dashboard",
    action: "See salary account",
  },
};

/** "December 2026" for the pay cycle "2026-12". */
export function payCycleLabel(payCycle: string): string {
  const [year, month] = payCycle.split("-").map(Number);
  if (!year || !month) return payCycle;
  return new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}
