"use client";

import { createContext, use, useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { AlertIcon, CheckCircleIcon, EyeIcon, EyeOffIcon } from "@/components/icons";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: ReactNode;
  /** Optional element rendered to the right of the label (e.g. "Forgot password?"). */
  aside?: ReactNode;
};

/** Field errors of the surrounding <ActionForm>, so fields can show their own errors. */
export const FormErrorsContext = createContext<Record<string, string[]> | undefined>(undefined);

/** Explicit `errors` win; otherwise errors for `name` from the surrounding form. */
function useFieldErrors(name: string, explicit?: string[]) {
  const ctx = use(FormErrorsContext);
  return explicit ?? ctx?.[name];
}

const inputBase =
  "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-50";
const inputOk = "border-slate-300 focus:border-brand-500 focus:ring-brand-500/15";
const inputErr = "border-red-400 focus:border-red-500 focus:ring-red-500/15";

export function Field({ label, name, errors: explicitErrors, hint, aside, type = "text", className, ...props }: FieldProps) {
  const id = useId();
  const errors = useFieldErrors(name, explicitErrors);
  const [reveal, setReveal] = useState(false);
  const isPassword = type === "password";
  const hasError = !!errors?.length;
  const describedBy = hasError ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={isPassword && reveal ? "text" : type}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          className={`${inputBase} ${hasError ? inputErr : inputOk} ${isPassword ? "pr-10" : ""}`}
          {...props}
          onWheel={(ev) => {
            // Browsers change a focused number box when the page is scrolled over it (45,000 → 44,999.89).
            if (type === "number") ev.currentTarget.blur();
            props.onWheel?.(ev);
          }}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-600"
            aria-label={reveal ? "Hide password" : "Show password"}
            tabIndex={-1}
          >
            {reveal ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        )}
      </div>
      {hasError ? (
        <ul id={`${id}-error`} className="mt-1.5 space-y-0.5 text-xs text-red-600">
          {errors!.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  pending,
  children,
  className = "",
  name,
  value,
}: {
  pending: boolean;
  children: ReactNode;
  className?: string;
  /** Sent with the form when this button submits it. */
  name?: string;
  value?: string;
}) {
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      {pending && (
        <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".25" strokeWidth="4" />
          <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      )}
      {children}
    </button>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-brand-200 bg-brand-50 text-brand-800",
  }[tone];
  const Icon = tone === "success" ? CheckCircleIcon : AlertIcon;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${styles}`}>
      <Icon className="mt-px size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

/** Live checklist mirroring the API's password rules. */
export function PasswordChecklist({ value }: { value: string }) {
  const rules = [
    { ok: value.length >= 8 && value.length <= 72, label: "8–72 characters" },
    { ok: /[A-Za-z]/.test(value), label: "A letter" },
    { ok: /[0-9]/.test(value), label: "A number" },
  ];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {rules.map((r) => (
        <li key={r.label} className={`flex items-center gap-1.5 ${r.ok ? "text-emerald-600" : "text-slate-500"}`}>
          <span className={`size-1.5 rounded-full ${r.ok ? "bg-emerald-500" : "bg-slate-300"}`} />
          {r.label}
        </li>
      ))}
    </ul>
  );
}

type SelectFieldProps = {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  errors?: string[];
  hint?: ReactNode;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  /** Adds an empty first option with this text (e.g. "No category"). */
  placeholder?: string;
};

export function SelectField({
  label,
  name,
  options,
  defaultValue,
  errors: explicitErrors,
  hint,
  className,
  required,
  disabled,
  placeholder,
}: SelectFieldProps) {
  const id = useId();
  const errors = useFieldErrors(name, explicitErrors);
  const hasError = !!errors?.length;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        required={required}
        disabled={disabled}
        aria-invalid={hasError || undefined}
        className={`${inputBase} ${hasError ? inputErr : inputOk} pr-8`}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hasError ? (
        <p className="mt-1.5 text-xs text-red-600">{errors!.join(" ")}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

type TextareaFieldProps = {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  errors?: string[];
  className?: string;
};

export function TextareaField({ label, name, errors: explicitErrors, className, rows = 3, ...props }: TextareaFieldProps) {
  const id = useId();
  const errors = useFieldErrors(name, explicitErrors);
  const hasError = !!errors?.length;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <textarea id={id} name={name} rows={rows} className={`${inputBase} ${hasError ? inputErr : inputOk}`} {...props} />
      {hasError && <p className="mt-1.5 text-xs text-red-600">{errors!.join(" ")}</p>}
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}

export function CheckboxField({
  label,
  name,
  defaultChecked,
  hint,
  disabled,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  const errors = useFieldErrors(name);
  return (
    <div>
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          name={name}
          type="checkbox"
          defaultChecked={defaultChecked}
          disabled={disabled}
          className="mt-0.5 size-4 rounded border-slate-300 text-brand-600 accent-brand-600 focus:ring-brand-500"
        />
        <label htmlFor={id} className="text-sm">
          <span className="font-medium text-slate-700">{label}</span>
          {hint && <span className="block text-xs text-slate-500">{hint}</span>}
        </label>
      </div>
      {errors?.length ? <p className="mt-1 text-xs text-red-600">{errors.join(" ")}</p> : null}
    </div>
  );
}
