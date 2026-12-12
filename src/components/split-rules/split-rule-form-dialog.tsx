"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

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
import { createSplitRuleAction, updateSplitRuleAction } from "@/features/split-rules/actions";
import { PRIORITIES, splitRuleSchema, type SplitRuleValues } from "@/features/split-rules/schemas";

/** A wallet or beneficiary the rule can send to, as "wallet:<id>". */
export type DestinationOption = { value: string; label: string };

type SplitRuleFormDialogProps = {
  /** Destinations without a rule; editing keeps the rule's own destination. */
  destinations: readonly DestinationOption[];
  existing?: { id: string; values: SplitRuleValues; destinationLabel: string };
  trigger: React.ReactNode;
  onSaved: () => void;
};

const EMPTY: SplitRuleValues = {
  name: "",
  destination: "",
  method: "percentage",
  value: "",
  priority: "1",
};
const METHOD_OPTIONS = [
  { value: "percentage", label: "Percentage of salary" },
  { value: "fixed", label: "Fixed amount" },
];
const PRIORITY_OPTIONS = PRIORITIES.map((priority) => ({
  value: priority,
  label: priority === "1" ? "1 (runs first)" : priority === "10" ? "10 (runs last)" : priority,
}));

/** FR-14/15: create a draft rule or reconfigure one. Saving moves no money. */
export function SplitRuleFormDialog({ destinations, existing, trigger, onSaved }: SplitRuleFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string>();
  const initial = existing?.values ?? EMPTY;
  const form = useForm<SplitRuleValues>({
    resolver: zodResolver(splitRuleSchema),
    defaultValues: initial,
  });
  const { errors, isSubmitting } = form.formState;
  const method = useWatch({ control: form.control, name: "method" });

  function reset() {
    form.reset(initial);
    setFormError(undefined);
  }

  async function onSubmit(values: SplitRuleValues) {
    setFormError(undefined);
    const result = existing
      ? await updateSplitRuleAction(existing.id, existing.values, values)
      : await createSplitRuleAction(values);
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
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-medium">
            {existing ? "Reconfigure split rule" : "Create split rule"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {existing
              ? "Changes apply from the next split. The rule keeps its status."
              : "The rule is saved as a draft. You review and activate it before it moves any money."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormAlert message={formError} />
          <TextField
            label="Rule name"
            placeholder="e.g. Save 20% every month"
            registration={form.register("name")}
            error={errors.name?.message}
          />
          {existing ? (
            <p className="text-sm">
              <span className="font-medium text-label">Destination: </span>
              {existing.destinationLabel}
            </p>
          ) : (
            <SelectField
              label="Destination"
              placeholder="Choose a wallet or beneficiary"
              options={destinations}
              registration={form.register("destination")}
              error={errors.destination?.message}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Allocation method"
              placeholder="Choose a method"
              options={METHOD_OPTIONS}
              registration={form.register("method")}
              error={errors.method?.message}
            />
            <TextField
              label={method === "fixed" ? "Amount in naira" : "Percentage"}
              inputMode="decimal"
              placeholder={method === "fixed" ? "e.g. 50000" : "e.g. 20"}
              hint={method === "fixed" ? undefined : "Of the salary received, before other rules run."}
              registration={form.register("value")}
              error={errors.value?.message}
            />
          </div>
          <SelectField
            label="Priority"
            placeholder="Choose a priority"
            options={PRIORITY_OPTIONS}
            registration={form.register("priority")}
            error={errors.priority?.message}
          />
          <DialogFooter className="mt-2">
            <Button type="submit" size="xl" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : existing ? "Save changes" : "Save draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
