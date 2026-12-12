import type { Metadata } from "next";

import { AdminProfileForm } from "@/components/admin/admin-profile-form";
import { DetailsList } from "@/components/admin/details-list";
import { Section } from "@/components/admin/section";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { PageHeader } from "@/components/layout/page-header";
import { ADMIN_PATH } from "@/features/admin/paths";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Admin settings" };

/** The admin's own profile and password. */
export default async function AdminSettingsPage() {
  const admin = await requireAdmin();

  return (
    <div className="grid gap-6">
      <PageHeader title="Settings" crumbs={[{ label: "Admin", href: ADMIN_PATH }, { label: "Settings" }]} />
      <Section title="Account">
        <DetailsList items={[["Email", admin.email], ["Role", "Admin"]]} />
        <p className="text-sm text-muted-foreground">Your email can&apos;t be changed here. Admin accounts are created by the seed script.</p>
      </Section>
      <Section title="Profile">
        <AdminProfileForm
          profile={{ firstName: admin.firstName, lastName: admin.lastName, phoneNumber: admin.phoneNumber ?? "" }}
        />
      </Section>
      <Section title="Password">
        <ChangePasswordForm />
      </Section>
    </div>
  );
}
