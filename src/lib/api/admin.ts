import "server-only";

import { z } from "zod";

import { userSchema, type User } from "@/lib/api/auth";
import { beneficiarySchema } from "@/lib/api/beneficiaries";
import { apiRequest, type ClientContext } from "@/lib/api/http";
import { kycStatusSchema } from "@/lib/api/kyc";
import { moneySchema } from "@/lib/api/money-schema";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";
import { splitRuleSchema } from "@/lib/api/split-rules";
import { splitExecutionSchema, splitSummarySchema } from "@/lib/api/splits";
import { walletSchema } from "@/lib/api/wallets";

type Schemas = components["schemas"];

export type AdminOverview = Schemas["AdminOverview"];
export type AdminUserSummary = Schemas["AdminUserSummary"];
export type AdminUserList = Schemas["AdminUserList"];
export type AdminUserDetail = Schemas["AdminUserDetail"];
export type AdminSalaryReceipt = Schemas["AdminSalaryReceipt"];
export type AdminSalaryReceiptList = Schemas["AdminSalaryReceiptList"];
export type AdminSalaryReceiptDetail = Schemas["AdminSalaryReceiptDetail"];
export type AdminPayIn = Schemas["AdminPayIn"];
export type AdminPayInSummary = Schemas["AdminPayInSummary"];
export type AdminPayInList = Schemas["AdminPayInList"];
export type AuditEvent = Schemas["AuditEvent"];
export type AuditEventList = Schemas["AuditEventList"];
export type NewAdminPayIn = Schemas["CreateAdminPayInRequest"];
export type AdminProfileUpdate = Schemas["UpdateAdminProfileRequest"];
export type PayInEligibility = Schemas["PayInEligibility"];

const person = z.object({ id: z.string(), firstName: z.string(), lastName: z.string(), email: z.string() });
const kycStatus = z.enum(["not_started", "in_progress", "action_required", "approved"]);
const salaryAccountStatus = z.enum(["not_requested", "pending", "active", "failed"]);
const origin = z.enum(["collection_account", "admin_test"]);

const overviewSchema = z.object({
  users: z.object({ total: z.number().int(), verified: z.number().int(), unverified: z.number().int() }),
  confirmedSalary: z.array(moneySchema),
  confirmedTestPayIns: z.array(moneySchema),
}) satisfies z.ZodType<AdminOverview>;

const eligibilitySchema = z.object({
  eligible: z.boolean(),
  reason: z.enum(["kyc_not_approved", "salary_account_not_active"]).nullable(),
}) satisfies z.ZodType<PayInEligibility>;

const userSummaryFields = {
  ...person.shape,
  emailVerified: z.boolean(),
  kycStatus,
  salaryAccountStatus,
  payInEligibility: eligibilitySchema,
  createdAt: z.string(),
};
const userSummarySchema = z.object(userSummaryFields) satisfies z.ZodType<AdminUserSummary>;

const userListSchema = z.object({
  users: z.array(userSummarySchema),
  total: z.number().int(),
}) satisfies z.ZodType<AdminUserList>;

const receiptFields = {
  id: z.string(),
  amount: moneySchema,
  senderName: z.string().nullable(),
  senderBank: z.string().nullable(),
  narration: z.string().nullable(),
  paidAt: z.string(),
  origin,
  user: person,
  provider: z.string(),
  providerReference: z.string(),
  fee: moneySchema,
  splitStatus: z.enum(["split", "not_split"]),
};
const receiptSchema = z.object(receiptFields) satisfies z.ZodType<AdminSalaryReceipt>;

const receiptListSchema = z.object({
  receipts: z.array(receiptSchema),
  total: z.number().int(),
}) satisfies z.ZodType<AdminSalaryReceiptList>;

const receiptDetailSchema = z.object({
  ...receiptFields,
  adminPayInId: z.string().nullable(),
  split: splitExecutionSchema.nullable(),
}) satisfies z.ZodType<AdminSalaryReceiptDetail>;

const payInFields = {
  id: z.string(),
  status: z.enum(["queued", "pending", "confirmed", "failed"]),
  failureReason: z.string().nullable(),
  // Only an https checkout is linked; anything else is dropped rather than failing the page.
  checkoutUrl: z.url({ protocol: /^https$/ }).nullable().catch(null),
  user: person,
  admin: person.omit({ email: true }),
  submitted: moneySchema,
  confirmed: moneySchema.nullable(),
  salaryReceiptId: z.string().nullable(),
  createdAt: z.string(),
  confirmedAt: z.string().nullable(),
};
const payInSummarySchema = z.object({
  ...payInFields,
  split: splitSummarySchema.nullable(),
}) satisfies z.ZodType<AdminPayInSummary>;
const payInSchema = z.object({ ...payInFields, split: splitExecutionSchema.nullable() }) satisfies z.ZodType<AdminPayIn>;

const payInListSchema = z.object({
  payIns: z.array(payInSummarySchema),
  total: z.number().int(),
}) satisfies z.ZodType<AdminPayInList>;

