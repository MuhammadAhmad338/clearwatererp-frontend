import Link from "next/link";
import type { ReactNode } from "react";
import { LockIcon } from "@/components/icons";
import { LiveSearchInput } from "./live-search";

export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <div className="space-y-2">
      {back && (
        <Link href={back.href} className="text-sm font-medium text-slate-500 hover:text-slate-700">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className = "",
  bodyClassName = "p-6",
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white shadow-xs ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            {title && <h2 className="font-semibold">{title}</h2>}
            {description && <p className="text-sm text-slate-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="font-medium text-slate-900">{title}</p>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function NoAccess({ what }: { what: string }) {
  return (
    <div className="mx-auto mt-12 max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100">
        <LockIcon className="size-6 text-slate-500" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">No access to {what}</h2>
      <p className="mt-1.5 text-sm text-slate-600">Your role doesn&apos;t include this. Ask your company owner to give you access.</p>
    </div>
  );
}

const badgeTones = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  blue: "bg-brand-50 text-brand-700 ring-brand-600/20",
  gray: "bg-slate-100 text-slate-600 ring-slate-500/20",
} as const;

export function Badge({ tone = "gray", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeTones[tone]}`}>
      {children}
    </span>
  );
}

/** Table wrapper with consistent styling; pass <thead>/<tbody> as children. */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, align = "left", className = "" }: { children?: ReactNode; align?: "left" | "right"; className?: string }) {
  return (
    <th
      className={`bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 ${align === "right" ? "text-right" : "text-left"} ${className}`}
    >
      {children}
    </th>
  );
}

export function Td({ children, align = "left", className = "" }: { children?: ReactNode; align?: "left" | "right"; className?: string }) {
  return <td className={`px-5 py-3 align-top ${align === "right" ? "text-right tabular-nums" : ""} ${className}`}>{children}</td>;
}

export function Pagination({
  page,
  pageSize,
  totalCount,
  hrefFor,
}: {
  page: number;
  pageSize: number;
  totalCount: number;
  hrefFor: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(totalCount / pageSize));
  if (totalCount === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(totalCount, page * pageSize);
  const btn = "rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200 hover:bg-slate-50";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
      <span>
        {from.toLocaleString()}–{to.toLocaleString()} of {totalCount.toLocaleString()}
      </span>
      {pages > 1 && (
        <div className="flex gap-2">
          {page > 1 && (
            <Link href={hrefFor(page - 1)} className={btn}>
              Previous
            </Link>
          )}
          {page < pages && (
            <Link href={hrefFor(page + 1)} className={btn}>
              Next
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/** A GET form for list filters. Children are inputs named like the query params. */
export function FilterBar({ action, children }: { action: string; children: ReactNode }) {
  return (
    <form action={action} className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4">
      {children}
      <button type="submit" className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800">
        Apply
      </button>
      <Link href={action} className="px-1 py-2 text-sm font-medium text-slate-500 hover:text-slate-700">
        Clear
      </Link>
    </form>
  );
}

const filterInput =
  "block rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

/** Search box for list pages: results update as you type (Enter and Apply still work too). */
export function FilterSearch({ name = "search", defaultValue, placeholder }: { name?: string; defaultValue?: string; placeholder: string }) {
  return (
    <label className="min-w-56 flex-1 sm:max-w-xs">
      <span className="sr-only">{placeholder}</span>
      <LiveSearchInput name={name} defaultValue={defaultValue} placeholder={placeholder} className={`${filterInput} w-full`} />
    </label>
  );
}

export function FilterSelect({
  name,
  label,
  defaultValue,
  options,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="text-xs font-medium text-slate-500">
      <span className="mb-1 block">{label}</span>
      <select name={name} defaultValue={defaultValue} className={filterInput}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterDate({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string }) {
  return (
    <label className="text-xs font-medium text-slate-500">
      <span className="mb-1 block">{label}</span>
      <input type="date" name={name} defaultValue={defaultValue} className={filterInput} />
    </label>
  );
}

export function FilterCheckbox({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 py-2 text-sm text-slate-700">
      <input type="checkbox" name={name} value="1" defaultChecked={defaultChecked} className="size-4 accent-brand-600" />
      {label}
    </label>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-5" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-9 animate-pulse rounded bg-slate-100" />
      ))}
    </div>
  );
}
