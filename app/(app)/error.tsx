"use client";

import { AlertIcon } from "@/components/icons";

export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50">
        <AlertIcon className="size-6 text-red-600" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">Something went wrong</h2>
      <p className="mt-1.5 text-sm text-slate-600">
        {error.message || "We couldn't load this page."} If the problem continues, check that the ClearwaterERP API is
        running.
      </p>
      <button
        onClick={() => retry()}
        className="mt-6 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Try again
      </button>
    </div>
  );
}
