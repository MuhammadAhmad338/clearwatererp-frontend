import { CheckboxField, Field, TextareaField } from "@/components/ui/form";
import { todayIso } from "@/lib/dates";
import type { PartyConfig } from "@/lib/party";
import type { PartyDto } from "@/lib/types";

/** Fields for creating (no party) or editing a customer/supplier. */
export function PartyFields({ cfg, party }: { cfg: PartyConfig; party?: PartyDto }) {
  return (
    <>
      <input type="hidden" name="kind" value={cfg.kind} />
      {party && <input type="hidden" name="id" value={party.id} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Name" name="name" defaultValue={party?.name} maxLength={200} className="sm:col-span-2" required />
        <Field
          label="Code"
          name="code"
          defaultValue={party?.code}
          maxLength={30}
          placeholder={party ? undefined : "Automatic"}
          hint={party ? undefined : `Leave empty for the next ${cfg.kind === "customers" ? "C" : "S"}-00001.`}
          required={!!party}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Contact person" name="contactPerson" defaultValue={party?.contactPerson ?? ""} maxLength={200} />
        <Field label="Phone" name="phone" type="tel" defaultValue={party?.phone ?? ""} maxLength={30} />
        <Field label="Email" name="email" type="email" defaultValue={party?.email ?? ""} maxLength={256} />
      </div>
      <TextareaField label="Address" name="address" defaultValue={party?.address ?? ""} rows={2} maxLength={500} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Tax number" name="taxNumber" defaultValue={party?.taxNumber ?? ""} maxLength={50} hint="VAT / GST / NTN" />
        <Field
          label="Credit limit"
          name="creditLimit"
          type="number"
          step="0.01"
          min="0"
          defaultValue={party?.creditLimit ?? ""}
          hint="Optional"
        />
        <Field
          label="Payment terms (days)"
          name="paymentTermsDays"
          type="number"
          min="0"
          max="365"
          step="1"
          defaultValue={party?.paymentTermsDays ?? 0}
          hint="0 = due immediately"
        />
      </div>
      {!party && (
        <div className="grid gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
          <Field
            label="Opening balance"
            name="openingBalance"
            type="number"
            step="0.01"
            defaultValue={0}
            hint={`What ${cfg.kind === "customers" ? "they owe you" : "you owe them"} today. Negative = advance.`}
          />
          <Field label="As of" name="openingBalanceDate" type="date" max={todayIso()} hint="Defaults to today." />
        </div>
      )}
      <TextareaField label="Notes" name="notes" defaultValue={party?.notes ?? ""} rows={2} maxLength={2000} />
      {party && <CheckboxField label="Active" name="isActive" defaultChecked={party.isActive} hint="Inactive records are hidden from lists." />}
    </>
  );
}
