import Image from "next/image";
import type { ReactNode } from "react";
import { formatMoney } from "@/lib/format";

/** An A4 sheet: company header on the left, document title/number on the right, optional status stamp. */
export function PrintSheet({
  companyName,
  title,
  number,
  stamp,
  children,
}: {
  companyName: string;
  title: string;
  number?: string | null;
  /** e.g. "DRAFT", "VOIDED", "CANCELLED": shown prominently so it's never mistaken for a final document. */
  stamp?: { text: string; tone: "red" | "gray" | "amber" };
  children: ReactNode;
}) {
  const stampTone = {
    red: "border-red-500 text-red-600",
    gray: "border-slate-400 text-slate-500",
    amber: "border-amber-500 text-amber-600",
  };
  return (
    <article className="relative mx-auto w-full max-w-[210mm] bg-white px-[14mm] py-[12mm] text-[13px] leading-snug text-slate-900 shadow-lg print:max-w-none print:p-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-5">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="" width={48} height={48} className="size-12" />
          <div>
            <p className="text-lg font-bold leading-tight">{companyName}</p>
            <p className="text-xs text-slate-500">Powered by ClearwaterERP</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold uppercase tracking-wide text-slate-800">{title}</p>
          {number && <p className="mt-0.5 font-mono text-base font-semibold">{number}</p>}
          {stamp && (
            <p className={`mt-2 inline-block rotate-[-4deg] rounded border-2 px-3 py-0.5 text-sm font-black tracking-widest ${stampTone[stamp.tone]}`}>
              {stamp.text}
            </p>
          )}
        </div>
      </header>
      <div className="space-y-6 pt-6">{children}</div>
    </article>
  );
}

/** Two-column "Supplier / details" block. */
export function PrintInfo({ left, right }: { left: ReactNode; right: { label: string; value: ReactNode }[] }) {
  return (
    <section className="grid grid-cols-2 gap-8">
      <div>{left}</div>
      <dl className="ml-auto grid w-full max-w-[75mm] grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {right.map((r) => (
          <div key={r.label} className="contents">
            <dt className="text-slate-500">{r.label}</dt>
            <dd className="text-right font-medium">{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Name/address block for a supplier or customer. */
export function PrintParty({
  heading,
  name,
  code,
  lines,
}: {
  heading: string;
  name: string;
  code?: string;
  lines: (string | null | undefined)[];
}) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{heading}</p>
      <p className="mt-1 text-base font-semibold">{name}</p>
      {code && <p className="font-mono text-xs text-slate-500">{code}</p>}
      {lines.filter(Boolean).map((l) => (
        <p key={l} className="whitespace-pre-line text-slate-700">
          {l}
        </p>
      ))}
    </div>
  );
}

/** Line-items table; thead repeats on every printed page. */
export function PrintTable({ head, children }: { head: { label: string; right?: boolean }[]; children: ReactNode }) {
  return (
    <table className="w-full border-collapse">
      <thead className="[display:table-header-group]">
        <tr className="border-y border-slate-300 bg-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-600">
          {head.map((h) => (
            <th key={h.label} className={`px-2 py-2 font-semibold ${h.right ? "text-right" : ""}`}>
              {h.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200">{children}</tbody>
    </table>
  );
}

export function PrintTd({ children, right, className = "" }: { children?: ReactNode; right?: boolean; className?: string }) {
  return <td className={`break-inside-avoid px-2 py-2 align-top ${right ? "text-right tabular-nums" : ""} ${className}`}>{children}</td>;
}

/** Subtotal / discount / tax / total. */
export function PrintTotals({ rows }: { rows: { label: string; value: number; strong?: boolean; negative?: boolean }[] }) {
  return (
    <dl className="ml-auto w-full max-w-[80mm] break-inside-avoid">
      {rows.map((r) => (
        <div
          key={r.label}
          className={`flex justify-between gap-6 py-1 ${r.strong ? "mt-1 border-t-2 border-slate-900 pt-2 text-base font-bold" : ""}`}
        >
          <dt className={r.strong ? "" : "text-slate-600"}>{r.label}</dt>
          <dd className="tabular-nums">
            {r.negative && r.value !== 0 ? "−" : ""}
            {formatMoney(Math.abs(r.value))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function PrintNotes({ notes, footer }: { notes?: string | null; footer?: ReactNode }) {
  return (
    <section className="break-inside-avoid space-y-4">
      {notes && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Notes</p>
          <p className="mt-1 whitespace-pre-line text-slate-700">{notes}</p>
        </div>
      )}
      {footer && <div className="border-t border-slate-200 pt-3 text-[11px] text-slate-500">{footer}</div>}
    </section>
  );
}

export function PrintSkeleton() {
  return <div className="mx-auto h-[297mm] w-full max-w-[210mm] animate-pulse bg-white shadow-lg" />;
}
