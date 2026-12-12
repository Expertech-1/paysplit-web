import "server-only";

import { z } from "zod";

import { apiDownload, apiRequest, type ApiFile, type ClientContext } from "@/lib/api/http";
import { moneySchema } from "@/lib/api/money-schema";
import { parseOrThrow } from "@/lib/api/parse";
import type { components, paths } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type Transaction = Schemas["Transaction"];
export type TransactionSummary = Schemas["TransactionSummary"];
export type TransactionType = Schemas["TransactionType"];
export type TransactionStatus = Schemas["TransactionStatus"];
export type TransactionFilters = NonNullable<paths["/v1/transactions"]["get"]["parameters"]["query"]>;
export type StatementRequest = paths["/v1/statements"]["get"]["parameters"]["query"];

export const TRANSACTION_TYPES = [
  "salary_received",
  "test_pay_in",
  "wallet_allocation",
  "wallet_withdrawal",
  "beneficiary_transfer",
  "reversal",
] as const satisfies readonly TransactionType[];

export const TRANSACTION_STATUSES = [
  "pending",
  "retrying",
  "successful",
  "failed",
  "reversed",
] as const satisfies readonly TransactionStatus[];

const partySchema = z.object({
  type: z.enum(["salary_account", "wallet", "beneficiary", "external"]),
  id: z.string().nullable(),
  name: z.string(),
  detail: z.string().nullable(),
});

const summaryFields = {
  id: z.string(),
  type: z.enum(TRANSACTION_TYPES),
  status: z.enum(TRANSACTION_STATUSES),
  direction: z.enum(["in", "out", "internal"]),
  amount: moneySchema,
  description: z.string(),
  category: z.string().nullable(),
  source: partySchema,
  destination: partySchema,
  receiptAvailable: z.boolean(),
  createdAt: z.string(),
};

const summarySchema = z.object(summaryFields) satisfies z.ZodType<TransactionSummary>;

const transactionSchema = z.object({
  ...summaryFields,
  providerReference: z.string().nullable(),
  fee: moneySchema.nullable(),
  statusNote: z.string().nullable(),
  split: z
    .object({
      executionId: z.string(),
      ruleId: z.string(),
      ruleName: z.string(),
    })
    .nullable(),
  relatedTransactionId: z.string().nullable(),
  narration: z.string().nullable(),
  completedAt: z.string().nullable(),
}) satisfies z.ZodType<Transaction>;

const listSchema = z.object({
  transactions: z.array(summarySchema),
  total: z.number().int(),
});

type Caller = { accessToken: string; client?: ClientContext };

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined) search.set(key, String(value));
  return search.toString();
}

export async function listTransactions(
  filters: TransactionFilters,
  { accessToken }: Caller,
): Promise<{ transactions: TransactionSummary[]; total: number }> {
  const body = await apiRequest({
    method: "GET",
    path: `/v1/transactions?${query(filters)}`,
    accessToken,
  });
  return parseOrThrow(listSchema, body, "transaction history");
}

export async function getTransaction(id: string, { accessToken }: Caller): Promise<Transaction> {
  const body = await apiRequest({
    method: "GET",
    path: `/v1/transactions/${encodeURIComponent(id)}`,
    accessToken,
  });
  return parseOrThrow(transactionSchema, body, "transaction");
}

export function downloadReceipt(id: string, caller: Caller): Promise<ApiFile> {
  return apiDownload({
    path: `/v1/transactions/${encodeURIComponent(id)}/receipt`,
    ...caller,
  });
}

export function downloadStatement(request: StatementRequest, caller: Caller): Promise<ApiFile> {
  return apiDownload({ path: `/v1/statements?${query(request)}`, ...caller });
}
