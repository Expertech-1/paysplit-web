import "server-only";

import { z } from "zod";

import { apiRequest, type ClientContext } from "@/lib/api/http";
import { moneySchema } from "@/lib/api/money-schema";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type SplitRule = Schemas["SplitRule"];
export type SplitRuleStatus = Schemas["SplitRuleStatus"];
export type NewSplitRule = Schemas["CreateSplitRuleRequest"];
export type SplitRuleChanges = Schemas["UpdateSplitRuleRequest"];

export const splitRuleSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(["draft", "active", "paused"]),
  destination: z.object({
    type: z.enum(["wallet", "beneficiary"]),
    id: z.string(),
    name: z.string(),
    category: z.string(),
  }),
  allocation: z.discriminatedUnion("method", [
    z.object({ method: z.literal("fixed"), amount: moneySchema }),
    z.object({ method: z.literal("percentage"), basisPoints: z.number().int() }),
  ]),
  priority: z.number().int(),
  blockedReason: z.enum(["kyc_required", "salary_account_required"]).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
}) satisfies z.ZodType<SplitRule>;

const splitRuleListSchema = z.object({ rules: z.array(splitRuleSchema) }) satisfies z.ZodType<
  Schemas["SplitRuleList"]
>;

type Caller = { accessToken: string; client?: ClientContext };

const rulePath = (id: string) => `/v1/split-rules/${encodeURIComponent(id)}` as const;

/** In execution order. */
export async function listSplitRules({ accessToken }: Caller): Promise<SplitRule[]> {
  const body = await apiRequest({ method: "GET", path: "/v1/split-rules", accessToken });
  return parseOrThrow(splitRuleListSchema, body, "split rule list").rules;
}

export async function createSplitRule(rule: NewSplitRule, caller: Caller): Promise<SplitRule> {
  const body = await apiRequest({ method: "POST", path: "/v1/split-rules", body: rule, ...caller });
  return parseOrThrow(splitRuleSchema, body, "new split rule");
}

export async function updateSplitRule(id: string, changes: SplitRuleChanges, caller: Caller): Promise<SplitRule> {
  const body = await apiRequest({ method: "PATCH", path: rulePath(id), body: changes, ...caller });
  return parseOrThrow(splitRuleSchema, body, "updated split rule");
}

export async function setSplitRuleActive(id: string, active: boolean, caller: Caller): Promise<SplitRule> {
  const body = await apiRequest({
    method: "POST",
    path: `${rulePath(id)}/${active ? "activate" : "pause"}`,
    ...caller,
  });
  return parseOrThrow(splitRuleSchema, body, "split rule status");
}

export async function deleteSplitRule(id: string, caller: Caller): Promise<void> {
  await apiRequest({ method: "DELETE", path: rulePath(id), ...caller });
}
