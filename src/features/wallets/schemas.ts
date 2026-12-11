import { z } from "zod";

import { nairaToKobo } from "@/lib/format/money-input";

// The API is the authority on these rules; checking here only saves a round trip.
export const WALLET_CATEGORY_LABELS = {
  savings: "Savings",
  emergency: "Emergency",
  rent: "Rent",
  education: "Education",
  travel: "Travel",
  business: "Business",
  other: "Other",
} as const;

export type WalletCategoryValue = keyof typeof WALLET_CATEGORY_LABELS;

const CATEGORY_VALUES = Object.keys(WALLET_CATEGORY_LABELS) as [WalletCategoryValue, ...WalletCategoryValue[]];

const positiveNaira = (message: string) =>
  z.string().refine((value) => {
    const kobo = nairaToKobo(value);
    return kobo !== null && kobo !== "0";
  }, message);

export const walletSchema = z.object({
  name: z.string().trim().min(1, "Enter a wallet name.").max(60, "Use at most 60 characters."),
  category: z.enum(CATEGORY_VALUES, "Choose a category."),
  /** Naira as typed; empty means no target. */
  target: z.union([z.literal(""), positiveNaira("Enter an amount in naira, e.g. 150000 or 150000.50.")]),
});

export type WalletValues = z.infer<typeof walletSchema>;
export type WalletField = keyof WalletValues;
export const WALLET_FIELDS: readonly WalletField[] = ["name", "category", "target"];

export const withdrawalFormSchema = z.object({
  amount: positiveNaira("Enter an amount in naira, e.g. 5000."),
});

export type WithdrawalFormValues = z.infer<typeof withdrawalFormSchema>;

export const withdrawalSchema = withdrawalFormSchema.extend({
  idempotencyKey: z.uuid(),
});

export type WithdrawalValues = z.infer<typeof withdrawalSchema>;
