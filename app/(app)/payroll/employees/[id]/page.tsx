import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createLoan, deleteEmployee } from "@/app/actions/payroll";
import { LoanStatusBadge, PayRunStatusBadge } from "@/components/erp/finance-badges";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { LoanFields } from "@/components/erp/payroll/loan-fields";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Badge, Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { formatDate, formatMoney } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import type { Employee, EmployeeLoan, PagedResult, Payslip } from "@/lib/types";

export const metadata: Metadata = { title: "Employee" };

export default function EmployeePage({ params }: PageProps<"/payroll/employees/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/payroll/employees/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Payroll")) return <PlanUpgrade module="Payroll" />;
  if (!can(user, P.PayrollView)) return <NoAccess what="payroll" />;

  const e = await erpGetOr404<Employee>(`/api/payroll/employees/${encodeURIComponent(id)}`);
  const [loans, payslips] = await Promise.all([
    erpFetch<PagedResult<EmployeeLoan>>(`/api/payroll/loans?employeeId=${e.id}&pageSize=50`),
    erpFetch<PagedResult<Payslip>>(`/api/payroll/payslips?employeeId=${e.id}&pageSize=24`),
  ]);
  const write = writeAccess(user, P.PayrollManage);
  const guard = { disabled: !write.allowed, disabledReason: write.reason };
  const hasHistory = loans.totalCount > 0 || payslips.totalCount > 0;
  const per = e.payFrequency === "Monthly" ? "month" : "week";

  return (
    <>
      <PageHeader
        back={{ href: "/payroll/employees", label: "Employees" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {e.name}
            {!e.isActive && <Badge>Left {formatDate(e.leftOn)}</Badge>}
          </span>
        }
        description={
          <>
            <span className="font-mono">{e.code}</span>
            {e.designation && ` · ${e.designation}`}
            {e.department && ` · ${e.department}`}
          </>
        }
        actions={
          <>
            <ConfirmAction
              action={deleteEmployee}
              fields={{ id: e.id }}
              label="Delete"
              confirmText={`Delete ${e.name}? This can't be undone.`}
              disabled={!write.allowed || hasHistory}
              disabledReason={hasHistory ? "Has payslips or loans. Set a leaving date instead." : write.reason}
            />
            {write.allowed ? (
              <Link href={`/payroll/employees/${e.id}/edit`} className={buttonClass("secondary")}>
                Edit
              </Link>
            ) : (
              <span className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`} title={write.reason}>
                Edit
              </span>
            )}
            {e.isActive && (
              <FormDialog
                trigger="Give advance / loan"
                title={`Advance or loan for ${e.name}`}
                description="Recovered from upcoming payslips. You can change each deduction in the pay run."
                action={createLoan}
                submitLabel="Save"
                {...guard}
              >
                <LoanFields employeeId={e.id} today={todayIso()} />
              </FormDialog>
            )}
          </>
        }
      />

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: `Salary per ${per}`, value: formatMoney(e.salary), hint: `Paid ${e.payFrequency.toLowerCase()}` },
          { label: "Overtime rate", value: formatMoney(e.overtimeRatePerHour), hint: "per hour" },
          { label: "Loan balance", value: formatMoney(e.loanBalance), tone: e.loanBalance > 0 ? "text-amber-700" : undefined, hint: "still to recover" },
          { label: "Joined", value: formatDate(e.joinDate), hint: e.leftOn ? `Left ${formatDate(e.leftOn)}` : undefined },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className={`mt-1.5 text-lg font-semibold ${x.tone ?? ""}`}>{x.value}</dd>
            {x.hint && <dd className="text-xs text-slate-400">{x.hint}</dd>}
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Details">
          <dl className="space-y-3 text-sm">
            {[
              ["CNIC", e.nationalId],
              ["Phone", e.phone],
              ["Address", e.address],
              ["Bank account", e.bankAccount],
              ["Notes", e.notes],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="shrink-0 text-slate-500">{k}</dt>
                <dd className="text-right font-medium whitespace-pre-line text-slate-800">{v || "—"}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="Loans & advances" className="lg:col-span-2" bodyClassName="">
          {loans.items.length === 0 ? (
            <EmptyState title="No loans or advances" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Number</Th>
                  <Th>Date</Th>
                  <Th>Status</Th>
                  <Th align="right">Amount</Th>
                  <Th align="right">Outstanding</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loans.items.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60">
                    <Td>
                      <Link href={`/payroll/loans/${l.id}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                        {l.number}
                      </Link>
                      <p className="text-xs text-slate-500">{l.type === "Advance" ? "Salary advance" : "Loan"}</p>
                    </Td>
                    <Td className="text-slate-600">{formatDate(l.loanDate)}</Td>
                    <Td>
                      <LoanStatusBadge status={l.status} />
                    </Td>
                    <Td align="right">{formatMoney(l.amount)}</Td>
                    <Td align="right" className={l.outstanding > 0 ? "font-medium text-amber-700" : "text-slate-400"}>
                      {formatMoney(l.outstanding)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      <Card title="Salary history" description={payslips.totalCount > payslips.items.length ? `Latest ${payslips.items.length} of ${payslips.totalCount}` : undefined} bodyClassName="">
        {payslips.items.length === 0 ? (
          <EmptyState title="No payslips yet" description="They appear here once the employee is in a pay run." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Period</Th>
                <Th>Pay run</Th>
                <Th align="right">Gross</Th>
                <Th align="right">Deductions</Th>
                <Th align="right">Net pay</Th>
                <Th>Paid</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payslips.items.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <Td className="text-slate-700">
                    {formatDate(p.periodStart)} – {formatDate(p.periodEnd)}
                  </Td>
                  <Td>
                    <Link href={`/payroll/runs/${p.payRunId}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                      {p.payRunNumber}
                    </Link>
                    <p className="mt-0.5">
                      <PayRunStatusBadge status={p.runStatus} />
                    </p>
                  </Td>
                  <Td align="right">{formatMoney(p.grossPay)}</Td>
                  <Td align="right" className="text-slate-600">
                    {formatMoney(p.loanRecovery + p.otherDeductions)}
                  </Td>
                  <Td align="right" className="font-semibold">
                    {formatMoney(p.netPay)}
                  </Td>
                  <Td>{p.isPaid ? <Badge tone="green">Paid {formatDate(p.paidOn)}</Badge> : <Badge>Unpaid</Badge>}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
