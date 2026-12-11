"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { FormAlert } from "@/components/form/form-alert";
import { Button } from "@/components/ui/button";
import { requestSalaryAccountAction } from "@/features/salary-account/actions";

/** Asks the API for the salary account, then reloads the card to show its new status. */
export function RequestAccountButton({ label }: { label: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function request() {
    setError(undefined);
    startTransition(async () => {
      const result = await requestSalaryAccountAction();
      if (result.status === "error") {
        setError(result.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="grid gap-3">
      <FormAlert message={error} />
      <Button type="button" size="lg" className="w-fit" onClick={request} disabled={isPending}>
        {isPending ? "Requesting…" : label}
      </Button>
    </div>
  );
}
