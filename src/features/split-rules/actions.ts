"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { readClientContext } from "@/lib/api/client-context";
import { ApiError, type ClientContext } from "@/lib/api/http";
import {
  createSplitRule,
  deleteSplitRule,
  setSplitRuleActive,
  updateSplitRule,
  type SplitRuleChanges,
} from "@/lib/api/split-rules";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { toFormError, validationError, withFormFieldNames } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

import { SPLIT_RULE_ERROR_MESSAGES } from "./messages";
import { SPLIT_RULES_PATH } from "./paths";
import {
  parseDestination,
  SPLIT_RULE_FIELDS,
  splitRuleSchema,
  toAllocation,
  type SplitRuleField,
  type SplitRuleValues,
} from "./schemas";

type Caller = { accessToken: string; client: ClientContext };

/** API field names mapped onto the form's. */
const FORM_FIELDS: Record<string, SplitRuleField> = {
  destinationId: "destination",
  destinationType: "destination",
  "allocation.amountMinor": "value",
  "allocation.basisPoints": "value",
};

/** Saves a draft (FR-16): nothing moves until the user activates it. */
export async function createSplitRuleAction(input: SplitRuleValues): Promise<FormResult<SplitRuleField>> {
  const parsed = splitRuleSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const { name, destination, priority } = parsed.data;
  const { type, id } = parseDestination(destination);
  return run(SPLIT_RULE_FIELDS, (caller) =>
    createSplitRule(
      {
        name,
        destinationType: type,
        destinationId: id,
        allocation: toAllocation(parsed.data),
        priority: Number(priority),
      },
      caller,
    ),
  );
}

/** Sends only what changed; the destination of a rule is fixed. */
export async function updateSplitRuleAction(
  id: string,
  current: SplitRuleValues,
  input: SplitRuleValues,
): Promise<FormResult<SplitRuleField>> {
  const parsed = splitRuleSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const next = parsed.data;
  const changes: SplitRuleChanges = {
    ...(next.name !== current.name && { name: next.name }),
    ...(next.priority !== current.priority && { priority: Number(next.priority) }),
    ...((next.method !== current.method || next.value !== current.value) && { allocation: toAllocation(next) }),
  };
  if (Object.keys(changes).length === 0) return { status: "success" };
  return run(SPLIT_RULE_FIELDS, (caller) => updateSplitRule(id, changes, caller));
}

/** Activate (after the user's review) or pause a rule. */
export async function setSplitRuleActiveAction(id: string, active: boolean): Promise<FormResult<never>> {
  return run([], (caller) => setSplitRuleActive(id, active, caller));
}

export async function deleteSplitRuleAction(id: string): Promise<FormResult<never>> {
  return run([], (caller) => deleteSplitRule(id, caller));
}

async function run<Field extends string>(
  fields: readonly Field[],
  call: (caller: Caller) => Promise<unknown>,
): Promise<FormResult<Field>> {
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    await call(caller);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(withFormFieldNames(error, FORM_FIELDS), fields, SPLIT_RULE_ERROR_MESSAGES);
  }
  revalidatePath(SPLIT_RULES_PATH);
  return { status: "success" };
}
