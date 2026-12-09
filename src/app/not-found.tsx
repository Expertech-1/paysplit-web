import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto grid max-w-md flex-1 content-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">This page doesn&apos;t exist or you don&apos;t have access to it.</p>
      <Button asChild className="justify-self-center">
        <Link href="/">Go to your dashboard</Link>
      </Button>
    </main>
  );
}
