"use client";

import { useActionState, useState } from "react";
import { completeRequiredPasswordChange } from "@/app/actions/auth";
import { Alert, Field, PasswordChecklist, SubmitButton } from "@/components/ui/form";

export function ForcedPasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(completeRequiredPasswordChange, undefined);
  const [newPassword, setNewPassword] = useState("");
  const errors = state?.fieldErrors;

  return (
    <form action={action} className="space-y-5" noValidate>
      {/* Lets password managers save the new password against the right account. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      {state?.message && <Alert>{state.message}</Alert>}

      <Field
        label="Temporary password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        hint="The password you were sent."
        errors={errors?.currentPassword}
        required
        autoFocus
      />
      <div>
        <Field
          label="New password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          maxLength={72}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          errors={errors?.newPassword}
          required
        />
        <PasswordChecklist value={newPassword} />
      </div>
      <Field
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        maxLength={72}
        errors={errors?.confirmPassword}
        required
      />

      <SubmitButton pending={pending} className="w-full">
        {pending ? "Saving…" : "Save password and continue"}
      </SubmitButton>
    </form>
  );
}
