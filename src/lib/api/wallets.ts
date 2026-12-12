import "server-only";

import { z } from "zod";

import { apiRequest, type ClientContext } from "@/lib/api/http";
import { moneySchema } from "@/lib/api/money-schema";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type Wallet = Schemas["Wallet"];
export type WalletList = Schemas["WalletList"];
export type WalletCategory = Schemas["WalletCategory"];
export type NewWallet = Schemas["CreateWalletRequest"];
export type WalletChanges = Schemas["UpdateWalletRequest"];

export const walletSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(["savings", "emergency", "rent", "education", "travel", "business", "other"]),
  balance: moneySchema,
  target: moneySchema.nullable(),
  targetProgressBps: z.number().int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
}) satisfies z.ZodType<Wallet>;

const walletListSchema = z.object({
  wallets: z.array(walletSchema),
  totalBalance: moneySchema.nullable(),
}) satisfies z.ZodType<WalletList>;

type Caller = { accessToken: string; client?: ClientContext };

const walletPath = (id: string) => `/v1/wallets/${encodeURIComponent(id)}` as const;

export async function listWallets({ accessToken }: Caller): Promise<WalletList> {
  const body = await apiRequest({ method: "GET", path: "/v1/wallets", accessToken });
  return parseOrThrow(walletListSchema, body, "wallet list");
}

export async function createWallet(wallet: NewWallet, caller: Caller): Promise<Wallet> {
  const body = await apiRequest({ method: "POST", path: "/v1/wallets", body: wallet, ...caller });
  return parseOrThrow(walletSchema, body, "new wallet");
}

export async function updateWallet(id: string, changes: WalletChanges, caller: Caller): Promise<Wallet> {
  const body = await apiRequest({ method: "PATCH", path: walletPath(id), body: changes, ...caller });
  return parseOrThrow(walletSchema, body, "updated wallet");
}

export async function deleteWallet(id: string, caller: Caller): Promise<void> {
  await apiRequest({ method: "DELETE", path: walletPath(id), ...caller });
}

/** FR-11: moves money back to the salary account; the key makes a retried request safe. */
export async function withdrawFromWallet(
  id: string,
  withdrawal: Schemas["WithdrawFromWalletRequest"],
  caller: Caller,
): Promise<Wallet> {
  const body = await apiRequest({
    method: "POST",
    path: `${walletPath(id)}/withdrawals`,
    body: withdrawal,
    ...caller,
  });
  return parseOrThrow(walletSchema, body, "wallet after withdrawal");
}
