import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createPayRun } from "@/app/actions/payroll";
import { PayRunStatusBadge } from "@/components/erp/finance-badges";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { PayRunPeriodFields } from "@/components/erp/payroll/pay-run-period-fields";
import { PlusIcon } from "@/components/icons";
import { FormDialog } from "@/components/ui/action-form";
import {
  Card,
  EmptyState,
  FilterBar,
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
import { todayIso } from "@/lib/dates";
import { erpFetch, qs } from "@/lib/erp";
import { formatDate, formatMoney } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { PAY_FREQUENCIES, PAY_RUN_STATUSES, type PagedResult, type PayRunSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Pay runs" };

export default function PayRunsPage({ searchParams }: PageProps<"/payroll/runs">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Runs searchParams={searchParams} />
    </Suspense>
  );
}

/** "November 2026" for monthly runs, "2 – 8 Nov 2026" for weekly ones. */
function periodLabel(r: PayRunSummary) {
  if (r.frequency === "Monthly") {
    const [y, m] = r.periodStart.split("-").map(Number);
    return new Date(Date.UTC(y!, m! - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  return `${formatDate(r.periodStart)} – ${formatDate(r.periodEnd)}`;
}

async function Runs({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Payroll")) return <PlanUpgrade module="Payroll" />;
  if (!can(user, P.PayrollView)) return <NoAccess what="payroll" />;

  const frequency = oneOf(sp, "frequency", PAY_FREQUENCIES);
  const status = oneOf(sp, "status", PAY_RUN_STATUSES);
  const yearRaw = Number(param(sp, "year"));
  const year = Number.isInteger(yearRaw) && yearRaw >= 2000 && yearRaw <= 2100 ? yearRaw : undefined;
  const page = pageParam(sp);
  const data = await erpFetch<PagedResult<PayRunSummary>>(`/api/payroll/runs${qs({ frequency, status, year, page, pageSize: 25 })}`);
  const write = writeAccess(user, P.PayrollManage);
  const filtered = !!(frequency || status || year);
  const today = todayIso();
  const thisYear = Number(today.slice(0, 4));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pay runs"
        description="Salary sheets: create one per month or week, adjust absences and overtime, finalise, then mark salaries paid."
        actions={
          <FormDialog
            trigger={
              <>
                <PlusIcon className="size-4" /> New pay run
              </>
            }
            title="New pay run"
            action={createPayRun}
            submitLabel="Create"
            disabled={!write.allowed}
            disabledReason={write.reason}
          >
            <PayRunPeriodFields thisMonth={today.slice(0, 7)} today={today} />
          </FormDialog>
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/payroll/runs">
          <FilterSelect
            name="frequency"
            label="Staff paid"
            defaultValue={frequency}
            options={[{ value: "", label: "Monthly & weekly" }, ...PAY_FREQUENCIES.map((f) => ({ value: f, label: f }))]}
          />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...PAY_RUN_STATUSES.map((s) => ({ value: s, label: s }))]}
          />
          <FilterSelect
            name="year"
            label="Year"
            defaultValue={year ? String(year) : ""}
            options={[{ value: "", label: "All years" }, ...[0, 1, 2, 3].map((d) => ({ value: String(thisYear - d), label: String(thisYear - d) }))]}
          />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No pay runs match" : "No pay runs yet"}
            description={filtered ? "Try other filters." : "Create the first salary sheet once your employees are added."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Pay run</Th>
                <Th>Period</Th>
                <Th>Status</Th>
                <Th align="right">Employees</Th>
                <Th align="right">Gross</Th>
                <Th align="right">Net pay</Th>
                <Th align="right">Paid</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((r) => {
                const allPaid = r.employeeCount > 0 && r.paidCount === r.employeeCount;
                return (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <Td>
                      <Link href={`/payroll/runs/${r.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                        {r.number}
                      </Link>
                      <p className="text-xs text-slate-500">{r.frequency}</p>
                    </Td>
                    <Td className="text-slate-700">{periodLabel(r)}</Td>
                    <Td>
                      <PayRunStatusBadge status={r.status} />
                    </Td>
                    <Td align="right">{r.employeeCount}</Td>
                    <Td align="right">{formatMoney(r.totalGross)}</Td>
                    <Td align="right" className="font-semibold">
                      {formatMoney(r.totalNet)}
                    </Td>
                    <Td align="right" className={allPaid ? "text-emerald-700" : r.status === "Finalised" ? "text-amber-700" : "text-slate-400"}>
                      {r.paidCount} / {r.employeeCount}
                      <span className="block text-xs">{formatMoney(r.paidAmount)}</span>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(n) => hrefWith("/payroll/runs", sp, { page: String(n) })} />
      </Card>
    </div>
  );
}
