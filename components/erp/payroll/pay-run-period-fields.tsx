"use client";

import { useState } from "react";
import { Field, SelectField } from "@/components/ui/form";
import type { PayFrequency } from "@/lib/types";

/** New pay run: monthly runs pick a month, weekly runs pick the first day of the 7-day week. */
export function PayRunPeriodFields({ thisMonth, today }: { thisMonth: string; today: string }) {
  const [frequency, setFrequency] = useState<PayFrequency>("Monthly");
  return (
    <>
      {/* SelectField has no onChange, so listen for the change bubbling up from its <select>. */}
      <div
        onChange={(e) => {
          const t: EventTarget = e.target;
          if (t instanceof HTMLSelectElement && (t.value === "Monthly" || t.value === "Weekly")) setFrequency(t.value);
        }}
      >
        <SelectField
          label="Staff paid"
          name="frequency"
          defaultValue="Monthly"
          options={[
            { value: "Monthly", label: "Monthly" },
            { value: "Weekly", label: "Weekly" },
          ]}
        />
      </div>
      {frequency === "Monthly" ? (
        <Field
          key="month"
          label="Month"
          name="month"
          type="month"
          defaultValue={thisMonth}
          hint="Covers the whole month. Days before joining or after leaving are filled in as absent."
          required
        />
      ) : (
        <Field
          key="week"
          label="Week starting"
          name="periodStart"
          type="date"
          defaultValue={today}
          hint="Covers this day and the next 6."
          required
        />
      )}
      <Field label="Note" name="note" maxLength={500} placeholder="Optional" />
      <p className="text-xs text-slate-500">
        Every current {frequency.toLowerCase()} employee gets a payslip with their salary, and any loan instalments filled in. You can edit
        each payslip before finalising.
      </p>
    </>
  );
}
