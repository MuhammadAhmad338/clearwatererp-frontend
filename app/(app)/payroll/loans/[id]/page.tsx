import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cancelLoan, updateLoanInstalment } from "@/app/actions/payroll";
import { LoanStatusBadge, PayRunStatusBadge } from "@/components/erp/finance-badges";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { FormDialog } from "@/components/ui/action-form";
import { Field } from "@/components/ui/form";
import { Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, humanize } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import type { EmployeeLoan } from "@/lib/types";

export const metadata: Metadata = { title: "Loan" };

export default function LoanPage({ params }: PageProps<"/payroll/loans/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/payroll/loans/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Payroll")) return <PlanUpgrade module="Payroll" />;
  if (!can(user, P.PayrollView)) return <NoAccess what="payroll" />;

  const l = await erpGetOr404<EmployeeLoan>(`/api/payroll/loans/${encodeURIComponent(id)}`);
  const write = writeAccess(user, P.PayrollManage);
  const guard = { disabled: !write.allowed, disabledReason: write.reason };
  const active = l.status === "Active";
  const cancelBlock =
    l.recovered > 0 ? "Already partly recovered." : l.pendingRecovery > 0 ? "A draft pay run recovers it. Remove it from that payslip first." : null;
  const instalments = l.instalmentAmount > 0 ? Math.ceil(l.outstanding / l.instalmentAmount) : 0;

  return (
    <>
      <PageHeader
        back={{ href: "/payroll/loans", label: "Loans & advances" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{l.number}</span>
            <LoanStatusBadge status={l.status} />
          </span>
        }
        description={
          <>
            {l.type === "Advance" ? "Salary advance" : "Loan"} to{" "}
            <Link href={`/payroll/employees/${l.employeeId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {l.employeeName}
            </Link>{" "}
            on {formatDate(l.loanDate)}
          </>
        }
        actions={
          active && (
            <>
              <FormDialog
                trigger="Cancel"
                variant="danger"
                title={`Cancel ${l.number}`}
                description="Only for a loan entered by mistake, before anything was recovered."
                action={cancelLoan}
                submitLabel="Cancel loan"
                disabled={guard.disabled || !!cancelBlock}
                disabledReason={cancelBlock ?? guard.disabledReason}
              >
                <input type="hidden" name="id" value={l.id} />
                <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Entered twice" required autoFocus />
              </FormDialog>
              <FormDialog
                trigger="Change instalment"
                variant="secondary"
                title="Deduction per pay run"
                description="Used for pay runs created from now on. Existing drafts keep their figure; edit the payslip to change it."
                action={updateLoanInstalment}
                submitLabel="Save"
                {...guard}
              >
                <input type="hidden" name="id" value={l.id} />
                <Field
                  label="Instalment"
                  name="instalmentAmount"
                  type="number"
                  min="0.01"
                  max={l.amount}
                  step="0.01"
                  inputMode="decimal"
                  defaultValue={l.instalmentAmount}
                  hint={`${formatMoney(l.outstanding)} still to recover.`}
                  required
                  autoFocus
                />
              </FormDialog>
            </>
          )
        }
      />

      {l.status === "Cancelled" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
          Cancelled on {formatDate(l.cancelledOn)}: {l.cancelReason}
        </div>
      )}

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Amount given", value: formatMoney(l.amount), hint: `${humanize(l.method)}${l.reference ? ` · ${l.reference}` : ""}` },
          { label: "Recovered", value: formatMoney(l.recovered), hint: "from finalised pay runs" },
          {
            label: "Outstanding",
            value: formatMoney(l.outstanding),
            tone: active && l.outstanding > 0 ? "text-amber-700" : undefined,
            hint: l.pendingRecovery > 0 ? `${formatMoney(l.pendingRecovery)} planned in a draft run` : undefined,
          },
          {
            label: "Per pay run",
            value: formatMoney(l.instalmentAmount),
            hint: active && instalments > 0 ? `About ${instalments} more pay run${instalments === 1 ? "" : "s"}` : undefined,
          },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className={`mt-1.5 text-lg font-semibold ${x.tone ?? ""}`}>{x.value}</dd>
            {x.hint && <dd className="text-xs text-slate-400">{x.hint}</dd>}
          </div>
        ))}
      </dl>

      <Card title="Recoveries" bodyClassName="">
        {l.recoveries.length === 0 ? (
          <EmptyState title="Nothing recovered yet" description={active ? "The next pay run deducts the instalment automatically." : undefined} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Pay run</Th>
                <Th>Period</Th>
                <Th>Status</Th>
                <Th align="right">Recovered</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {l.recoveries.map((r) => (
                <tr key={r.payRunId} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/payroll/runs/${r.payRunId}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                      {r.payRunNumber}
                    </Link>
                  </Td>
                  <Td className="text-slate-600">
                    {formatDate(r.periodStart)} – {formatDate(r.periodEnd)}
                  </Td>
                  <Td>
                    <PayRunStatusBadge status={r.runStatus} />
                  </Td>
                  <Td align="right" className="font-medium">
                    {formatMoney(r.amount)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Created {formatDateTime(l.createdAt)}
          {l.createdBy && ` by ${l.createdBy}`}
          {l.note && ` · ${l.note}`}
        </p>
      </Card>
    </>
  );
}
