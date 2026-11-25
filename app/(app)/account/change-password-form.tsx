"use client";

import { useActionState, useState } from "react";
import { changePassword } from "@/app/actions/auth";
import { Alert, Field, PasswordChecklist, SubmitButton } from "@/components/ui/form";
import type { FormState } from "@/lib/types";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  const [newPassword, setNewPassword] = useState("");
  const [seenState, setSeenState] = useState<FormState>(state);

  // Clear the controlled field after a successful change (the form resets the others).
  if (state !== seenState) {
    setSeenState(state);
    if (state?.success) setNewPassword("");
  }
  const errors = state?.fieldErrors;

  return (
    <form action={action} className="max-w-md space-y-5" noValidate>
      {state?.message && <Alert tone={state.success ? "success" : "error"}>{state.message}</Alert>}

      <Field
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        errors={errors?.currentPassword}
        required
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

      <SubmitButton pending={pending}>{pending ? "Updating…" : "Update password"}</SubmitButton>
    </form>
  );
}
