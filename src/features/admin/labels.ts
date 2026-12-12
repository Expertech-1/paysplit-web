import type { StatusTone } from "@/components/states/status-badge";
import type { AdminPayInSummary, AdminSalaryReceipt, AdminUserSummary, PayInEligibility } from "@/lib/api/admin";

type Label = { label: string; tone: StatusTone };

export const KYC_STATUS: Record<AdminUserSummary["kycStatus"], Label> = {
  approved: { label: "Verified", tone: "success" },
  in_progress: { label: "In progress", tone: "info" },
  action_required: { label: "Action required", tone: "danger" },
  not_started: { label: "Not started", tone: "neutral" },
};

export const SALARY_ACCOUNT_STATUS: Record<AdminUserSummary["salaryAccountStatus"], Label> = {
  active: { label: "Active", tone: "success" },
  pending: { label: "Being opened", tone: "info" },
  failed: { label: "Failed", tone: "danger" },
  not_requested: { label: "None yet", tone: "neutral" },
};

type IneligibleReason = NonNullable<PayInEligibility["reason"]>;
/** FR-30: why a user cannot get a test pay-in. */
export const INELIGIBLE_REASON: Record<IneligibleReason, string> = {
  kyc_not_approved: "Not eligible: identity verification is not approved yet.",
  salary_account_not_active: "Not eligible: no active salary account yet.",
};

/** FR-32: nothing reads as successful until the provider has confirmed the money. */
export const PAY_IN_STATUS: Record<AdminPayInSummary["status"], Label & { detail: string }> = {
  queued: { label: "Queued", tone: "info", detail: "Waiting to be sent to the payment provider." },
  pending: {
    label: "Awaiting confirmation",
    tone: "info",
    detail: "Waiting for the sandbox payment. PaySplit splits the money once the provider confirms it.",
  },
  confirmed: { label: "Confirmed", tone: "success", detail: "The provider confirmed the money arrived." },
  failed: { label: "Failed", tone: "danger", detail: "The provider did not take the pay-in. No money moved." },
};

export const RECEIPT_ORIGIN: Record<AdminSalaryReceipt["origin"], Label> = {
  collection_account: { label: "Salary", tone: "neutral" },
  admin_test: { label: "Test pay-in", tone: "info" },
};

export const SPLIT_STATUS: Record<AdminSalaryReceipt["splitStatus"], Label> = {
  split: { label: "Split", tone: "success" },
  not_split: { label: "Not split yet", tone: "neutral" },
};

/** Audit action prefixes an admin can filter by. */
export const AUDIT_ACTION_GROUPS = [
  { value: "auth", label: "Sign-ins and passwords" },
  { value: "kyc", label: "Identity verification" },
  { value: "split_rule", label: "Split rules" },
  { value: "split", label: "Splits" },
  { value: "transfer", label: "Disbursements" },
  { value: "wallet", label: "Wallets" },
  { value: "beneficiary", label: "Beneficiaries" },
  { value: "salary", label: "Salary received" },
  { value: "salary_account", label: "Salary accounts" },
  { value: "admin", label: "Admin actions" },
] as const;

export const fullName = (person: { firstName: string; lastName: string }) => `${person.firstName} ${person.lastName}`;