const userDetailSchema = z.object({
  user: z.object({ ...userSummaryFields, country: z.string().nullable(), phoneNumber: z.string().nullable() }),
  kyc: kycStatusSchema,
  salaryAccount: z.object({
    status: salaryAccountStatus,
    bankName: z.string().nullable(),
    accountName: z.string().nullable(),
    accountNumberLast4: z.string().nullable(),
    balance: moneySchema.nullable(),
  }),
  salaryReceipts: z.array(receiptSchema),
  wallets: z.array(walletSchema),
  beneficiaries: z.array(beneficiarySchema.omit({ accountNumber: true }).extend({ accountNumberLast4: z.string() })),
  splitRules: z.array(splitRuleSchema),
  splits: z.array(splitSummarySchema),
  payIns: z.array(payInSummarySchema),
}) satisfies z.ZodType<AdminUserDetail>;

const auditEventListSchema = z.object({
  events: z.array(
    z.object({
      id: z.string(),
      occurredAt: z.string(),
      action: z.string(),
      actor: z
        .object({ ...person.shape, role: z.enum(["user", "admin"]) })
        .nullable(),
      subjectType: z.string().nullable(),
      subjectId: z.string().nullable(),
      ip: z.string().nullable(),
      userAgent: z.string().nullable(),
      metadata: z.record(z.string(), z.unknown()),
    }),
  ),
  total: z.number().int(),
}) satisfies z.ZodType<AuditEventList>;

type Caller = { accessToken: string; client?: ClientContext };

/** Query string from the set filters only, in a stable order. */
function query(filters: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

const byId = (path: string, id: string) => `/v1/admin/${path}/${encodeURIComponent(id)}` as const;

export type Page = { limit: number; offset: number };

export async function getOverview({ accessToken }: Caller): Promise<AdminOverview> {
  const body = await apiRequest({ method: "GET", path: "/v1/admin/overview", accessToken });
  return parseOrThrow(overviewSchema, body, "admin overview");
}

export async function listUsers(filters: Page & { search?: string }, { accessToken }: Caller): Promise<AdminUserList> {
  const body = await apiRequest({ method: "GET", path: `/v1/admin/users${query(filters)}`, accessToken });
  return parseOrThrow(userListSchema, body, "admin user list");
}

/** The API records each call in the audit log, so it takes the client context. */
export async function getUser(id: string, caller: Caller): Promise<AdminUserDetail> {
  const body = await apiRequest({ method: "GET", path: byId("users", id), ...caller });
  return parseOrThrow(userDetailSchema, body, "admin user");
}

export type ReceiptFilters = Page & {
  search?: string;
  userId?: string;
  origin?: AdminSalaryReceipt["origin"];
  splitStatus?: AdminSalaryReceipt["splitStatus"];
  from?: string;
  to?: string;
};

export async function listReceipts(filters: ReceiptFilters, { accessToken }: Caller): Promise<AdminSalaryReceiptList> {
  const body = await apiRequest({ method: "GET", path: `/v1/admin/salary-receipts${query(filters)}`, accessToken });
  return parseOrThrow(receiptListSchema, body, "salary payments");
}

export async function getReceipt(id: string, { accessToken }: Caller): Promise<AdminSalaryReceiptDetail> {
  const body = await apiRequest({ method: "GET", path: byId("salary-receipts", id), accessToken });
  return parseOrThrow(receiptDetailSchema, body, "salary payment");
}

export async function listPayIns(filters: Page & { userId?: string }, { accessToken }: Caller): Promise<AdminPayInList> {
  const body = await apiRequest({ method: "GET", path: `/v1/admin/pay-ins${query(filters)}`, accessToken });
  return parseOrThrow(payInListSchema, body, "test pay-ins");
}

export async function getPayIn(id: string, { accessToken }: Caller): Promise<AdminPayIn> {
  const body = await apiRequest({ method: "GET", path: byId("pay-ins", id), accessToken });
  return parseOrThrow(payInSchema, body, "test pay-in");
}

/** The same key always returns the same pay-in, so a retried click never pays in twice. */
export async function createPayIn(payIn: NewAdminPayIn, caller: Caller): Promise<AdminPayIn> {
  const body = await apiRequest({ method: "POST", path: "/v1/admin/pay-ins", body: payIn, ...caller });
  return parseOrThrow(payInSchema, body, "new test pay-in");
}

export type AuditFilters = Page & { action?: string; actorUserId?: string; subjectId?: string; from?: string; to?: string };

export async function listAuditEvents(filters: AuditFilters, { accessToken }: Caller): Promise<AuditEventList> {
  const body = await apiRequest({ method: "GET", path: `/v1/admin/audit-events${query(filters)}`, accessToken });
  return parseOrThrow(auditEventListSchema, body, "audit log");
}

export async function updateAdminProfile(profile: AdminProfileUpdate, caller: Caller): Promise<User> {
  const body = await apiRequest({ method: "PUT", path: "/v1/admin/profile", body: profile, ...caller });
  return parseOrThrow(userSchema, body, "admin profile");
}
