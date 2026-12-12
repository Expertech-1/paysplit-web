import { AppHeader } from "@/components/layout/app-header";
import { NavLink } from "@/components/layout/nav-link";
import { SETTINGS_PATH } from "@/features/settings/paths";
import { requireUser } from "@/lib/auth/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <>
      <AppHeader homeHref="/dashboard" user={user} navLabel="Main">
        <NavLink href="/dashboard">Dashboard</NavLink>
        <NavLink href="/transactions">Transactions</NavLink>
        <NavLink href="/destinations">Destinations</NavLink>
        <NavLink href="/rules">Split rules</NavLink>
        <NavLink href="/splits">Splits</NavLink>
        <NavLink href={SETTINGS_PATH}>Settings</NavLink>
      </AppHeader>
      <main id="main" className="mx-auto w-full max-w-360 flex-1 px-4 py-8 md:px-9">
        {children}
      </main>
    </>
  );
}
