import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChequeDateHint, ChequeDirectionBadge, ChequeStatusBadge } from "@/components/erp/finance-badges";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";
import {
  Card,
  EmptyState,
  FilterBar,
  FilterDate,
  FilterSearch,
  FilterSelect,
  NoAccess,
  PageHeader,
  Pagination,
  Table,
  TableSkeleton,
  Td,
  Th,
} from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { formatDate, formatMoney } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import {
  CHEQUE_DIRECTIONS,
  CHEQUE_STATUSES,
  type Cheque,
  type ChequeDirectionSummary,
  type ChequeSummary,
  type ChequeSummaryRow,
  type PagedResult,
} from "@/lib/types";

export const metadata: Metadata = { title: "Cheques" };

export default function ChequesPage({ searchParams }: PageProps<"/cheques">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Register searchParams={searchParams} />
    </Suspense>
  );
}

function SummaryCard({ title, hint, s, tone }: { title: string; hint: string; s: ChequeDirectionSummary; tone: "green" | "blue" }) {
  const open = s.pending.amount + s.deposited.amount + s.bounced.amount;
  const rows = [
    { label: "Pending", t: s.pending },
    { label: "Deposited", t: s.deposited },
    { label: "Bounced", t: s.bounced, warn: s.bounced.count > 0 },
  ];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className={`size-2 rounded-full ${tone === "green" ? "bg-emerald-500" : "bg-brand-500"}`} aria-hidden />
      </div>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums">{formatMoney(open)}</p>
      <p className="text-xs text-slate-400">{hint}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
        {rows.map((r) => (
          <div key={r.label}>
            <dt className={r.warn ? "font-medium text-red-600" : "text-slate-500"}>
              {r.label} · {r.t.count}
            </dt>
            <dd className={`mt-0.5 font-medium tabular-nums ${r.warn ? "text-red-600" : "text-slate-800"}`}>{formatMoney(r.t.amount)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function AttentionList({ title, rows, empty }: { title: string; rows: ChequeSummaryRow[]; empty: string }) {
  return (
    <Card title={title} bodyClassName="">
      {rows.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-slate-500">{empty}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.slice(0, 6).map((r) => (
            <li key={r.id}>
              <Link href={`/cheques/${r.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/60">
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-medium text-slate-900">{r.partyName}</span>
                    <ChequeDirectionBadge direction={r.direction} />
                  </span>
                  <span className="block text-xs text-slate-500">
                    #{r.chequeNumber} · {r.bankName} · {formatDate(r.chequeDate)}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-medium tabular-nums">{formatMoney(r.amount)}</span>
                  <ChequeDateHint days={r.daysToChequeDate} status={r.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {rows.length > 6 && <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">And {rows.length - 6} more</p>}
    </Card>
  );
}

async function Register({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Cheques")) return <PlanUpgrade module="Cheques" />;
  if (!can(user, P.ChequesView)) return <NoAccess what="cheques" />;

  const search = param(sp, "search");
  const direction = oneOf(sp, "direction", CHEQUE_DIRECTIONS);
  const status = oneOf(sp, "status", CHEQUE_STATUSES);
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);
  const [data, summary] = await Promise.all([
    erpFetch<PagedResult<Cheque>>(`/api/cheques${qs({ search, direction, status, from, to, page, pageSize: 25 })}`),
    erpFetch<ChequeSummary>("/api/cheques/summary"),
  ]);
  const write = writeAccess(user, P.ChequesManage);
  const filtered = !!(search || direction || status || from || to);
  const overdue = [...summary.received.overdue, ...summary.issued.overdue].sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));
  const dueSoon = [...summary.received.dueSoon, ...summary.issued.dueSoon].sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cheques"
        description="Cheques from customers and to suppliers, including post-dated ones. A cheque changes the balance only when it clears."
        actions={
          write.allowed ? (
            <Link href="/cheques/new" className={buttonClass()}>
              <PlusIcon className="size-4" /> Record cheque
            </Link>
          ) : (
            <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
              <PlusIcon className="size-4" /> Record cheque
            </span>
          )
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        <SummaryCard title="To collect (received)" hint="Open cheques from customers" s={summary.received} tone="green" />
        <SummaryCard title="To be paid (issued)" hint="Open cheques to suppliers" s={summary.issued} tone="blue" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AttentionList title="Date passed, still pending" rows={overdue} empty="Nothing overdue. Every cheque that's due has been banked." />
        <AttentionList title={`Due in the next ${summary.dueWithinDays} days`} rows={dueSoon} empty="No pending cheques fall due this week." />
      </div>

      <Card bodyClassName="">
        <FilterBar action="/cheques">
          <FilterSearch defaultValue={search} placeholder="Cheque no., bank or party…" />
          <FilterSelect
            name="direction"
            label="Type"
            defaultValue={direction}
            options={[{ value: "", label: "Received & issued" }, { value: "Received", label: "Received" }, { value: "Issued", label: "Issued" }]}
          />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...CHEQUE_STATUSES.map((s) => ({ value: s, label: s }))]}
          />
          <FilterDate name="from" label="Cheque date from" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No cheques match" : "No cheques yet"}
            description={filtered ? "Try other filters." : "Record a cheque when a customer hands you one or you write one to a supplier."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Cheque</Th>
                <Th>From / to</Th>
                <Th>Cheque date</Th>
                <Th>Status</Th>
                <Th align="right">Amount</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/cheques/${c.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                      {c.number}
                    </Link>
                    <p className="text-xs text-slate-500">
                      #{c.chequeNumber} · {c.bankName}
                    </p>
                  </Td>
                  <Td>
                    <p className="text-slate-900">{c.partyName}</p>
                    <ChequeDirectionBadge direction={c.direction} />
                  </Td>
                  <Td className="text-slate-600">
                    <p>{formatDate(c.chequeDate)}</p>
                    <ChequeDateHint days={c.daysToChequeDate} status={c.status} />
                  </Td>
                  <Td>
                    <ChequeStatusBadge status={c.status} />
                    {c.bounceCount > 0 && c.status !== "Bounced" && (
                      <p className="mt-1 text-xs text-red-600">Bounced {c.bounceCount}×</p>
                    )}
                  </Td>
                  <Td align="right" className="font-medium">
                    {formatMoney(c.amount)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(n) => hrefWith("/cheques", sp, { page: String(n) })} />
      </Card>
    </div>
  );
}
