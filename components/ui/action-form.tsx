"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { XIcon } from "@/components/icons";
import { Alert, FormErrorsContext, SubmitButton } from "@/components/ui/form";
import { READ_ONLY_REASON } from "@/lib/permissions";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { selectIsReadOnly } from "@/lib/store/slices/session";
import { toastShown } from "@/lib/store/slices/ui";
import type { FormState } from "@/lib/types";
import { buttonClass, type ButtonVariant } from "./button-class";

export type FormAction = (prev: FormState, formData: FormData) => Promise<FormState>;

/** Errors the API returns for keys no field shows (line items, JSON shape), turned into readable lines. */
function unclaimedErrors(fieldErrors: Record<string, string[]> | undefined) {
  if (!fieldErrors) return [];
  return Object.entries(fieldErrors)
    .filter(([key]) => key.includes("[") || key.startsWith("$") || key === "request" || key === "lines")
    .flatMap(([key, messages]) => {
      const line = key.match(/\[(\d+)\]/);
      const prefix = line ? `Line ${Number(line[1]) + 1}: ` : "";
      return messages.map((m) => prefix + m);
    });
}

/**
 * A form posting to a server action. Keeps what the user typed when the action fails
 * (React would reset the form otherwise), shows the action's message, and gives every
 * field its own errors through context.
 */
export function ActionForm({
  action,
  children,
  submitLabel = "Save",
  pendingLabel = "Saving…",
  className = "space-y-5",
  resetOnSuccess = false,
  onSuccess,
  footer,
  disabled,
  hideSuccessMessage,
  secondarySubmit,
  submitField,
  validate,
}: {
  action: FormAction;
  children: ReactNode;
  submitLabel?: string;
  pendingLabel?: string;
  className?: string;
  /** Clear the fields after a successful save (e.g. quick-add forms). */
  resetOnSuccess?: boolean;
  onSuccess?: (state: NonNullable<FormState>) => void;
  /** Extra elements next to the submit button (e.g. Cancel). */
  footer?: ReactNode;
  disabled?: boolean;
  hideSuccessMessage?: boolean;
  /** A second submit button that adds `name=value` to the form (e.g. "Save & post" sends post=true). */
  secondarySubmit?: { label: string; name: string; value: string; disabled?: boolean; disabledReason?: string };
  /** `name=value` sent by the main submit button. */
  submitField?: { name: string; value: string };
  /** Checked before sending; return a message to stop the submit and show it. */
  validate?: () => string | null;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  // Every ActionForm writes, so an expired (read-only) subscription disables it everywhere.
  const readOnly = useAppSelector(selectIsReadOnly);
  disabled = disabled || readOnly;

  // React to each new successful result once.
  useEffect(() => {
    if (!state?.success) return;
    if (resetOnSuccess) formRef.current?.reset();
    onSuccess?.(state);
    // Only when a new state arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const extra = unclaimedErrors(state?.fieldErrors);

  return (
    <form
      ref={formRef}
      noValidate
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const problem = validate?.() ?? null;
        setClientError(problem);
        if (problem) return;
        // Include the clicked button's name/value (for secondarySubmit).
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const formData = new FormData(e.currentTarget, submitter);
        startTransition(() => formAction(formData));
      }}
    >
      {clientError && <Alert>{clientError}</Alert>}
      {!clientError && state?.message && !(state.success && hideSuccessMessage) && (
        <Alert tone={state.success ? "success" : "error"}>
          {state.message}
          {extra.length > 0 && (
            <ul className="mt-1 list-disc pl-4">
              {extra.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}
      <FormErrorsContext value={state?.success ? undefined : state?.fieldErrors}>{children}</FormErrorsContext>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {footer}
        {disabled ? (
          <span className="rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-400">{submitLabel}</span>
        ) : (
          <>
            {secondarySubmit && (
              <button
                type="submit"
                name={secondarySubmit.name}
                value={secondarySubmit.value}
                disabled={pending || secondarySubmit.disabled}
                title={secondarySubmit.disabled ? secondarySubmit.disabledReason : undefined}
                className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {secondarySubmit.label}
              </button>
            )}
            <SubmitButton pending={pending} name={submitField?.name} value={submitField?.value}>
              {pending ? pendingLabel : submitLabel}
            </SubmitButton>
          </>
        )}
      </div>
    </form>
  );
}

/** A button that opens a modal containing an ActionForm; closes itself after a successful save. */
export function FormDialog({
  trigger,
  variant = "primary",
  size = "md",
  title,
  description,
  action,
  children,
  submitLabel,
  disabled,
  disabledReason,
  wide,
}: {
  trigger: ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  title: string;
  description?: ReactNode;
  action: FormAction;
  children: ReactNode;
  submitLabel?: string;
  /** Disables the trigger (no permission, read-only subscription). */
  disabled?: boolean;
  disabledReason?: string;
  wide?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Remount the form each time the dialog opens, so it starts clean.
  const [session, setSession] = useState(0);

  const open = () => {
    setSession((s) => s + 1);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();
  const dispatch = useAppDispatch();
  const readOnly = useAppSelector(selectIsReadOnly);
  if (readOnly && !disabled) {
    disabled = true;
    disabledReason = READ_ONLY_REASON;
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={disabled}
        title={disabled ? disabledReason : undefined}
        className={buttonClass(variant, size)}
      >
        {trigger}
      </button>
      <dialog
        ref={dialogRef}
        className={`m-auto w-[calc(100%-2rem)] rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/40 ${wide ? "max-w-2xl" : "max-w-lg"}`}
        onClick={(e) => e.target === dialogRef.current && close()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button type="button" onClick={close} className="rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Close">
            <XIcon className="size-5" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">
          {session > 0 && (
            <ActionForm
              key={session}
              action={action}
              submitLabel={submitLabel}
              onSuccess={(result) => {
                close();
                // The dialog (and its message) is gone, so confirm with a toast.
                if (result.message) dispatch(toastShown(result.message));
              }}
              footer={
                <button type="button" onClick={close} className={buttonClass("secondary")}>
                  Cancel
                </button>
              }
            >
              {children}
            </ActionForm>
          )}
        </div>
      </dialog>
    </>
  );
}

/** A one-click action (delete, void, deactivate) with a confirmation prompt and inline error. */
export function ConfirmAction({
  action,
  fields,
  label,
  pendingLabel = "Working…",
  confirmText,
  variant = "danger",
  size = "md",
  disabled,
  disabledReason,
}: {
  action: FormAction;
  fields: Record<string, string>;
  label: ReactNode;
  pendingLabel?: string;
  confirmText: string;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const dispatch = useAppDispatch();
  const readOnly = useAppSelector(selectIsReadOnly);
  if (readOnly && !disabled) {
    disabled = true;
    disabledReason = READ_ONLY_REASON;
  }
  useEffect(() => {
    if (state?.success && state.message) dispatch(toastShown(state.message));
  }, [state, dispatch]);

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!confirm(confirmText)) return;
          const fd = new FormData(e.currentTarget);
          startTransition(() => formAction(fd));
        }}
      >
        {Object.entries(fields).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <button
          type="submit"
          disabled={pending || disabled}
          title={disabled ? disabledReason : undefined}
          className={buttonClass(variant, size)}
        >
          {pending ? pendingLabel : label}
        </button>
      </form>
      {state?.message && !state.success && <p className="max-w-xs text-right text-xs text-red-600">{state.message}</p>}
    </div>
  );
}
