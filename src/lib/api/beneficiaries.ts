import "server-only";

import { z } from "zod";

import { apiRequest, type ClientContext } from "@/lib/api/http";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type Bank = Schemas["Bank"];
export type ResolvedAccount = Schemas["ResolvedAccount"];
export type Beneficiary = Schemas["Beneficiary"];
export type BeneficiaryCategory = Schemas["BeneficiaryCategory"];
export type NewBeneficiary = Schemas["CreateBeneficiaryRequest"];
export type BeneficiaryChanges = Schemas["UpdateBeneficiaryRequest"];

const bankListSchema = z.object({
  banks: z.array(z.object({ code: z.string(), name: z.string() })),
}) satisfies z.ZodType<Schemas["BankList"]>;

const resolvedAccountSchema = z.object({
  bankCode: z.string(),
  bankName: z.string(),
  accountName: z.string(),
}) satisfies z.ZodType<ResolvedAccount>;

export const beneficiarySchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(["family", "personal", "rent", "utilities", "education", "bills", "other"]),
  bankCode: z.string(),
  bankName: z.string(),
  accountNumber: z.string(),
  accountName: z.string(),
  narration: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
}) satisfies z.ZodType<Beneficiary>;

const beneficiaryListSchema = z.object({
  beneficiaries: z.array(beneficiarySchema),
}) satisfies z.ZodType<Schemas["BeneficiaryList"]>;

type Caller = { accessToken: string; client?: ClientContext };

// A bank lookup waits on the bank network through the payment provider.
const LOOKUP_TIMEOUT_MS = 30_000;

export async function listBanks({ accessToken }: Caller): Promise<Bank[]> {
  const body = await apiRequest({ method: "GET", path: "/v1/banks", accessToken });
  return parseOrThrow(bankListSchema, body, "bank list").banks;
}

/** The bank list, or null when the provider cannot be reached: pages still show saved data. */
export async function listBanksIfAvailable(caller: Caller): Promise<Bank[] | null> {
  try {
    return await listBanks(caller);
  } catch (error) {
    console.error("Bank list could not be loaded", { error: error instanceof Error ? error.name : "unknown" });
    return null;
  }
}

export async function resolveAccount(
  account: { bankCode: string; accountNumber: string },
  caller: Caller,
): Promise<ResolvedAccount> {
  const body = await apiRequest({
    method: "POST",
    path: "/v1/banks/resolve",
    body: account,
    timeoutMs: LOOKUP_TIMEOUT_MS,
    ...caller,
  });
  return parseOrThrow(resolvedAccountSchema, body, "account lookup");
}

export async function listBeneficiaries({ accessToken }: Caller): Promise<Beneficiary[]> {
  const body = await apiRequest({ method: "GET", path: "/v1/beneficiaries", accessToken });
  return parseOrThrow(beneficiaryListSchema, body, "beneficiary list").beneficiaries;
}

export async function getBeneficiary(id: string, { accessToken }: Caller): Promise<Beneficiary> {
  const body = await apiRequest({ method: "GET", path: `/v1/beneficiaries/${encodeURIComponent(id)}`, accessToken });
  return parseOrThrow(beneficiarySchema, body, "beneficiary");
}

export async function createBeneficiary(beneficiary: NewBeneficiary, caller: Caller): Promise<Beneficiary> {
  const body = await apiRequest({
    method: "POST",
    path: "/v1/beneficiaries",
    body: beneficiary,
    timeoutMs: LOOKUP_TIMEOUT_MS,
    ...caller,
  });
  return parseOrThrow(beneficiarySchema, body, "new beneficiary");
}

export async function updateBeneficiary(id: string, changes: BeneficiaryChanges, caller: Caller): Promise<Beneficiary> {
  const body = await apiRequest({
    method: "PATCH",
    path: `/v1/beneficiaries/${encodeURIComponent(id)}`,
    body: changes,
    timeoutMs: LOOKUP_TIMEOUT_MS,
    ...caller,
  });
  return parseOrThrow(beneficiarySchema, body, "updated beneficiary");
}

export async function deleteBeneficiary(id: string, caller: Caller): Promise<void> {
  await apiRequest({ method: "DELETE", path: `/v1/beneficiaries/${encodeURIComponent(id)}`, ...caller });
}
