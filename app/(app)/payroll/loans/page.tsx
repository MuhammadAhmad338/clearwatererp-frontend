import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createLoan } from "@/app/actions/payroll";
import { LoanStatusBadge } from "@/components/erp/finance-badges";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { LoanFields } from "@/components/erp/payroll/loan-fields";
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
import { getEmployeeOptions } from "@/lib/payroll";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { EMPLOYEE_LOAN_STATUSES, EMPLOYEE_LOAN_TYPES, type EmployeeLoan, type PagedResult } from "@/lib/types";

export const metadata: Metadata = { title: "Loans & advances" };

export default function LoansPage({ searchParams }: PageProps<"/payroll/loans">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Loans searchParams={searchParams} />
    </Suspense>
  );
}

async function Loans({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Payroll")) return <PlanUpgrade module="Payroll" />;
  if (!can(user, P.PayrollView)) return <NoAccess what="payroll" />;

  const employeeId = param(sp, "employeeId");
  const status = oneOf(sp, "status", EMPLOYEE_LOAN_STATUSES);
  const type = oneOf(sp, "type", EMPLOYEE_LOAN_TYPES);
  const page = pageParam(sp);
  const [data, employees] = await Promise.all([
    erpFetch<PagedResult<EmployeeLoan>>(`/api/payroll/loans${qs({ employeeId, status, type, page, pageSize: 25 })}`),
    getEmployeeOptions(),
  ]);
  const write = writeAccess(user, P.PayrollManage);
  const filtered = !!(employeeId || status || type);
  const outstanding = data.items.reduce((sum, l) => sum + (l.status === "Active" ? l.outstanding : 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Loans & advances"
        description="Money given to staff ahead of salary, recovered from their payslips."
        actions={
          <FormDialog
            trigger={
              <>
                <PlusIcon className="size-4" /> Advance / loan
              </>
            }
            title="New advance or loan"
            description="Recovered from upcoming payslips. You can change each deduction in the pay run."
            action={createLoan}
            submitLabel="Save"
            disabled={!write.allowed || employees.length === 0}
            disabledReason={employees.length === 0 ? "Add an employee first." : write.reason}
          >
            <LoanFields employees={employees} today={todayIso()} />
          </FormDialog>
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/payroll/loans">
          <FilterSelect
            name="employeeId"
            label="Employee"
            defaultValue={employeeId}
            options={[{ value: "", label: "All employees" }, ...employees.map((e) => ({ value: e.id, label: `${e.code} · ${e.name}` }))]}
          />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...EMPLOYEE_LOAN_STATUSES.map((s) => ({ value: s, label: s }))]}
          />
          <FilterSelect
            name="type"
            label="Type"
            defaultValue={type}
            options={[{ value: "", label: "Advances & loans" }, { value: "Advance", label: "Advances" }, { value: "Loan", label: "Loans" }]}
          />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "Nothing matches" : "No loans or advances yet"}
            description={filtered ? "Try other filters." : "Record an advance when someone takes part of their salary early."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Number</Th>
                <Th>Employee</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th align="right">Amount</Th>
                <Th align="right">Per pay run</Th>
                <Th align="right">Outstanding</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/payroll/loans/${l.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                      {l.number}
                    </Link>
                    <p className="text-xs text-slate-500">{l.type === "Advance" ? "Salary advance" : "Loan"}</p>
                  </Td>
                  <Td>
                    <Link href={`/payroll/employees/${l.employeeId}`} className="text-slate-900 hover:text-brand-700">
                      {l.employeeName}
                    </Link>
                    <p className="font-mono text-xs text-slate-500">{l.employeeCode}</p>
                  </Td>
                  <Td className="text-slate-600">{formatDate(l.loanDate)}</Td>
                  <Td>
                    <LoanStatusBadge status={l.status} />
                  </Td>
                  <Td align="right">{formatMoney(l.amount)}</Td>
                  <Td align="right" className="text-slate-600">
                    {formatMoney(l.instalmentAmount)}
                  </Td>
                  <Td align="right" className={l.outstanding > 0 && l.status === "Active" ? "font-medium text-amber-700" : "text-slate-400"}>
                    {formatMoney(l.outstanding)}
                    {l.pendingRecovery > 0 && <span className="block text-xs font-normal text-slate-500">{formatMoney(l.pendingRecovery)} in a draft run</span>}
                  </Td>
                </tr>
              ))}
            </tbody>
            {outstanding > 0 && (
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50/60">
                  <Td className="font-medium text-slate-600">Outstanding on this page</Td>
                  <Td>{null}</Td>
                  <Td>{null}</Td>
                  <Td>{null}</Td>
                  <Td>{null}</Td>
                  <Td>{null}</Td>
                  <Td align="right" className="font-semibold text-amber-700">
                    {formatMoney(outstanding)}
                  </Td>
                </tr>
              </tfoot>
            )}
          </Table>
        )}
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(n) => hrefWith("/payroll/loans", sp, { page: String(n) })} />
      </Card>
    </div>
  );
}
