import Link from "next/link";

import { LogoMark } from "@/components/layout/logo-mark";

export function Wordmark({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-md text-base font-medium text-foreground">
      <LogoMark className="size-7.5 text-brand" />
      PaySplit
    </Link>
  );
}
