import Link from "next/link";
import { saveEmployee } from "@/app/actions/payroll";
import { ActionForm } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field, SelectField, TextareaField } from "@/components/ui/form";
import type { Employee } from "@/lib/types";

/** Create / edit an employee. Salary is per month for monthly staff and per week for weekly staff. */
export function EmployeeForm({ employee, today, disabled }: { employee?: Employee; today: string; disabled?: boolean }) {
  const e = employee;
  return (
    <ActionForm
      action={saveEmployee}
      submitLabel={e ? "Save changes" : "Add employee"}
      disabled={disabled}
      footer={
        <Link href={e ? `/payroll/employees/${e.id}` : "/payroll/employees"} className={buttonClass("secondary")}>
          Cancel
        </Link>
      }
    >
      {e && <input type="hidden" name="id" value={e.id} />}

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Personal details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" name="name" defaultValue={e?.name} maxLength={200} required autoFocus={!e} />
          <Field label="Employee code" name="code" defaultValue={e?.code} maxLength={30} placeholder="Automatic (E-00001)" />
          <Field label="CNIC / national ID" name="nationalId" defaultValue={e?.nationalId ?? ""} maxLength={30} placeholder="Optional" />
          <Field label="Phone" name="phone" type="tel" defaultValue={e?.phone ?? ""} maxLength={30} placeholder="Optional" />
        </div>
        <TextareaField label="Address" name="address" defaultValue={e?.address ?? ""} maxLength={500} rows={2} />
      </section>

      <section className="space-y-4 border-t border-slate-100 pt-5">
        <h2 className="text-sm font-semibold text-slate-900">Job</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Designation" name="designation" defaultValue={e?.designation ?? ""} maxLength={100} placeholder="e.g. Carpenter" />
          <Field label="Department" name="department" defaultValue={e?.department ?? ""} maxLength={100} placeholder="e.g. Workshop" />
          {/* No default: a forgotten "today" makes every earlier day of the month count as absent. */}
          <Field label="Joined on" name="joinDate" type="date" max={today} defaultValue={e?.joinDate} required />
          <Field
            label="Left on"
            name="leftOn"
            type="date"
            defaultValue={e?.leftOn ?? ""}
            hint="Set when someone leaves. They stop appearing in pay runs after this date."
          />
        </div>
      </section>

      <section className="space-y-4 border-t border-slate-100 pt-5">
        <h2 className="text-sm font-semibold text-slate-900">Pay</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField
            label="Paid"
            name="payFrequency"
            defaultValue={e?.payFrequency ?? "Monthly"}
            options={[
              { value: "Monthly", label: "Monthly" },
              { value: "Weekly", label: "Weekly" },
            ]}
          />
          <Field
            label="Salary"
            name="salary"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={e?.salary}
            hint="Per month, or per week for weekly staff."
            required
          />
          <Field
            label="Overtime rate / hour"
            name="overtimeRatePerHour"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={e?.overtimeRatePerHour ?? 0}
          />
        </div>
        <Field label="Bank account" name="bankAccount" defaultValue={e?.bankAccount ?? ""} maxLength={100} placeholder="Optional, for bank transfers" />
        {e && <p className="text-xs text-slate-500">Salary changes apply to pay runs created or refreshed after saving.</p>}
      </section>

      <TextareaField label="Notes" name="notes" defaultValue={e?.notes ?? ""} maxLength={2000} rows={2} />
    </ActionForm>
  );
}
