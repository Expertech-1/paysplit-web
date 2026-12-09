"use client";

import { Button } from "@/components/ui/button";

type RouteErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/** Shared body of every error.tsx: says what happened and offers the next step. */
export function RouteError({ error, reset }: RouteErrorProps) {
  return (
    <div role="alert" className="mx-auto grid max-w-md gap-4 py-16 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">
        We couldn&apos;t load this page. PaySplit may be briefly unavailable. You can try again now.
      </p>
      {error.digest && <p className="text-sm text-muted-foreground">Reference: {error.digest}</p>}
      <Button onClick={reset} className="justify-self-center">
        Try again
      </Button>
    </div>
  );
}
