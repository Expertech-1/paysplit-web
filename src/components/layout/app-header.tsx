import { Wordmark } from "@/components/layout/wordmark";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";

type AppHeaderProps = {
  homeHref: string;
  user: { firstName: string; lastName: string };
  navLabel: string;
  children: React.ReactNode;
};

/** Top bar shared by the customer and admin areas: wordmark, tab navigation, user, sign out. */
export function AppHeader({ homeHref, user, navLabel, children }: AppHeaderProps) {
  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-360 flex-wrap items-center justify-between gap-x-6 px-4 md:flex-nowrap md:px-9">
        <div className="flex h-16 items-center md:w-54">
          <Wordmark href={homeHref} />
        </div>
        <nav aria-label={navLabel} className="order-last w-full overflow-x-auto md:order-none md:w-auto">
          <ul className="flex h-12 md:h-16">{children}</ul>
        </nav>
        <div className="flex items-center justify-end gap-3 md:w-54">
          <span className="flex h-10 items-center gap-2 rounded-lg border px-3 text-sm">
            <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-accent text-xs font-medium">
              {initials}
            </span>
            <span className="sr-only">Signed in as </span>
            {user.firstName}
          </span>
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="lg" className="rounded-lg px-3">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
