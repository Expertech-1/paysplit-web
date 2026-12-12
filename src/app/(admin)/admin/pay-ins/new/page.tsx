import type { Metadata } from "next";
import Link from "next/link";

import { DetailsList } from "@/components/admin/details-list";
import { FilterForm, FilterInput } from "@/components/admin/filter-form";
import { Pagination } from "@/components/admin/pagination";
import { PayInForm } from "@/components/admin/pay-in-form";
import { DataTable, EmptyState, Section } from "@/components/admin/section";
import { UsersTable } from "@/components/admin/users-table";
import { PageHeader } from "@/components/layout/page-header";
import { textParam } from "@/features/admin/filters";
import { fullName, INELIGIBLE_REASON } from "@/features/admin/labels";
import { ADMIN_NEW_PAY_IN_PATH, ADMIN_PATH, ADMIN_PAY_INS_PATH, adminUserPath } from "@/features/admin/paths";
import { PAGE_SIZE, pageFrom } from "@/features/admin/schemas";
import { adminCaller, orNotFound } from "@/features/admin/server";
import { allocationLabel } from "@/features/split-rules/labels";
import { getUser, listUsers, type AdminUserDetail } from "@/lib/api/admin";
import { formatMoney } from "@/lib/format/money";

export const metadata: Metadata = { title: "New test pay-in" };

const CRUMBS = [
  { label: "Admin", href: ADMIN_PATH },
  { label: "Test pay-ins", href: ADMIN_PAY_INS_PATH },
] as const;

/** FR-32: pick an eligible user, then review their account and rules and choose an amount. */
export default async function NewPayInPage({ searchParams }: PageProps<"/admin/pay-ins/new">) {
  const params = await searchParams;
  const userId = textParam(params.userId);
  const caller = await adminCaller();

  if (!userId) {
    const search = textParam(params.search);
    const { page, offset } = pageFrom(params.page);
    const { users, total } = await listUsers({ search, limit: PAGE_SIZE, offset }, caller);
    return (
      <div className="grid gap-6">
        <PageHeader title="New test pay-in" crumbs={[...CRUMBS, { label: "Choose a user" }]} />
        <Section title="Choose a user">
          <p className="text-muted-foreground">
            Only users with approved identity verification and an active salary account can get a test pay-in.
          </p>
          <FilterForm path={ADMIN_NEW_PAY_IN_PATH} label="Search users">
            <FilterInput label="Name or email" name="search" defaultValue={search} />
          </FilterForm>
          {users.length === 0 ? (
            <EmptyState title={search ? "No users match" : "No users yet"}>
              {search ? "Try another name or email." : "People appear here once they sign up."}
            </EmptyState>
          ) : (
            <UsersTable users={users} selectForPayIn />
          )}
          <Pagination page={page} total={total} path={ADMIN_NEW_PAY_IN_PATH} params={{ search }} />
        </Section>
      </div>
    );
  }

  const detail = await orNotFound(getUser(userId, caller));
  const name = fullName(detail.user);
  const { salaryAccount } = detail;
  const { eligible, reason } = detail.user.payInEligibility;
  const account = `${salaryAccount.bankName ?? "Salary account"}, ending ${salaryAccount.accountNumberLast4 ?? "unknown"}`;

  return (
    <div className="grid gap-6">
      <PageHeader title={`Test pay-in for ${name}`} crumbs={[...CRUMBS, { label: name }]} />
      <Section title="Where the money goes">
        <DetailsList
          items={[
            [
              "User",
              <Link key="user" href={adminUserPath(detail.user.id)} className="text-primary underline">
                {name}
              </Link>,
            ],
            ["Salary account", account],
            ["Account name", salaryAccount.accountName ?? "None yet"],
            ["Unallocated balance", salaryAccount.balance ? formatMoney(salaryAccount.balance) : "None yet"],
          ]}
        />
      </Section>
      <ActiveRules detail={detail} />
      <Section title="Amount">
        {eligible ? (
          <PayInForm user={{ id: detail.user.id, name }} account={account} />
        ) : (
          <p role="status" className="text-muted-foreground">
            {reason ? INELIGIBLE_REASON[reason] : "Not eligible."}{" "}
            <Link href={ADMIN_NEW_PAY_IN_PATH} className="text-primary underline">
              Choose another user
            </Link>
          </p>
        )}
      </Section>
    </div>
  );
}

function ActiveRules({ detail }: { detail: AdminUserDetail }) {
  const rules = detail.splitRules.filter((rule) => rule.status === "active");
  return (
    <Section title="Rules that will split it">
      {rules.length === 0 ? (
        <EmptyState title="No active rules">
          The pay-in will stay in the salary account, because this user has no active split rules.
        </EmptyState>
      ) : (
        <DataTable caption="Active split rules in the order they run" head={["Priority", "Rule", "Amount", "Destination"]}>
          {rules.map((rule) => (
            <tr key={rule.id} className="align-top">
              <td className="px-4 py-3 tabular-nums">{rule.priority}</td>
              <th scope="row" className="px-4 py-3 font-medium">
                {rule.name}
              </th>
              <td className="px-4 py-3">{allocationLabel(rule.allocation)}</td>
              <td className="px-4 py-3">{rule.destination.name}</td>
            </tr>
          ))}
        </DataTable>
      )}
    </Section>
  );
}
