import type { Metadata } from "next";

import { AuditEventsTable } from "@/components/admin/audit-events-table";
import { FilterForm, FilterInput, FilterSelect } from "@/components/admin/filter-form";
import { Pagination } from "@/components/admin/pagination";
import { EmptyState, Section } from "@/components/admin/section";
import { PageHeader } from "@/components/layout/page-header";
import { dayParam, lagosDayRange, oneOf } from "@/features/admin/filters";
import { AUDIT_ACTION_GROUPS } from "@/features/admin/labels";
import { ADMIN_AUDIT_LOG_PATH, ADMIN_PATH } from "@/features/admin/paths";
import { PAGE_SIZE, pageFrom } from "@/features/admin/schemas";
import { adminCaller } from "@/features/admin/server";
import { listAuditEvents } from "@/lib/api/admin";

export const metadata: Metadata = { title: "Audit log" };

const GROUPS = AUDIT_ACTION_GROUPS.map((group) => group.value);

/** Who did what and when: sign-ins, verification, rule changes, disbursements and admin actions. */
export default async function AuditLogPage({ searchParams }: PageProps<"/admin/audit-log">) {
  const params = await searchParams;
  const filters = { action: oneOf(params.action, GROUPS), from: dayParam(params.from), to: dayParam(params.to) };
  const { page, offset } = pageFrom(params.page);
  const { events, total } = await listAuditEvents(
    { ...filters, ...lagosDayRange(filters.from, filters.to), limit: PAGE_SIZE, offset },
    await adminCaller(),
  );
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="grid gap-6">
      <PageHeader title="Audit log" crumbs={[{ label: "Admin", href: ADMIN_PATH }, { label: "Audit log" }]} />
      <Section title={`${total} ${total === 1 ? "event" : "events"}`}>
        <p className="text-muted-foreground">Entries can&apos;t be changed or deleted. Times are Lagos time.</p>
        <FilterForm path={ADMIN_AUDIT_LOG_PATH} label="Filter the audit log">
          <FilterSelect label="Kind of action" name="action" defaultValue={filters.action} options={AUDIT_ACTION_GROUPS} />
          <FilterInput label="From" name="from" type="date" defaultValue={filters.from} />
          <FilterInput label="To" name="to" type="date" defaultValue={filters.to} />
        </FilterForm>
        {events.length === 0 ? (
          <EmptyState title={filtered ? "No events match" : "No events yet"}>
            {filtered ? "Try other filters, or clear them." : "Sign-ins and other actions are recorded here as they happen."}
          </EmptyState>
        ) : (
          <AuditEventsTable events={events} />
        )}
        <Pagination page={page} total={total} path={ADMIN_AUDIT_LOG_PATH} params={filters} />
      </Section>
    </div>
  );
}
