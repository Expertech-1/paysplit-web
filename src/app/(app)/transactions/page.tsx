import type { Metadata } from "next";

import { FilterForm, FilterInput, FilterSelect } from "@/components/lists/filter-form";
import { Pagination } from "@/components/lists/pagination";
import { EmptyState, Section } from "@/components/lists/section";
import { FormAlert } from "@/components/form/form-alert";
import { PageHeader } from "@/components/layout/page-header";
import { StatementDialog } from "@/components/transactions/statement-dialog";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { STATUS, TYPE_LABELS } from "@/features/transactions/labels";
import { TRANSACTIONS_PATH } from "@/features/transactions/paths";
import { defaultStatementPeriod, DOWNLOAD_ERRORS } from "@/features/transactions/statement";
import { listBeneficiaries } from "@/lib/api/beneficiaries";
import { listTransactions, TRANSACTION_STATUSES, TRANSACTION_TYPES } from "@/lib/api/transactions";
import { listWallets } from "@/lib/api/wallets";
import { requireAccessToken } from "@/lib/auth/session";
import { dayParam, oneOf, PAGE_SIZE, pageFrom, textParam } from "@/lib/list-params";

export const metadata: Metadata = { title: "Transactions" };

/** A range picked backwards is read the right way round rather than refused. */
function dayRange(from: string | undefined, to: string | undefined) {
  return from && to && from > to ? { from: to, to: from } : { from, to };
}

const DOWNLOAD_ERROR_KEYS = Object.keys(DOWNLOAD_ERRORS) as (keyof typeof DOWNLOAD_ERRORS)[];

/** FR-22: every movement of the user's salary, searchable and filterable, with statements. */
export default async function TransactionsPage({ searchParams }: PageProps<"/transactions">) {
  const params = await searchParams;
  const caller = { accessToken: await requireAccessToken() };
  const [{ wallets }, beneficiaries] = await Promise.all([listWallets(caller), listBeneficiaries(caller)]);
  const filters = {
    search: textParam(params.search),
    type: oneOf(params.type, TRANSACTION_TYPES),
    status: oneOf(params.status, TRANSACTION_STATUSES),
    walletId: oneOf(
      params.walletId,
      wallets.map((wallet) => wallet.id),
    ),
    beneficiaryId: oneOf(
      params.beneficiaryId,
      beneficiaries.map((beneficiary) => beneficiary.id),
    ),
    ...dayRange(dayParam(params.from), dayParam(params.to)),
  };
  const { page, offset } = pageFrom(params.page);
  const { transactions, total } = await listTransactions({ ...filters, limit: PAGE_SIZE, offset }, caller);
  const filtered = Object.values(filters).some(Boolean);
  const downloadError = oneOf(params.downloadError, DOWNLOAD_ERROR_KEYS);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Transactions"
          crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Transactions" }]}
        />
        <StatementDialog defaultPeriod={defaultStatementPeriod(new Date())} />
      </div>
      <FormAlert message={downloadError && DOWNLOAD_ERRORS[downloadError]} />
      <Section title="Transaction history">
        <FilterForm path={TRANSACTIONS_PATH} label="Filter transactions">
          <FilterInput label="Search" name="search" defaultValue={filters.search} />
          <FilterSelect
            label="Type"
            name="type"
            defaultValue={filters.type}
            options={TRANSACTION_TYPES.map((value) => ({
              value,
              label: TYPE_LABELS[value],
            }))}
          />
          <FilterSelect
            label="Status"
            name="status"
            defaultValue={filters.status}
            options={TRANSACTION_STATUSES.map((value) => ({
              value,
              label: STATUS[value].label,
            }))}
          />
          {wallets.length > 0 && (
            <FilterSelect
              label="Wallet"
              name="walletId"
              defaultValue={filters.walletId}
              options={wallets.map((wallet) => ({
                value: wallet.id,
                label: wallet.name,
              }))}
            />
          )}
          {beneficiaries.length > 0 && (
            <FilterSelect
              label="Beneficiary"
              name="beneficiaryId"
              defaultValue={filters.beneficiaryId}
              options={beneficiaries.map((beneficiary) => ({
                value: beneficiary.id,
                label: beneficiary.name,
              }))}
            />
          )}
          <FilterInput label="From" name="from" type="date" defaultValue={filters.from} />
          <FilterInput label="To" name="to" type="date" defaultValue={filters.to} />
        </FilterForm>
        {transactions.length === 0 ? (
          <EmptyState title={filtered ? "No transactions match" : "No transactions yet"}>
            {filtered
              ? "Try other filters, or clear them."
              : "Salary paid into your salary account, splits to your wallets and beneficiaries, and money moved back all appear here."}
          </EmptyState>
        ) : (
          <TransactionsTable transactions={transactions} />
        )}
        <Pagination page={page} total={total} path={TRANSACTIONS_PATH} params={filters} />
      </Section>
    </div>
  );
}
