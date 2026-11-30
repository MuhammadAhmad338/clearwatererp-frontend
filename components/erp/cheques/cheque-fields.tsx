"use client";

import { useState } from "react";
import { Field, SelectField, TextareaField } from "@/components/ui/form";
import type { ChequeDirection } from "@/lib/types";

export type PartyOption = { id: string; code: string; name: string };

export type ChequeInitial = {
  direction?: ChequeDirection;
  partyId?: string;
  chequeNumber?: string;
  bankName?: string;
  branchName?: string | null;
  chequeDate?: string;
  issueDate?: string;
  amount?: number;
  note?: string | null;
};

/**
 * Cheque fields for the create form and the edit dialog. Received cheques come from a customer,
 * issued ones go to a supplier, so the party list follows the direction. `null` lists mean the role
 * can't see that party type.
 */
export function ChequeFields({
  customers,
  suppliers,
  initial = {},
  directionLocked,
  today,
}: {
  customers: PartyOption[] | null;
  suppliers: PartyOption[] | null;
  initial?: ChequeInitial;
  /** Editing: the direction can't change. */
  directionLocked?: boolean;
  today: string;
}) {
  const [direction, setDirection] = useState<ChequeDirection>(initial.direction ?? "Received");
  const received = direction === "Received";
  const parties = received ? customers : suppliers;
  // Keep the chosen party only if it belongs to the current list.
  const initialParty = parties?.some((p) => p.id === initial.partyId) ? initial.partyId : undefined;

  return (
    <div className="space-y-5">
      {directionLocked ? (
        <input type="hidden" name="direction" value={direction} />
      ) : (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-700">Cheque</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                { value: "Received", title: "Received from a customer", hint: "They pay you. Deposit it in your bank." },
                { value: "Issued", title: "Issued to a supplier", hint: "You pay them. Clear it when your bank pays." },
              ] as const
            ).map((o) => (
              <label
                key={o.value}
                className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm transition ${
                  direction === o.value ? "border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20" : "border-slate-300 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="direction"
                  value={o.value}
                  checked={direction === o.value}
                  onChange={() => setDirection(o.value)}
                  className="mt-0.5 size-4 accent-brand-600"
                />
                <span>
                  <span className="block font-medium text-slate-900">{o.title}</span>
                  <span className="block text-xs text-slate-500">{o.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {parties === null ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
          Your role can&apos;t see the {received ? "customer" : "supplier"} list. Ask your company owner for &ldquo;View{" "}
          {received ? "customers" : "suppliers"}&rdquo; access.
        </p>
      ) : (
        <SelectField
          key={direction}
          label={received ? "Customer" : "Supplier"}
          name="partyId"
          defaultValue={initialParty}
          placeholder={parties.length ? `Choose a ${received ? "customer" : "supplier"}…` : `No ${received ? "customers" : "suppliers"} yet`}
          options={parties.map((p) => ({ value: p.id, label: `${p.code} · ${p.name}` }))}
          required
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Cheque number" name="chequeNumber" defaultValue={initial.chequeNumber} maxLength={30} required />
        <Field
          label="Amount"
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          defaultValue={initial.amount}
          required
        />
        <Field
          label="Bank"
          name="bankName"
          defaultValue={initial.bankName}
          maxLength={100}
          placeholder={received ? "Customer's bank" : "Your bank"}
          required
        />
        <Field label="Branch" name="branchName" defaultValue={initial.branchName ?? ""} maxLength={100} placeholder="Optional" />
        <Field
          label="Cheque date"
          name="chequeDate"
          type="date"
          defaultValue={initial.chequeDate ?? today}
          hint="The date written on it. A later date makes it post-dated."
          required
        />
        <Field
          label={received ? "Received on" : "Issued on"}
          name="issueDate"
          type="date"
          max={today}
          defaultValue={initial.issueDate ?? today}
          required={directionLocked}
        />
      </div>
      <TextareaField label="Note" name="note" defaultValue={initial.note ?? ""} maxLength={500} rows={2} />
      <p className="text-xs text-slate-500">
        Recording a cheque doesn&apos;t change the {received ? "customer's" : "supplier's"} balance. That happens when it clears.
      </p>
    </div>
  );
}
