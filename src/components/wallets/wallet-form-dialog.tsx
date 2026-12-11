"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { SelectField } from "@/components/form/select-field";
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
import { createWalletAction, updateWalletAction } from "@/features/wallets/actions";
import { WALLET_CATEGORY_LABELS, walletSchema, type WalletValues } from "@/features/wallets/schemas";

type WalletFormDialogProps = {
  /** An existing wallet to edit; without one the dialog creates a wallet. */
  existing?: { id: string; values: WalletValues };
  trigger: React.ReactNode;
  onSaved: () => void;
};

const EMPTY: WalletValues = { name: "", category: "savings", target: "" };
const CATEGORY_OPTIONS = Object.entries(WALLET_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));

/** FR-09: create or edit a wallet. Saving moves no money. */
export function WalletFormDialog({ existing, trigger, onSaved }: WalletFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string>();
  const initial = existing?.values ?? EMPTY;
  const form = useForm<WalletValues>({
    resolver: zodResolver(walletSchema),
    defaultValues: initial,
  });
  const { errors, isSubmitting } = form.formState;

  function reset() {
    form.reset(initial);
    setFormError(undefined);
  }

  async function onSubmit(values: WalletValues) {
    setFormError(undefined);
    const result = existing
      ? await updateWalletAction(existing.id, existing.values, values)
      : await createWalletAction(values);
    if (result.status === "success") {
      setOpen(false);
      onSaved();
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Opening starts from the current values: a save since the last opening changed them.
        if (next) reset();
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-medium">
            {existing ? "Edit wallet" : "Create new wallet"}
          </DialogTitle>
          <DialogDescription className="text-center">
            A wallet holds part of your salary for one purpose. The target only tracks progress; it never locks money.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormAlert message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Wallet name"
              placeholder="e.g. Children school fees"
              registration={form.register("name")}
              error={errors.name?.message}
            />
            <SelectField
              label="Category"
              placeholder="Choose a category"
              options={CATEGORY_OPTIONS}
              registration={form.register("category")}
              error={errors.category?.message}
            />
          </div>
          <TextField
            label="Target amount in naira (optional)"
            inputMode="decimal"
            placeholder="e.g. 1500000"
            hint="Leave empty for no target."
            registration={form.register("target")}
            error={errors.target?.message}
          />
          <DialogFooter className="mt-2">
            <Button type="submit" size="xl" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : existing ? "Save changes" : "Create wallet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
