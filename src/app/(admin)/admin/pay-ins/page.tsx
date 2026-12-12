import type { Metadata } from "next";
import Link from "next/link";

import { Pagination } from "@/components/admin/pagination";
import { PayInsTable } from "@/components/admin/pay-ins-table";
import { EmptyState, Section } from "@/components/admin/section";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ADMIN_NEW_PAY_IN_PATH, ADMIN_PATH, ADMIN_PAY_INS_PATH } from "@/features/admin/paths";
import { PAGE_SIZE, pageFrom } from "@/features/admin/schemas";
import { adminCaller } from "@/features/admin/server";
import { listPayIns } from "@/lib/api/admin";

export const metadata: Metadata = { title: "Test pay-ins" };

/** FR-32: every test pay-in, who started it, and whether the provider confirmed it. */
export default async function AdminPayInsPage({ searchParams }: PageProps<"/admin/pay-ins">) {
  const { page, offset } = pageFrom((await searchParams).page);
  const { payIns, total } = await listPayIns({ limit: PAGE_SIZE, offset }, await adminCaller());

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader title="Test pay-ins" crumbs={[{ label: "Admin", href: ADMIN_PATH }, { label: "Test pay-ins" }]} />
        <Button asChild size="lg">
          <Link href={ADMIN_NEW_PAY_IN_PATH}>New test pay-in</Link>
        </Button>
      </div>
      <Section title={`${total} test ${total === 1 ? "pay-in" : "pay-ins"}`}>
        <p className="text-muted-foreground">
          A test pay-in sends test money into a verified user&apos;s salary account through the payment provider&apos;s
          test mode, so you can watch their rules split it. It is never counted as salary.
        </p>
        {payIns.length === 0 ? (
          <EmptyState title="No test pay-ins yet">Start one to check a user&apos;s split end to end.</EmptyState>
        ) : (
          <PayInsTable payIns={payIns} />
        )}
        <Pagination page={page} total={total} path={ADMIN_PAY_INS_PATH} params={{}} />
      </Section>
    </div>
  );
}
