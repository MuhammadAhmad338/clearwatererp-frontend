"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { adminLogin } from "@/app/actions/admin";
import { Alert, Field, SubmitButton } from "@/components/ui/form";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLogin, undefined);
  const params = useSearchParams();

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      {state?.message ? (
        <Alert>{state.message}</Alert>
      ) : params.get("reason") === "expired" ? (
        <Alert tone="info">Your admin session has expired. Please sign in again.</Alert>
      ) : null}

      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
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
