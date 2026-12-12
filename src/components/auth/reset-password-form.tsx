"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { resetPasswordAction } from "@/features/auth/actions";
import { PASSWORD_HINT, resetPasswordSchema, type ResetPasswordInput } from "@/features/auth/schemas";

const MISSING_TOKEN = "This link is missing its code. Open the link from the email again, or ask for a new one.";

/** Sets a new password from an emailed link. Success signs every device out and opens sign-in. */
export function ResetPasswordForm({ token }: { token?: string }) {
  const [formError, setFormError] = useState<string | undefined>(token ? undefined : MISSING_TOKEN);
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: ResetPasswordInput) {
    if (!token) return;
    setFormError(undefined);
    const result = await resetPasswordAction(token, values);
    if (result.status === "error") {
      applyFieldErrors(form.setError, result.fieldErrors);
      setFormError(result.message);
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <FormAlert message={formError} />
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
      <Button type="submit" size="xl" disabled={isSubmitting || !token} className="w-full">
        {isSubmitting ? "Saving…" : "Set new password"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Link expired?{" "}
        <Link href="/forgot-password" className="font-semibold text-primary underline underline-offset-2">
          Ask for a new one
        </Link>
      </p>
    </form>
  );
}
