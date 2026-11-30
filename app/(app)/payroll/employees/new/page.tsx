import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { EmployeeForm } from "@/components/erp/payroll/employee-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";

export const metadata: Metadata = { title: "Add employee" };

export default function NewEmployeePage() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Add employee" back={{ href: "/payroll/employees", label: "Employees" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const user = await getAppUser();
  if (!hasFeature(user, "Payroll")) return <PlanUpgrade module="Payroll" />;
  if (!can(user, P.PayrollView)) return <NoAccess what="payroll" />;
  const write = writeAccess(user, P.PayrollManage);
  return (
    <Card>
      {!write.allowed && <p className="mb-5 text-sm text-slate-500">{write.reason}</p>}
      <EmployeeForm today={todayIso()} disabled={!write.allowed} />
    </Card>
  );
}
