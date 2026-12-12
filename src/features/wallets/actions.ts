"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { readClientContext } from "@/lib/api/client-context";
import { ApiError, type ClientContext } from "@/lib/api/http";
import { createWallet, deleteWallet, updateWallet, withdrawFromWallet, type WalletChanges } from "@/lib/api/wallets";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { nairaToKobo } from "@/lib/format/money-input";
import { toFormError, validationError, withFormFieldNames } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

import { DESTINATIONS_PATH } from "@/features/beneficiaries/paths";

import { WALLET_ERROR_MESSAGES } from "./messages";
import { WALLET_FIELDS, walletSchema, withdrawalSchema, type WalletField, type WalletValues, type WithdrawalValues } from "./schemas";

type Caller = { accessToken: string; client: ClientContext };

/** Target in kobo, or null for none. The schema has already checked the text. */
const targetMinor = (target: string) => (target === "" ? null : nairaToKobo(target));

export async function createWalletAction(input: WalletValues): Promise<FormResult<WalletField>> {
  const parsed = walletSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const { name, category, target } = parsed.data;
  return run(WALLET_FIELDS, async (caller) => {
    await createWallet({ name, category, ...(target && { targetMinor: targetMinor(target) }) }, caller);
  }, { targetMinor: "target" });
}

/** Sends only what changed. */
export async function updateWalletAction(
  id: string,
  current: WalletValues,
  input: WalletValues,
): Promise<FormResult<WalletField>> {
  const parsed = walletSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const next = parsed.data;
  const changes: WalletChanges = {
    ...(next.name !== current.name && { name: next.name }),
    ...(next.category !== current.category && { category: next.category }),
    ...(next.target !== current.target && { targetMinor: targetMinor(next.target) }),
  };
  if (Object.keys(changes).length === 0) return { status: "success" };
  return run(WALLET_FIELDS, async (caller) => {
    await updateWallet(id, changes, caller);
  }, { targetMinor: "target" });
}

export async function deleteWalletAction(id: string): Promise<FormResult<never>> {
  return run([], async (caller) => {
    await deleteWallet(id, caller);
  });
}

/** FR-11: the key is made when the dialog opens, so a double submit moves money once. */
export async function withdrawFromWalletAction(
  id: string,
  input: WithdrawalValues,
): Promise<FormResult<"amount">> {
  const parsed = withdrawalSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const { amount, idempotencyKey } = parsed.data;
  return run(["amount"], async (caller) => {
    await withdrawFromWallet(id, { amountMinor: nairaToKobo(amount) ?? "", idempotencyKey }, caller);
  }, { amountMinor: "amount" });
}

/** Calls the API, refreshes the pages that show wallets, and turns errors into form results. */
async function run<Field extends string>(
  fields: readonly Field[],
  call: (caller: Caller) => Promise<void>,
  apiFieldNames: Record<string, Field> = {},
): Promise<FormResult<Field>> {
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    await call(caller);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(withFormFieldNames(error, apiFieldNames), fields, WALLET_ERROR_MESSAGES);
  }
  revalidatePath(DESTINATIONS_PATH, "layout");
  revalidatePath("/dashboard");
  return { status: "success" };
}
