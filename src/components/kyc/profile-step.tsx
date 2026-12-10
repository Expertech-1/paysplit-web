"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { saveProfileAction } from "@/features/kyc/actions";
import { COUNTRY_OPTIONS, profileSchema, type ProfileValues } from "@/features/kyc/schemas";
import type { KycStatus } from "@/lib/api/kyc";

type ProfileStepProps = {
  defaults: { country: ProfileValues["country"] | null; phoneNumber: string | null };
  countryLocked: boolean;
  onSaved: (kyc: KycStatus, profile: ProfileValues) => void;
};

export function ProfileStep({ defaults, countryLocked, onSaved }: ProfileStepProps) {
  const countryId = useId();
  const [formError, setFormError] = useState<string>();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { country: defaults.country ?? "NG", phoneNumber: defaults.phoneNumber ?? "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: ProfileValues) {
    setFormError(undefined);
    const result = await saveProfileAction(values);
    if (result.status === "success") {
      onSaved(result.kyc, values);
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6">
      <StepHeading
        title="Profile basics"
        description="Tell us where you live so we can use the right identity checks for your country."
      />
      <FormAlert message={formError} />
      <div className="grid gap-1.5">
        <Label htmlFor={countryId} className="leading-5 text-label">
          Country
        </Label>
        <select
          id={countryId}
          disabled={countryLocked}
          aria-describedby={`${countryId}-hint`}
          className="h-15 rounded-lg border border-input bg-background px-3.5 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-70"
          {...form.register("country")}
        >
          {COUNTRY_OPTIONS.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name}
            </option>
          ))}
        </select>
        <p id={`${countryId}-hint`} className="text-sm text-muted-foreground">
          {countryLocked
            ? "Your country is locked because identity verification has started."
            : "PaySplit is available in Nigeria for now."}
        </p>
      </div>
      <TextField
        label="Mobile phone number"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="0803 123 4567"
        hint="We'll use this number for verification and messages about your account."
        registration={form.register("phoneNumber")}
        error={errors.phoneNumber?.message}
      />
      <Button type="submit" size="xl" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}

export function StepHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="grid gap-1">
      <h2 className="text-2xl font-medium">{title}</h2>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
