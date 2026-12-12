import "server-only";

import { z } from "zod";

import { apiRequest, type ClientContext } from "@/lib/api/http";
import { moneySchema } from "@/lib/api/money-schema";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type SplitExecution = Schemas["SplitExecution"];
export type SplitExecutionSummary = Schemas["SplitExecutionSummary"];
export type SplitAllocationResult = Schemas["SplitAllocationResult"];
export type SplitPreview = Schemas["SplitPreview"];

const destinationSchema = z.object({
  type: z.enum(["wallet", "beneficiary"]),
  id: z.string(),
  name: z.string(),
});
const skipReasonSchema = z.enum(["insufficient_funds", "rounds_to_zero"]);

const summaryFields = {
  id: z.string(),
  trigger: z.enum(["automatic", "manual", "admin_test"]),
  payCycle: z.string(),
  status: z.enum(["pending", "successful", "partially_completed", "failed"]),
  salary: moneySchema,
  totals: z.object({
    toWallets: moneySchema,
    toBeneficiaries: moneySchema,
    pending: moneySchema,
    remaining: moneySchema,
  }),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
};

const allocationSchema = z.object({
  id: z.string(),
  ruleId: z.string(),
  ruleName: z.string(),
  priority: z.number().int(),
  method: z.enum(["fixed", "percentage"]),
  basisPoints: z.number().int().nullable(),
  destination: destinationSchema,
  requested: moneySchema,
  allocated: moneySchema,
  availableAtTurn: moneySchema,
  status: z.enum(["pending", "successful", "failed", "skipped"]),
  skipReason: skipReasonSchema.nullable(),
  transfer: z
    .object({
      status: z.enum(["queued", "pending", "successful", "failed", "reversed"]),
      reference: z.string(),
      providerReference: z.string().nullable(),
      bankName: z.string(),
      accountNumberLast4: z.string(),
      accountName: z.string(),
      fee: moneySchema.nullable(),
      failureReason: z.string().nullable(),
      completedAt: z.string().nullable(),
    })
    .nullable(),
}) satisfies z.ZodType<SplitAllocationResult>;

export const splitSummarySchema = z.object(summaryFields) satisfies z.ZodType<SplitExecutionSummary>;
export const splitExecutionSchema = z.object({
  ...summaryFields,
  allocations: z.array(allocationSchema),
}) satisfies z.ZodType<SplitExecution>;

const previewSchema = z.object({
  available: moneySchema.nullable(),
  blockedReason: z.enum(["kyc_required", "salary_account_required", "no_active_rules", "nothing_to_split"]).nullable(),
  allocations: z.array(
    z.object({
      ruleId: z.string(),
      ruleName: z.string(),
      priority: z.number().int(),
      destination: destinationSchema,
      requested: moneySchema,
      outcome: z.enum(["allocate", "skip"]),
      skipReason: skipReasonSchema.nullable(),
    }),
  ),
  allocated: moneySchema.nullable(),
  remaining: moneySchema.nullable(),
}) satisfies z.ZodType<SplitPreview>;

type Caller = { accessToken: string; client?: ClientContext };

export async function listSplits({ accessToken }: Caller): Promise<SplitExecutionSummary[]> {
  const body = await apiRequest({ method: "GET", path: "/v1/splits?limit=50", accessToken });
  return parseOrThrow(z.object({ executions: z.array(splitSummarySchema) }), body, "split history").executions;
}

export async function getSplit(id: string, { accessToken }: Caller): Promise<SplitExecution> {
  const body = await apiRequest({ method: "GET", path: `/v1/splits/${encodeURIComponent(id)}`, accessToken });
  return parseOrThrow(splitExecutionSchema, body, "split");
}

export async function previewSplit({ accessToken }: Caller): Promise<SplitPreview> {
  const body = await apiRequest({ method: "GET", path: "/v1/splits/preview", accessToken });
  return parseOrThrow(previewSchema, body, "split preview");
}

/** Run Now. The same key always returns the same run, so a retried click never splits twice. */
export async function runSplit(idempotencyKey: string, caller: Caller): Promise<SplitExecution> {
  const body = await apiRequest({ method: "POST", path: "/v1/splits/run", body: { idempotencyKey }, ...caller });
  return parseOrThrow(splitExecutionSchema, body, "split run");
}
