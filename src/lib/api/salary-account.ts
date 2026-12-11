import "server-only";

import { z } from "zod";

import { apiRequest, type ClientContext } from "@/lib/api/http";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type SalaryAccount = Schemas["SalaryAccount"];
export type SalaryReceipt = Schemas["SalaryReceipt"];

const moneySchema = z.object({
  amountMinor: z.string().regex(/^-?\d+$/),
  currency: z.string().length(3),
}) satisfies z.ZodType<Schemas["Money"]>;

const salaryAccountSchema = z.object({
  status: z.enum(["not_requested", "pending", "active", "failed"]),
  account: z.object({ accountNumber: z.string(), accountName: z.string(), bankName: z.string() }).nullable(),
  balance: moneySchema.nullable(),
  recentReceipts: z.array(
    z.object({
      id: z.string(),
      amount: moneySchema,
      senderName: z.string().nullable(),
      senderBank: z.string().nullable(),
      narration: z.string().nullable(),
      paidAt: z.string(),
    }),
  ),
}) satisfies z.ZodType<SalaryAccount>;

type Caller = { accessToken: string; client?: ClientContext };

export async function getSalaryAccount({ accessToken }: Caller): Promise<SalaryAccount> {
  const body = await apiRequest({ method: "GET", path: "/v1/salary-account", accessToken });
  return parseOrThrow(salaryAccountSchema, body, "salary account");
}

/** Asks the API to open (or retry opening) the account; it answers while the provider works. */
export async function requestSalaryAccount(caller: Caller): Promise<SalaryAccount> {
  const body = await apiRequest({ method: "POST", path: "/v1/salary-account", ...caller });
  return parseOrThrow(salaryAccountSchema, body, "salary account request");
}
