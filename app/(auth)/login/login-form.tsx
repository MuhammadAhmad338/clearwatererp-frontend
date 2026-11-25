"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login } from "@/app/actions/auth";
import { Alert, Field, SubmitButton } from "@/components/ui/form";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const params = useSearchParams();
  const expired = params.get("reason") === "expired";

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={params.get("next") ?? ""} />

      {state?.message ? (
        <Alert>{state.message}</Alert>
      ) : expired ? (
        <Alert tone="info">Your session has expired. Please sign in again.</Alert>
      ) : null}

      <Field
        label="Work email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
        required
        autoFocus
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        errors={state?.fieldErrors?.password}
        required
      />

      <SubmitButton pending={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </SubmitButton>
    </form>
  );
}
