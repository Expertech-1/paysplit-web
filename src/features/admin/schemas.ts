import { z } from "zod";

import { nairaToKobo } from "@/lib/format/money-input";

// The API is the authority on these rules; checking here only saves a round trip.
export const payInFormSchema = z.object({
  amount: z.string().refine((value) => {
    const kobo = nairaToKobo(value);
    return kobo !== null && kobo !== "0";
  }, "Enter an amount in naira, e.g. 250000 or 250000.50."),
});
export type PayInFormValues = z.infer<typeof payInFormSchema>;

export const payInSchema = payInFormSchema.extend({ userId: z.uuid(), idempotencyKey: z.uuid() });
export type PayInValues = z.infer<typeof payInSchema>;

const name = (label: string) =>
  z.string().trim().min(1, `Enter your ${label}.`).max(100, `Your ${label} must be 100 characters or fewer.`);

export const adminProfileSchema = z.object({
  firstName: name("first name"),
  lastName: name("last name"),
  phoneNumber: z.string().trim().min(1, "Enter your phone number.").max(32, "Use at most 32 characters."),
});
export type AdminProfileValues = z.infer<typeof adminProfileSchema>;
export type AdminProfileField = keyof AdminProfileValues;

/**
 * Page number from the URL (1 when missing or not a number) and the API offset for it. Pages stop
 * where the API's offset limit does, so a hand-edited page number shows an empty page, not an error.
 */
export const PAGE_SIZE = 20;
const MAX_OFFSET = 100_000;
const MAX_PAGE = MAX_OFFSET / PAGE_SIZE + 1;
export function pageFrom(value: string | string[] | undefined): { page: number; offset: number } {
  const page = typeof value === "string" && /^\d{1,6}$/.test(value) ? Math.min(Math.max(Number(value), 1), MAX_PAGE) : 1;
  return { page, offset: (page - 1) * PAGE_SIZE };
}
