"use client";

import { useActionState, useState } from "react";
import { resetUserPassword, setTenantActive, updateSubscription } from "@/app/actions/admin";
import { CredentialsPanel } from "@/components/admin/credentials-panel";
import { PaidUntilField } from "@/components/admin/paid-until-field";
import { Alert, SelectField, SubmitButton, TextareaField } from "@/components/ui/form";
import { PLANS, type Plan } from "@/lib/types";

export function SubscriptionForm({
  tenantId,
  plan,
  paidUntil,
  adminNotes,
}: {
  tenantId: string;
  plan: Plan;
  paidUntil: string;
  adminNotes: string;
}) {
  const [state, action, pending] = useActionState(updateSubscription, undefined);

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="tenantId" value={tenantId} />
      {state?.message && <Alert tone={state.success ? "success" : "error"}>{state.message}</Alert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Plan"
          name="plan"
          defaultValue={plan}
          options={PLANS.map((p) => ({ value: p, label: p }))}
          errors={state?.fieldErrors?.plan}
          hint="Starter: 1 user, 1 warehouse · Plus & Pro: unlimited"
        />
        <PaidUntilField defaultValue={paidUntil} current={paidUntil} errors={state?.fieldErrors?.paidUntil} />
      </div>
      <TextareaField
        label="Admin notes (private)"
        name="adminNotes"
        defaultValue={adminNotes}
        placeholder="Payments received, contact details, anything to remember."
        maxLength={2000}
        rows={4}
        errors={state?.fieldErrors?.adminNotes}
      />
      <div className="flex justify-end">
        <SubmitButton pending={pending}>{pending ? "Saving…" : "Save subscription"}</SubmitButton>
      </div>
    </form>
  );
}

export function StatusToggle({ tenantId, isActive, companyName }: { tenantId: string; isActive: boolean; companyName: string }) {
  const [state, action, pending] = useActionState(setTenantActive, undefined);

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (isActive && !confirm(`Switch off ${companyName}? All its users will be signed out and can't sign in until you switch it back on. Data is kept.`)) {
          e.preventDefault();
        }
      }}
      className="space-y-4"
    >
      <input type="hidden" name="tenantId" value={tenantId} />
      <input type="hidden" name="activate" value={String(!isActive)} />
      {state?.message && <Alert tone={state.success ? "success" : "error"}>{state.message}</Alert>}
      <p className="text-sm text-slate-600">
        {isActive
          ? "The company can sign in. Switching it off signs everyone out immediately; their data is kept."
          : "The company is switched off. Nobody can sign in until you switch it back on."}
      </p>
      <button
        type="submit"
        disabled={pending}
        className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold shadow-sm disabled:opacity-60 ${
          isActive
            ? "bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50"
            : "bg-emerald-600 text-white hover:bg-emerald-700"
        }`}
      >
        {pending ? "Saving…" : isActive ? "Switch off company" : "Switch company back on"}
      </button>
    </form>
  );
}

export function ResetPasswordButton({ tenantId, userId, userName }: { tenantId: string; userId: string; userName: string }) {
  const [state, action, pending] = useActionState(resetUserPassword, undefined);
  const [hidden, setHidden] = useState<typeof state>(undefined);
  const creds = state?.success && state.credentials && hidden !== state ? state.credentials : null;

  return (
    <div className="flex flex-col items-end gap-2">
      <form
        action={action}
        onSubmit={(e) => {
          if (!confirm(`Reset ${userName}'s password? Their current password stops working immediately.`)) e.preventDefault();
        }}
      >
        <input type="hidden" name="tenantId" value={tenantId} />
        <input type="hidden" name="userId" value={userId} />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md px-2.5 py-1 text-sm font-semibold text-brand-600 hover:bg-brand-50 disabled:opacity-60"
        >
          {pending ? "Resetting…" : "Reset password"}
        </button>
      </form>
      {state?.message && !state.success && <p className="text-xs text-red-600">{state.message}</p>}
      {creds && (
        <div className="w-full max-w-lg text-left">
          <CredentialsPanel title={`New temporary password for ${userName}`} email={creds.email} temporaryPassword={creds.temporaryPassword} />
          <button type="button" onClick={() => setHidden(state)} className="mt-2 text-xs font-medium text-slate-500 hover:text-slate-700">
            Done, hide password
          </button>
        </div>
      )}
    </div>
  );
}
