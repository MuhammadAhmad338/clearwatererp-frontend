"use client";

import { useState } from "react";
import { addMonths, renewalBase } from "@/lib/dates";
import { formatDate } from "@/lib/format";

/** Date input with quick "+1 month / +3 months / +1 year" buttons for renewals. */
export function PaidUntilField({
  defaultValue = "",
  current,
  errors,
}: {
  defaultValue?: string;
  /** Current paid-until date; quick buttons extend from it (or from today if it has passed). */
  current?: string;
  errors?: string[];
}) {
  const [value, setValue] = useState(defaultValue);
  const hasError = !!errors?.length;
  const quick = [
    { label: "+1 month", months: 1 },
    { label: "+3 months", months: 3 },
    { label: "+6 months", months: 6 },
    { label: "+1 year", months: 12 },
  ];

  return (
    <div>
      <label htmlFor="paidUntil" className="mb-1.5 block text-sm font-medium text-slate-700">
        Paid until
      </label>
      <input
        id="paidUntil"
        name="paidUntil"
        type="date"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={hasError || undefined}
        className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-xs outline-none focus:ring-4 ${
          hasError
            ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
            : "border-slate-300 focus:border-brand-500 focus:ring-brand-500/15"
        }`}
        required
      />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {quick.map((q) => (
          <button
            key={q.months}
            type="button"
            onClick={() => setValue(addMonths(renewalBase(current), q.months))}
            className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
          >
            {q.label}
          </button>
        ))}
      </div>
      {hasError ? (
        <p className="mt-1.5 text-xs text-red-600">{errors!.join(" ")}</p>
      ) : (
        <p className="mt-1.5 text-xs text-slate-500">
          Last paid day (inclusive). After it the company becomes read-only.
          {current && ` Quick buttons extend from ${formatDate(renewalBase(current))}.`}
        </p>
      )}
    </div>
  );
}
