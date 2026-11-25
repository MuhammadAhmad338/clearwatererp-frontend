"use client";

import { useActionState, useState } from "react";
import { register } from "@/app/actions/auth";
import { Alert, Field, PasswordChecklist, SubmitButton } from "@/components/ui/form";

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  const [password, setPassword] = useState("");
  const errors = state?.fieldErrors;

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.message && <Alert>{state.message}</Alert>}

      <Field
        label="Company name"
        name="companyName"
        autoComplete="organization"
        placeholder="Acme Trading Ltd."
        maxLength={200}
        defaultValue={state?.values?.companyName}
        errors={errors?.companyName}
        required
        autoFocus
      />
      <Field
        label="Your full name"
        name="fullName"
        autoComplete="name"
        placeholder="Jane Doe"
        maxLength={200}
        defaultValue={state?.values?.fullName}
        errors={errors?.fullName}
        required
      />
      <Field
        label="Work email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        maxLength={256}
        defaultValue={state?.values?.email}
        errors={errors?.email}
        required
      />
      <div>
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          errors={errors?.password}
          required
        />
        <PasswordChecklist value={password} />
      </div>
      <Field
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        maxLength={72}
        errors={errors?.confirmPassword}
        required
      />

      <SubmitButton pending={pending} className="w-full">
        {pending ? "Creating workspace…" : "Create company account"}
      </SubmitButton>
    </form>
  );
}
