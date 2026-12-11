import type { BeneficiaryValues } from "@/features/beneficiaries/schemas";
import type { Beneficiary } from "@/lib/api/beneficiaries";

/** A saved beneficiary as the form's starting values. */
export function toFormValues(beneficiary: Beneficiary): BeneficiaryValues {
  return {
    name: beneficiary.name,
    category: beneficiary.category,
    bankCode: beneficiary.bankCode,
    accountNumber: beneficiary.accountNumber,
    narration: beneficiary.narration ?? "",
  };
}
