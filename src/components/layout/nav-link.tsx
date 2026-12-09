"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const isCurrent = usePathname() === href;
  return (
    <li>
      <Link
        href={href}
        aria-current={isCurrent ? "page" : undefined}
        className={cn(
          "rounded-sm underline-offset-4 hover:underline",
          isCurrent ? "font-semibold text-foreground underline" : "text-muted-foreground",
        )}
      >
        {children}
      </Link>
    </li>
  );
}
