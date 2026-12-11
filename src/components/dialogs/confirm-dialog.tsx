"use client";

import { unstable_rethrow } from "next/navigation";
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
import type { FormResult } from "@/lib/forms/form-result";

type ConfirmDialogProps = {
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  /** Keeps the confirm button off when the action cannot succeed; the description says why. */
  confirmDisabled?: boolean;
  trigger: React.ReactNode;
  onOpen?: () => void;
  /** A Server Action; its error message is shown in the dialog. */
  onConfirm: () => Promise<FormResult<never>>;
  onDone?: () => void;
  children?: React.ReactNode;
};

/** Asks before a consequential action and shows why it failed, if it does. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  pendingLabel,
  cancelLabel,
  destructive = false,
  confirmDisabled = false,
  trigger,
  onOpen,
  onConfirm,
  onDone,
  children,
}: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function confirm() {
    setError(undefined);
    startTransition(async () => {
      let result: FormResult<never>;
      try {
        result = await onConfirm();
      } catch (error) {
        unstable_rethrow(error); // A redirect from the action (e.g. to the new split) is navigation.
        // The request never got an answer (offline, or the server failed): let the user retry.
        setError("We couldn't reach PaySplit. Check your connection, then try again.");
        return;
      }
      if (result.status === "error") {
        setError(result.message ?? "That didn't work. Try again.");
        return;
      }
      setOpen(false);
      onDone?.();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) onOpen?.();
        setOpen(next);
        if (!next) setError(undefined);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <FormAlert message={error} />
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" size="lg">
              {cancelLabel}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            size="lg"
            onClick={confirm}
            disabled={isPending || confirmDisabled}
          >
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
