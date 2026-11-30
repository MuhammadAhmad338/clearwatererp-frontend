"use client";

import { use } from "react";
import { FormErrorsContext } from "@/components/ui/form";

export type CustomerOptionLite = { id: string; code: string; name: string };

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

/** Customer dropdown that shows its own error (from the server, or when left empty on submit). */
export function CustomerSelect({
  customers,
  value,
  onChange,
  missing,
  disabled,
}: {
  customers: CustomerOptionLite[];
  value: string;
  onChange: (id: string) => void;
  missing: boolean;
  /** Locked when the document comes from an order (the customer can't change). */
  disabled?: boolean;
}) {
  const serverError = use(FormErrorsContext)?.customerId?.[0];
  const error = missing ? "Choose a customer." : value ? undefined : serverError;
  return (
    <>
      <select
        id="customerId"
        name={disabled ? undefined : "customerId"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} disabled:bg-slate-50 ${error ? "border-red-400 focus:border-red-500 focus:ring-red-500/15" : ""}`}
        required
      >
        <option value="">Choose a customer…</option>
        {customers.map((c) => (
          <option key={c.id} value={c.id}>
            {c.code} · {c.name}
          </option>
        ))}
      </select>
      {/* A disabled select isn't submitted, so send the value separately. */}
      {disabled && <input type="hidden" name="customerId" value={value} />}
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </>
  );
}
