"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { findProductByCode } from "@/app/actions/erp";
import { ScanIcon } from "@/components/icons";

/** Scan (barcode scanners type + Enter) or type a barcode/SKU to jump to the product. */
export function BarcodeLookup() {
  const [state, action, pending] = useActionState(findProductByCode, undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  // Hide the last error once the user starts typing a new code.
  const [dismissed, setDismissed] = useState<typeof state>(undefined);
  const error = dismissed === state ? undefined : (state?.fieldErrors?.code?.[0] ?? state?.message);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        // Nothing to look up: just put the cursor in the box instead of showing an error.
        if (!String(fd.get("code") ?? "").trim()) {
          inputRef.current?.focus();
          return;
        }
        startTransition(() => action(fd));
      }}
      className="relative w-full sm:w-auto"
    >
      <div
        className={`flex items-center gap-2 rounded-lg border bg-white px-3 shadow-xs focus-within:ring-4 ${
          error
            ? "border-red-400 focus-within:border-red-500 focus-within:ring-red-500/15"
            : "border-slate-300 focus-within:border-brand-500 focus-within:ring-brand-500/15"
        }`}
      >
        <ScanIcon className="size-4 shrink-0 text-slate-400" />
        <input
          ref={inputRef}
          name="code"
          placeholder="Scan barcode, or type SKU / name"
          autoComplete="off"
          aria-label="Barcode or SKU"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "barcode-lookup-error" : undefined}
          onChange={() => error && setDismissed(state)}
          className="w-full min-w-48 bg-transparent py-2 text-sm outline-none placeholder:text-slate-400"
        />
        <button type="submit" disabled={pending} className="text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-50">
          {pending ? "…" : "Find"}
        </button>
      </div>
      {/* Floats below the box so it doesn't push the header buttons out of line. */}
      {error && (
        <p
          id="barcode-lookup-error"
          role="alert"
          className="absolute left-0 top-full z-10 mt-1 rounded-md bg-red-50 px-2 py-1 text-xs text-red-700 shadow-sm ring-1 ring-red-200"
        >
          {error}
        </p>
      )}
    </form>
  );
}
