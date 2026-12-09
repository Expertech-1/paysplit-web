"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

/** A tab in the app header. The current tab is bold with a primary bar, so state never relies on colour alone. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const isCurrent = usePathname() === href;
  return (
    <li className="flex">
      <Link
        href={href}
        aria-current={isCurrent ? "page" : undefined}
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
