import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";
import {
  Badge,
  Card,
  EmptyState,
  FilterBar,
  FilterCheckbox,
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
import { hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { PAY_FREQUENCIES, type Employee, type PagedResult } from "@/lib/types";

export const metadata: Metadata = { title: "Employees" };

export default function EmployeesPage({ searchParams }: PageProps<"/payroll/employees">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Employees searchParams={searchParams} />
    </Suspense>
  );
}

async function Employees({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Payroll")) return <PlanUpgrade module="Payroll" />;
  if (!can(user, P.PayrollView)) return <NoAccess what="payroll" />;

  const search = param(sp, "search");
  const payFrequency = oneOf(sp, "payFrequency", PAY_FREQUENCIES);
  const includeLeft = param(sp, "includeLeft") === "1";
  const page = pageParam(sp);
  const data = await erpFetch<PagedResult<Employee>>(
    `/api/payroll/employees${qs({ search, payFrequency, includeLeft, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, P.PayrollManage);
  const filtered = !!(search || payFrequency);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employees"
        description="Staff on the payroll, paid monthly or weekly."
        actions={
          write.allowed ? (
            <Link href="/payroll/employees/new" className={buttonClass()}>
              <PlusIcon className="size-4" /> Add employee
            </Link>
          ) : (
            <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
              <PlusIcon className="size-4" /> Add employee
            </span>
          )
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/payroll/employees">
          <FilterSearch defaultValue={search} placeholder="Name, code, phone or CNIC…" />
          <FilterSelect
            name="payFrequency"
            label="Paid"
            defaultValue={payFrequency}
            options={[{ value: "", label: "Monthly & weekly" }, ...PAY_FREQUENCIES.map((f) => ({ value: f, label: f }))]}
          />
          <FilterCheckbox name="includeLeft" label="Include those who left" defaultChecked={includeLeft} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No employees match" : "No employees yet"}
            description={filtered ? "Try other filters." : "Add your staff with their salary, then create a pay run each month or week."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Employee</Th>
                <Th>Department</Th>
                <Th>Joined</Th>
                <Th align="right">Salary</Th>
                <Th align="right">Loan balance</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/payroll/employees/${e.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {e.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{e.code}</span>
                      {e.designation && ` · ${e.designation}`}
                    </p>
                  </Td>
                  <Td className="text-slate-600">{e.department ?? "—"}</Td>
                  <Td className="text-slate-600">
                    <p>{formatDate(e.joinDate)}</p>
                    {!e.isActive && (
                      <p className="mt-0.5">
                        <Badge>Left {formatDate(e.leftOn)}</Badge>
                      </p>
                    )}
                  </Td>
                  <Td align="right">
                    <p className="font-medium">{formatMoney(e.salary)}</p>
                    <p className="text-xs text-slate-500">per {e.payFrequency === "Monthly" ? "month" : "week"}</p>
                  </Td>
                  <Td align="right" className={e.loanBalance > 0 ? "font-medium text-amber-700" : "text-slate-400"}>
                    {formatMoney(e.loanBalance)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          totalCount={data.totalCount}
          hrefFor={(n) => hrefWith("/payroll/employees", sp, { page: String(n) })}
        />
      </Card>
    </div>
  );
}
