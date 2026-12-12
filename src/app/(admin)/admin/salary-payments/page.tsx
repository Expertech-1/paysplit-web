import type { Metadata } from "next";

import { FilterForm, FilterInput, FilterSelect } from "@/components/admin/filter-form";
import { Pagination } from "@/components/admin/pagination";
import { ReceiptsTable } from "@/components/admin/receipts-table";
import { EmptyState, Section } from "@/components/admin/section";
import { PageHeader } from "@/components/layout/page-header";
import { dayParam, lagosDayRange, oneOf, textParam } from "@/features/admin/filters";
import { RECEIPT_ORIGIN, SPLIT_STATUS } from "@/features/admin/labels";
import { ADMIN_PATH, ADMIN_SALARY_PAYMENTS_PATH } from "@/features/admin/paths";
import { PAGE_SIZE, pageFrom } from "@/features/admin/schemas";
import { adminCaller } from "@/features/admin/server";
import { listReceipts, type AdminSalaryReceipt } from "@/lib/api/admin";

export const metadata: Metadata = { title: "Salary payments" };

const ORIGINS = Object.keys(RECEIPT_ORIGIN) as AdminSalaryReceipt["origin"][];
const SPLIT_STATUSES = Object.keys(SPLIT_STATUS) as AdminSalaryReceipt["splitStatus"][];

/** FR-31: every confirmed salary payment and test pay-in across users. */
export default async function AdminSalaryPaymentsPage({ searchParams }: PageProps<"/admin/salary-payments">) {
  const params = await searchParams;
  const filters = {
    search: textParam(params.search),
    origin: oneOf(params.origin, ORIGINS),
    splitStatus: oneOf(params.splitStatus, SPLIT_STATUSES),
    from: dayParam(params.from),
    to: dayParam(params.to),
  };
  const { page, offset } = pageFrom(params.page);
  const { receipts, total } = await listReceipts(
    { ...filters, ...lagosDayRange(filters.from, filters.to), limit: PAGE_SIZE, offset },
    await adminCaller(),
  );
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="grid gap-6">
      <PageHeader title="Salary payments" crumbs={[{ label: "Admin", href: ADMIN_PATH }, { label: "Salary payments" }]} />
      <Section title={`${total} ${total === 1 ? "payment" : "payments"}`}>
        <FilterForm path={ADMIN_SALARY_PAYMENTS_PATH} label="Filter salary payments">
          <FilterInput label="User or provider reference" name="search" defaultValue={filters.search} />
          <FilterSelect
            label="Type"
            name="origin"
            defaultValue={filters.origin}
            options={ORIGINS.map((value) => ({ value, label: RECEIPT_ORIGIN[value].label }))}
          />
          <FilterSelect
            label="Split"
            name="splitStatus"
            defaultValue={filters.splitStatus}
            options={SPLIT_STATUSES.map((value) => ({ value, label: SPLIT_STATUS[value].label }))}
          />
          <FilterInput label="Paid from" name="from" type="date" defaultValue={filters.from} />
          <FilterInput label="Paid to" name="to" type="date" defaultValue={filters.to} />
        </FilterForm>
        {receipts.length === 0 ? (
          <EmptyState title={filtered ? "No payments match" : "No salary payments yet"}>
            {filtered
              ? "Try other filters, or clear them."
              : "Payments appear here once the provider confirms money arrived in a user's salary account."}
          </EmptyState>
        ) : (
          <ReceiptsTable receipts={receipts} />
        )}
        <Pagination page={page} total={total} path={ADMIN_SALARY_PAYMENTS_PATH} params={filters} />
      </Section>
    </div>
  );
}
