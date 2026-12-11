"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { verifyIdentityAction } from "@/features/kyc/actions";
import { KYC_FAILURE_MESSAGES } from "@/features/kyc/messages";
import { IDENTITY_LABELS, identitySchema, type IdentityValues } from "@/features/kyc/schemas";
import type { IdentityNumberType, KycStatus } from "@/lib/api/kyc";
import { cn } from "@/lib/utils";

type IdentityStepProps = {
  idTypes: readonly IdentityNumberType[];
  failed: boolean;
  onChecked: (kyc: KycStatus) => void;
};

export function IdentityStep({ idTypes, failed, onChecked }: IdentityStepProps) {
  const [formError, setFormError] = useState<string>();
  const form = useForm<IdentityValues>({
    resolver: zodResolver(identitySchema),
    defaultValues: { idType: idTypes[0] ?? "bvn", idNumber: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const idType = useWatch({ control: form.control, name: "idType" });
  const label = IDENTITY_LABELS[idType];

  async function onSubmit(values: IdentityValues) {
    setFormError(undefined);
    const result = await verifyIdentityAction(values);
    if (result.status === "success") {
      // The number never stays in the page once it has been sent.
      form.resetField("idNumber");
      onChecked(result.kyc);
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6">
      <div className="grid gap-1">
        <h2 className="text-2xl font-medium">Verify your identity</h2>
        <p className="text-muted-foreground">
          Choose one Nigerian ID. We check it with our verification partner and keep only the last four digits.
        </p>
      </div>
      {failed && !formError && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{KYC_FAILURE_MESSAGES.identity_not_verified}</AlertDescription>
        </Alert>
      )}
      <FormAlert message={formError} />
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm leading-5 font-medium text-label">
          Identity verification method <span aria-hidden="true">*</span>
        </legend>
        <div className="inline-flex w-fit flex-wrap gap-1 rounded-lg bg-secondary p-1">
          {idTypes.map((type) => (
            <label
              key={type}
              className={cn(
                "cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-muted-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-xs has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
              )}
            >
              <input type="radio" value={type} className="sr-only" {...form.register("idType")} />
              {IDENTITY_LABELS[type].long}
            </label>
          ))}
        </div>
      </fieldset>
      <TextField
        label={`Your ${label.short}`}
        inputMode="numeric"
        autoComplete="off"
        placeholder="11 digits, e.g. 22234918239"
        hint={`${label.hint} It is sent securely to the verification partner and never stored in full.`}
        registration={form.register("idNumber")}
        error={errors.idNumber?.message}
      />
      <Button type="submit" size="xl" disabled={isSubmitting} className="w-full">
        {isSubmitting ? `Checking your ${label.short}…` : `Verify ${label.short}`}
      </Button>
    </form>
  );
}
