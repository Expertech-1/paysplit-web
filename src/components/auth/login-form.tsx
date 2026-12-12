"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AuthSwitchLink } from "@/components/auth/auth-switch-link";
import { FormActionsDivider } from "@/components/auth/form-actions-divider";
import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { loginAction } from "@/features/auth/actions";
import { loginSchema, type LoginInput, type LoginValues } from "@/features/auth/schemas";

export function LoginForm({ next }: { next?: string }) {
  const [formError, setFormError] = useState<string>();
  const form = useForm<LoginInput, unknown, LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: LoginValues) {
    setFormError(undefined);
    const result = await loginAction(values, next);
    if (result.status === "error") {
      applyFieldErrors(form.setError, result.fieldErrors);
      setFormError(result.message);
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <FormAlert message={formError} />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="Enter your email"
        registration={form.register("email")}
        error={errors.email?.message}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        registration={form.register("password")}
        error={errors.password?.message}
      />
      <Link href="/forgot-password" className="justify-self-end text-sm font-semibold text-primary underline underline-offset-2">
        Forgot password?
      </Link>
      <FormActionsDivider />
      <Button type="submit" size="xl" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
      <AuthSwitchLink prompt="Don’t have an account?" href="/register">
        Create one
      </AuthSwitchLink>
    </form>
  );
}
