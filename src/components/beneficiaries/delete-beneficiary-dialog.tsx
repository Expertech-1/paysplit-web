"use client";

import { useState, useTransition } from "react";

import { FormAlert } from "@/components/form/form-alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteBeneficiaryAction } from "@/features/beneficiaries/actions";

type DeleteBeneficiaryDialogProps = {
  beneficiary: { id: string; name: string };
  trigger: React.ReactNode;
  onDeleted: () => void;
};

/** Confirms before removing a beneficiary; past transfers to it stay in the history. */
export function DeleteBeneficiaryDialog({ beneficiary, trigger, onDeleted }: DeleteBeneficiaryDialogProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function remove() {
    setError(undefined);
    startTransition(async () => {
      const result = await deleteBeneficiaryAction(beneficiary.id);
      if (result.status === "error") {
        setError(result.message);
        return;
      }
      setOpen(false);
      onDeleted();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(undefined);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {beneficiary.name}?</DialogTitle>
          <DialogDescription>
            You won&apos;t be able to pay them until you add them again. Past transfers to them stay in your history.
          </DialogDescription>
        </DialogHeader>
        <FormAlert message={error} />
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" size="lg">
              Keep beneficiary
            </Button>
          </DialogClose>
          <Button type="button" variant="destructive" size="lg" onClick={remove} disabled={isPending}>
            {isPending ? "Removing…" : "Remove"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
