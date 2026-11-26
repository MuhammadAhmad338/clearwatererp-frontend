"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createTenant } from "@/app/actions/admin";
import { CredentialsPanel } from "@/components/admin/credentials-panel";
import { PaidUntilField } from "@/components/admin/paid-until-field";
import { Alert, Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/form";
import { PLANS } from "@/lib/types";

export function CreateTenantForm() {
  const [state, action, pending] = useActionState(createTenant, undefined);
  // Remount the form to clear it when starting another company.
  const [formKey, setFormKey] = useState(0);
  const [dismissed, setDismissed] = useState<typeof state>(undefined);

  const created = state?.success && state.credentials && dismissed !== state ? state.credentials : null;

  if (created) {
    return (
      <div className="space-y-4">
        <CredentialsPanel
          title={`${created.companyName} is ready`}
          email={created.email}
          temporaryPassword={created.temporaryPassword}
          companyName={created.companyName}
        />
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/admin/tenants/${created.tenantId}`}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Open company
          </Link>
          <button
            type="button"
            onClick={() => {
              setDismissed(state);
              setFormKey((k) => k + 1);
            }}
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
          >
            Create another
          </button>
        </div>
      </div>
    );
  }

  const v = dismissed === state ? undefined : state?.values;
  const errors = dismissed === state ? undefined : state?.fieldErrors;

  return (
    <form key={formKey} action={action} className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs" noValidate>
      {state?.message && dismissed !== state && <Alert>{state.message}</Alert>}

      <fieldset className="space-y-5">
        <legend className="text-sm font-semibold text-slate-900">Company</legend>
        <Field label="Company name" name="companyName" defaultValue={v?.companyName} errors={errors?.companyName} maxLength={200} required />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Plan"
            name="plan"
            defaultValue={v?.plan ?? "Starter"}
            options={PLANS.map((p) => ({ value: p, label: p }))}
            errors={errors?.plan}
            hint="Starter: 1 user, 1 warehouse · Plus & Pro: unlimited"
          />
          <PaidUntilField defaultValue={v?.paidUntil} errors={errors?.paidUntil} />
        </div>
      </fieldset>

      <fieldset className="space-y-5 border-t border-slate-100 pt-6">
        <legend className="text-sm font-semibold text-slate-900">Owner login</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Owner's full name" name="ownerFullName" defaultValue={v?.ownerFullName} errors={errors?.ownerFullName} maxLength={200} required />
          <Field
            label="Owner's email"
            name="ownerEmail"
            type="email"
            defaultValue={v?.ownerEmail}
            errors={errors?.ownerEmail}
            maxLength={256}
            required
          />
        </div>
        <Field
          label="Temporary password (optional)"
          name="temporaryPassword"
          type="text"
          autoComplete="off"
          defaultValue={v?.temporaryPassword}
          errors={errors?.temporaryPassword}
          hint="Leave blank to generate a secure 12-character password. They must change it at first sign-in."
          maxLength={72}
        />
      </fieldset>

      <fieldset className="border-t border-slate-100 pt-6">
        <TextareaField
          label="Admin notes (private)"
          name="adminNotes"
          defaultValue={v?.adminNotes}
          placeholder="e.g. Paid 3 months via bank transfer, contact on WhatsApp +92…"
          maxLength={2000}
          errors={errors?.adminNotes}
        />
      </fieldset>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-6">
        <Link href="/admin" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
          Cancel
        </Link>
        <SubmitButton pending={pending}>{pending ? "Creating…" : "Create company"}</SubmitButton>
      </div>
    </form>
  );
}
