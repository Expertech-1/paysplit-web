import { Wordmark } from "@/components/layout/wordmark";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";

type AppHeaderProps = {
  homeHref: string;
  userName: string;
  navLabel: string;
  children: React.ReactNode;
};

/** Top bar shared by the customer and admin areas: wordmark, navigation, user, sign out. */
export function AppHeader({ homeHref, userName, navLabel, children }: AppHeaderProps) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Wordmark href={homeHref} />
        <nav aria-label={navLabel} className="flex-1">
          <ul className="flex gap-4 text-sm">{children}</ul>
        </nav>
        <span className="text-sm text-muted-foreground">{userName}</span>
        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </header>
  );
}
