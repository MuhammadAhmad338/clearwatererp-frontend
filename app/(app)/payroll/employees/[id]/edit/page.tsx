import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { EmployeeForm } from "@/components/erp/payroll/employee-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { erpGetOr404 } from "@/lib/erp";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import type { Employee } from "@/lib/types";

export const metadata: Metadata = { title: "Edit employee" };

export default function EditEmployeePage({ params }: PageProps<"/payroll/employees/[id]/edit">) {
  return (
    <div className="max-w-3xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/payroll/employees/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Payroll")) return <PlanUpgrade module="Payroll" />;
  if (!can(user, P.PayrollView)) return <NoAccess what="payroll" />;
  const employee = await erpGetOr404<Employee>(`/api/payroll/employees/${encodeURIComponent(id)}`);
  const write = writeAccess(user, P.PayrollManage);
  return (
    <>
      <PageHeader title={`Edit ${employee.name}`} back={{ href: `/payroll/employees/${employee.id}`, label: employee.name }} />
      <Card>
        {!write.allowed && <p className="mb-5 text-sm text-slate-500">{write.reason}</p>}
        <EmployeeForm employee={employee} today={todayIso()} disabled={!write.allowed} />
      </Card>
    </>
  );
}
