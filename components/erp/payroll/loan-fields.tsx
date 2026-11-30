import { Field, SelectField } from "@/components/ui/form";
import { PAYMENT_METHODS } from "@/lib/types";

/**
 * Fields for a new advance or loan (inside a FormDialog posting to createLoan).
 * Pass `employeeId` to lock it to one employee, or `employees` to choose.
 */
export function LoanFields({
  employeeId,
  employees,
  today,
}: {
  employeeId?: string;
  employees?: { id: string; code: string; name: string }[];
  today: string;
}) {
  return (
    <>
      {employeeId ? (
        <input type="hidden" name="employeeId" value={employeeId} />
      ) : (
        <SelectField
          label="Employee"
          name="employeeId"
          placeholder="Choose an employee…"
          options={(employees ?? []).map((e) => ({ value: e.id, label: `${e.code} · ${e.name}` }))}
          required
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Type"
          name="type"
          defaultValue="Advance"
          options={[
            { value: "Advance", label: "Salary advance" },
            { value: "Loan", label: "Loan (in instalments)" },
          ]}
        />
        <Field label="Date" name="loanDate" type="date" max={today} defaultValue={today} />
        <Field label="Amount" name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" required />
        <Field
          label="Deduct per pay run"
          name="instalmentAmount"
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          placeholder="Full amount"
          hint="Leave empty to recover it all from the next salary."
        />
        <SelectField label="Paid by" name="method" defaultValue="Cash" options={PAYMENT_METHODS} />
        <Field label="Reference" name="reference" maxLength={100} placeholder="Optional" />
      </div>
      <Field label="Note" name="note" maxLength={500} placeholder="Optional" />
    </>
  );
}
