"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { withdrawFromWalletAction } from "@/features/wallets/actions";
import { withdrawalSchema, type WithdrawalValues } from "@/features/wallets/schemas";
import type { Money } from "@/lib/format/money";
import { formatMoney } from "@/lib/format/money";

type MoveToSalaryDialogProps = {
  wallet: { id: string; name: string; balance: Money };
  trigger: React.ReactNode;
  onMoved: () => void;
};

/**
 * FR-11: moves money from a wallet back to the salary account, after the user confirms source,
 * destination and amount. A fresh key per opening makes a double submit move money once.
 */
export function MoveToSalaryDialog({ wallet, trigger, onMoved }: MoveToSalaryDialogProps) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string>();
  const form = useForm<WithdrawalValues>({ resolver: zodResolver(withdrawalSchema) });
  const { errors, isSubmitting } = form.formState;

  function start() {
    form.reset({ amount: "", idempotencyKey: crypto.randomUUID() });
    setFormError(undefined);
  }

  async function onSubmit(values: WithdrawalValues) {
    setFormError(undefined);
    const result = await withdrawFromWalletAction(wallet.id, values);
    if (result.status === "success") {
      setOpen(false);
      onMoved();
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) start();
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move money to your salary account</DialogTitle>
          <DialogDescription>
            From <strong>{wallet.name}</strong> ({formatMoney(wallet.balance)} available) to your PaySplit salary
            account. It stays in PaySplit and can be split again.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormAlert message={formError} />
          <TextField
            label="Amount in naira"
            inputMode="decimal"
            placeholder="e.g. 5000"
            registration={form.register("amount")}
            error={errors.amount?.message}
          />
          <DialogFooter>
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting ? "Moving…" : "Move money"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
