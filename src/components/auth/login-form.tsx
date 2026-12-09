"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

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
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-5">
      <FormAlert message={formError} />
      <TextField
        label="Email address"
        type="email"
        autoComplete="email"
        registration={form.register("email")}
        error={errors.email?.message}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        registration={form.register("password")}
        error={errors.password?.message}
      />
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        New to PaySplit?{" "}
        <Link href="/register" className="font-medium text-primary underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </form>
  );
}
