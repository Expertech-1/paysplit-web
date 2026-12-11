"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  createBeneficiary,
  deleteBeneficiary,
  resolveAccount,
  updateBeneficiary,
  type Beneficiary,
  type BeneficiaryChanges,
} from "@/lib/api/beneficiaries";
import { readClientContext } from "@/lib/api/client-context";
import { ApiError, type ClientContext } from "@/lib/api/http";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { toFormError, validationError } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

import { BENEFICIARY_ERROR_MESSAGES } from "./messages";
import { DESTINATIONS_PATH } from "./paths";
import {
  accountLookupSchema,
  BENEFICIARY_FIELDS,
  beneficiarySchema,
  type AccountLookupValues,
  type BeneficiaryField,
  type BeneficiaryValues,
} from "./schemas";

type ErrorResult<Field extends string> = Extract<FormResult<Field>, { status: "error" }>;
export type LookupResult = { status: "success"; accountName: string } | ErrorResult<keyof AccountLookupValues>;
export type SaveResult = { status: "success"; id: string } | ErrorResult<BeneficiaryField>;

type Caller = { accessToken: string; client: ClientContext };

/** The holder's name for the account, shown to the user before they save. */
export async function lookUpAccountAction(input: AccountLookupValues): Promise<LookupResult> {
  const parsed = accountLookupSchema.safeParse(input);
  if (!parsed.success) return asError(validationError(parsed.error.issues));
  return run(["bankCode", "accountNumber"], async (caller) => {
    const account = await resolveAccount(parsed.data, caller);
    return { status: "success", accountName: account.accountName };
  });
}

export async function createBeneficiaryAction(input: BeneficiaryValues): Promise<SaveResult> {
  const parsed = beneficiarySchema.safeParse(input);
  if (!parsed.success) return asError(validationError(parsed.error.issues));
  return run(BENEFICIARY_FIELDS, async (caller) => {
    const { narration, ...rest } = parsed.data;
    return saved(await createBeneficiary({ ...rest, ...(narration && { narration }) }, caller));
  });
}

/** Sends only what changed; a new bank or number is checked with the bank again by the API. */
export async function updateBeneficiaryAction(
  id: string,
  current: BeneficiaryValues,
  input: BeneficiaryValues,
): Promise<SaveResult> {
  const parsed = beneficiarySchema.safeParse(input);
  if (!parsed.success) return asError(validationError(parsed.error.issues));
  const changes = Object.fromEntries(
    BENEFICIARY_FIELDS.filter((field) => parsed.data[field] !== current[field]).map((field) => [
      field,
      parsed.data[field],
    ]),
  ) as BeneficiaryChanges;
  if (Object.keys(changes).length === 0) return { status: "success", id };
  return run(BENEFICIARY_FIELDS, async (caller) => saved(await updateBeneficiary(id, changes, caller)));
}

export async function deleteBeneficiaryAction(id: string): Promise<FormResult<never>> {
  const result = await run([], async (caller) => {
    await deleteBeneficiary(id, caller);
    revalidatePath(DESTINATIONS_PATH, "layout");
    return { status: "success" as const, id };
  });
  return result.status === "success" ? { status: "success" } : result;
}

function saved(beneficiary: Beneficiary): { status: "success"; id: string } {
  revalidatePath(DESTINATIONS_PATH, "layout");
  return { status: "success", id: beneficiary.id };
}

async function run<Field extends string, Success extends { status: "success" }>(
  fields: readonly Field[],
  call: (caller: Caller) => Promise<Success>,
): Promise<Success | ErrorResult<Field>> {
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    return await call(caller);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return asError(toFormError(error, fields, BENEFICIARY_ERROR_MESSAGES));
  }
}

function asError<Field extends string>(result: FormResult<Field>): ErrorResult<Field> {
  return result.status === "error" ? result : { status: "error" };
}
