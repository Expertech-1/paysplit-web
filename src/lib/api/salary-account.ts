import "server-only";

import { z } from "zod";

import { apiRequest, type ClientContext } from "@/lib/api/http";
import { moneySchema } from "@/lib/api/money-schema";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type SalaryAccount = Schemas["SalaryAccount"];
export type SalaryReceipt = Schemas["SalaryReceipt"];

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
      origin: z.enum(["collection_account", "admin_test"]),
    }),
  ),
}) satisfies z.ZodType<SalaryAccount>;

type Caller = { accessToken: string; client?: ClientContext };

export async function getSalaryAccount({ accessToken }: Caller): Promise<SalaryAccount> {
  const body = await apiRequest({ method: "GET", path: "/v1/salary-account", accessToken });
  return parseOrThrow(salaryAccountSchema, body, "salary account");
}

export type OpenSalaryAccountInput = Schemas["OpenSalaryAccountRequest"];

/**
 * Opens (or retries opening) the account with the identity number the user verified, which the
 * payment provider needs. The API passes it through and never stores it.
 */
export async function requestSalaryAccount(input: OpenSalaryAccountInput, caller: Caller): Promise<SalaryAccount> {
  const body = await apiRequest({ method: "POST", path: "/v1/salary-account", body: input, ...caller });
  return parseOrThrow(salaryAccountSchema, body, "salary account request");
}
