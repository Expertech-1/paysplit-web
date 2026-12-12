"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createPayInAction } from "@/features/admin/actions";
import { payInFormSchema, type PayInFormValues } from "@/features/admin/schemas";
import { formatMoney } from "@/lib/format/money";
import { nairaToKobo } from "@/lib/format/money-input";

type Review = { amount: string; amountMinor: string | null; idempotencyKey: string };

type PayInFormProps = {
  user: { id: string; name: string };
  /** Where the money lands, e.g. "Test Bank, ending 1234". */
  account: string;
};

/**
 * FR-32: the admin types an amount, then reviews the user, account and amount before anything is
 * sent. The key belongs to the reviewed amount: confirming twice or retrying starts one pay-in,
 * and a corrected amount is a new one.
 */
export function PayInForm({ user, account }: PayInFormProps) {
  const form = useForm<PayInFormValues>({ resolver: zodResolver(payInFormSchema), defaultValues: { amount: "" } });
  const { errors } = form.formState;
  const [review, setReview] = useState<Review | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function onSubmit({ amount }: PayInFormValues) {
    setError(undefined);
    const amountMinor = nairaToKobo(amount);
    // "250000" and "250,000.00" are the same pay-in, so they keep the same key.
    setReview((current) =>
      current?.amountMinor === amountMinor
        ? { ...current, amount }
        : { amount, amountMinor, idempotencyKey: crypto.randomUUID() },
    );
    setOpen(true);
  }

  function confirm() {
    if (!review) return;
    setError(undefined);
    startTransition(async () => {
      let result;
      try {
        result = await createPayInAction({ userId: user.id, amount: review.amount, idempotencyKey: review.idempotencyKey });
      } catch (caught) {
        unstable_rethrow(caught); // Success redirects to the new pay-in.
        setError("We couldn't reach PaySplit. Check your connection, then try again.");
        return;
      }
      if (result.status === "success") return;
      if (result.fieldErrors?.amount) {
        setOpen(false);
        applyFieldErrors(form.setError, result.fieldErrors);
        return;
      }
      setError(result.message ?? "That didn't work. Try again.");
    });
  }

  return (
    <>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid max-w-md gap-4">
        <TextField
          label="Amount in naira"
          inputMode="decimal"
          placeholder="e.g. 250000"
          hint="Test money only. You pay it on the payment provider's sandbox checkout with its test card, never a real account."
          registration={form.register("amount")}
          error={errors.amount?.message}
        />
        <Button type="submit" size="lg" className="w-fit">
          Review pay-in
        </Button>
      </form>
      <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start this test pay-in?</DialogTitle>
            <DialogDescription>
              PaySplit asks the payment provider for this test payment. It only counts once the provider confirms it,
              and then the user&apos;s active rules split it.
            </DialogDescription>
          </DialogHeader>
          <dl className="grid gap-3 rounded-xl border p-4">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">User</dt>
              <dd className="text-right font-medium">{user.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Salary account</dt>
              <dd className="text-right">{account}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="text-right font-medium tabular-nums">
                {review?.amountMinor ? formatMoney({ amountMinor: review.amountMinor, currency: "NGN" }) : review?.amount}
              </dd>
            </div>
          </dl>
          <FormAlert message={error} />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" size="lg" disabled={isPending}>
                Change amount
              </Button>
            </DialogClose>
            <Button type="button" size="lg" onClick={confirm} disabled={isPending}>
              {isPending ? "Starting…" : "Start pay-in"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
