"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { changePasswordAction } from "@/features/auth/actions";
import { changePasswordSchema, PASSWORD_HINT, type ChangePasswordInput } from "@/features/auth/schemas";

/** Changes the password. It signs every device out, this one too, and opens sign-in. */
export function ChangePasswordForm() {
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const [formError, setFormError] = useState<string>();

  async function onSubmit(values: ChangePasswordInput) {
    setFormError(undefined);
    const result = await changePasswordAction(values);
    if (result.status === "error") {
      applyFieldErrors(form.setError, result.fieldErrors);
      setFormError(result.message);
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid max-w-md gap-4">
      <FormAlert message={formError} />
      <TextField
        label="Current password"
        type="password"
        autoComplete="current-password"
        registration={form.register("currentPassword")}
        error={errors.currentPassword?.message}
      />
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        registration={form.register("password")}
        error={errors.password?.message}
      />
      <TextField
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        registration={form.register("confirmPassword")}
        error={errors.confirmPassword?.message}
      />
      <p className="text-sm text-muted-foreground">Changing your password signs you out everywhere, including here.</p>
      <Button type="submit" size="lg" className="w-fit" disabled={isSubmitting}>
        {isSubmitting ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}
