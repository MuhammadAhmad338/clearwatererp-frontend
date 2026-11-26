"use client";

import { useEffect } from "react";
import { AlertIcon, CheckCircleIcon, XIcon } from "@/components/icons";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { selectToasts, toastDismissed, type Toast } from "@/lib/store/slices/ui";

const AUTO_DISMISS_MS = 4500;

/** Shows notifications from the ui slice (e.g. "Payment received" after a dialog closes). */
export function Toaster() {
  const toasts = useAppSelector(selectToasts);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 print:hidden bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const timer = setTimeout(() => dispatch(toastDismissed(toast.id)), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id]);

  const tone = {
    success: "border-emerald-200 bg-white text-slate-800 [&_svg.icon]:text-emerald-600",
    error: "border-red-200 bg-white text-slate-800 [&_svg.icon]:text-red-600",
    info: "border-brand-200 bg-white text-slate-800 [&_svg.icon]:text-brand-600",
  }[toast.tone];
  const Icon = toast.tone === "success" ? CheckCircleIcon : AlertIcon;

  return (
    <div role="status" className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${tone}`}>
      <Icon className="icon mt-px size-5 shrink-0" />
      <p className="flex-1">{toast.message}</p>
      <button onClick={() => dispatch(toastDismissed(toast.id))} className="text-slate-400 hover:text-slate-600" aria-label="Dismiss">
        <XIcon className="size-4" />
      </button>
    </div>
  );
}
