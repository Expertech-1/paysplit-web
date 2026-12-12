"use client";

import { useState, useTransition } from "react";

import { FormAlert } from "@/components/form/form-alert";
import { Button } from "@/components/ui/button";
import { logoutEverywhereAction } from "@/features/auth/actions";

/** Ends every session, this one too. On success the action opens sign-in. */
export function SignOutEverywhere() {
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string>();

  function signOutEverywhere() {
    setFormError(undefined);
    startTransition(async () => {
      const result = await logoutEverywhereAction();
      if (result.status === "error") setFormError(result.message);
    });
  }

  return (
    <div className="grid max-w-xl gap-4">
      <FormAlert message={formError} />
      <p className="text-sm text-muted-foreground">
        Signs you out on every phone, computer and browser, including this one. Use it if you signed in somewhere you
        no longer trust.
      </p>
      <Button type="button" size="lg" variant="outline" className="w-fit" disabled={isPending} onClick={signOutEverywhere}>
        {isPending ? "Signing out…" : "Sign out everywhere"}
      </Button>
    </div>
  );
}
