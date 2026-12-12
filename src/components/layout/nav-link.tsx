"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

/**
 * A tab in the app header, current on its page and the pages under it. The current tab is bold
 * with a primary bar, so state never relies on colour alone. With `exact`, only its own page counts
 * (for a home tab whose path prefixes every other tab's).
 */
export function NavLink({ href, exact = false, children }: { href: string; exact?: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const isCurrent = pathname === href || (!exact && pathname.startsWith(`${href}/`));
  return (
    <li className="flex">
      <Link
        href={href}
        aria-current={pathname === href ? "page" : isCurrent ? "location" : undefined}
        className={cn(
          "flex items-center border-y-4 border-t-transparent px-3 text-sm whitespace-nowrap text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
          isCurrent ? "border-b-primary font-semibold" : "border-b-transparent hover:border-b-border",
        )}
      >
        {children}
      </Link>
    </li>
  );
}
