import Link from "next/link";

export function Wordmark({ href }: { href: string }) {
  return (
    <Link href={href} className="text-xl font-semibold tracking-tight text-foreground">
      Pay<span className="text-primary">Split</span>
    </Link>
  );
}
