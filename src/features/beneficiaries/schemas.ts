import { z } from "zod";

// The API is the authority on these rules; checking here only saves a round trip.
export const CATEGORY_LABELS = {
  family: "Family",
  personal: "Personal",
  rent: "Rent",
  utilities: "Utilities",
  education: "Education",
  bills: "Bills",
  other: "Other",
} as const;

export type CategoryValue = keyof typeof CATEGORY_LABELS;

const CATEGORY_VALUES = Object.keys(CATEGORY_LABELS) as [CategoryValue, ...CategoryValue[]];

export const accountLookupSchema = z.object({
  bankCode: z.string().min(1, "Choose the bank."),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Enter the 10-digit account number, numbers only."),
});

export type AccountLookupValues = z.infer<typeof accountLookupSchema>;

export const beneficiarySchema = accountLookupSchema.extend({
  name: z.string().trim().min(1, "Enter a name you'll recognise.").max(80, "Use at most 80 characters."),
  category: z.enum(CATEGORY_VALUES, "Choose a category."),
  narration: z.string().trim().max(100, "Use at most 100 characters."),
});

export type BeneficiaryValues = z.infer<typeof beneficiarySchema>;
export type BeneficiaryField = keyof BeneficiaryValues;

export const BENEFICIARY_FIELDS: readonly BeneficiaryField[] = [
  "name",
  "category",
  "bankCode",
  "accountNumber",
  "narration",
];
