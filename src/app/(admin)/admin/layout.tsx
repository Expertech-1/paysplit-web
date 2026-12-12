import { AppHeader } from "@/components/layout/app-header";
import { NavLink } from "@/components/layout/nav-link";
import {
  ADMIN_AUDIT_LOG_PATH,
  ADMIN_PATH,
  ADMIN_PAY_INS_PATH,
  ADMIN_SALARY_PAYMENTS_PATH,
  ADMIN_SETTINGS_PATH,
  ADMIN_USERS_PATH,
} from "@/features/admin/paths";
import { requireAdmin } from "@/lib/auth/session";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();

  return (
    <>
      <AppHeader homeHref={ADMIN_PATH} user={admin} navLabel="Admin">
        <NavLink href={ADMIN_PATH} exact>Overview</NavLink>
        <NavLink href={ADMIN_USERS_PATH}>Users</NavLink>
        <NavLink href={ADMIN_SALARY_PAYMENTS_PATH}>Salary payments</NavLink>
        <NavLink href={ADMIN_PAY_INS_PATH}>Test pay-ins</NavLink>
        <NavLink href={ADMIN_AUDIT_LOG_PATH}>Audit log</NavLink>
        <NavLink href={ADMIN_SETTINGS_PATH}>Settings</NavLink>
      </AppHeader>
      <main id="main" className="mx-auto w-full max-w-360 flex-1 px-4 py-8 md:px-9">
        {children}
      </main>
    </>
  );
}
