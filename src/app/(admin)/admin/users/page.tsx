import type { Metadata } from "next";

import { FilterForm, FilterInput } from "@/components/admin/filter-form";
import { Pagination } from "@/components/admin/pagination";
import { EmptyState, Section } from "@/components/admin/section";
import { UsersTable } from "@/components/admin/users-table";
import { PageHeader } from "@/components/layout/page-header";
import { textParam } from "@/features/admin/filters";
import { ADMIN_PATH, ADMIN_USERS_PATH } from "@/features/admin/paths";
import { PAGE_SIZE, pageFrom } from "@/features/admin/schemas";
import { adminCaller } from "@/features/admin/server";
import { listUsers } from "@/lib/api/admin";

export const metadata: Metadata = { title: "Users" };

/** FR-30: every customer, with verification status and whether they can get a test pay-in. */
export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const params = await searchParams;
  const search = textParam(params.search);
  const { page, offset } = pageFrom(params.page);
  const { users, total } = await listUsers({ search, limit: PAGE_SIZE, offset }, await adminCaller());

  return (
    <div className="grid gap-6">
      <PageHeader title="Users" crumbs={[{ label: "Admin", href: ADMIN_PATH }, { label: "Users" }]} />
      <Section title={`${total} ${total === 1 ? "user" : "users"}`}>
        <FilterForm path={ADMIN_USERS_PATH} label="Search users">
          <FilterInput label="Name or email" name="search" defaultValue={search} />
        </FilterForm>
        {users.length === 0 ? (
          <EmptyState title={search ? "No users match" : "No users yet"}>
            {search ? "Try another name or email, or clear the search." : "People appear here once they sign up."}
          </EmptyState>
        ) : (
          <UsersTable users={users} />
        )}
        <Pagination page={page} total={total} path={ADMIN_USERS_PATH} params={{ search }} />
      </Section>
    </div>
  );
}
