import Link from "next/link";

type AuthSwitchLinkProps = { prompt: string; href: string; children: React.ReactNode };

/** The "Don't have an account? Create one" line under an auth form's submit button. */
export function AuthSwitchLink({ prompt, href, children }: AuthSwitchLinkProps) {
  return (
    <p className="text-center text-base text-muted-foreground">
      {prompt}{" "}
      <Link href={href} className="font-semibold text-primary underline underline-offset-2 hover:text-primary-hover">
        {children}
      </Link>
    </p>
  );
}
