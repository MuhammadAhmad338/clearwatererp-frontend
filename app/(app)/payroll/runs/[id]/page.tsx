import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  deletePayRun,
  finalisePayRun,
  payAllPayslips,
  payPayslip,
  refreshPayRun,
  reopenPayRun,
  unpayPayslip,
  updatePayslip,
} from "@/app/actions/payroll";
import { PayRunStatusBadge } from "@/components/erp/finance-badges";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { Field, SelectField } from "@/components/ui/form";
import { Badge, Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty, humanize } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { PAYMENT_METHODS, type PayRun, type Payslip } from "@/lib/types";

export const metadata: Metadata = { title: "Pay run" };

export default function PayRunPage({ params }: PageProps<"/payroll/runs/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

/** Paid on / method / reference, for paying one payslip or the whole run. */
function PaidFields({ today, min }: { today: string; min: string }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Paid on" name="paidOn" type="date" min={min} max={today} defaultValue={today} />
        <SelectField label="Method" name="method" defaultValue="Cash" options={PAYMENT_METHODS} />
      </div>
      <Field label="Reference" name="reference" maxLength={100} placeholder="Optional, e.g. bank transfer no." />
    </>
  );
}

function PayslipEditFields({ p }: { p: Payslip }) {
  return (
    <>
      <input type="hidden" name="runId" value={p.payRunId} />
      <input type="hidden" name="id" value={p.id} />
      <p className="text-sm text-slate-600">
        Salary {formatMoney(p.salary)} for {p.daysInPeriod} days
        {p.overtimeRatePerHour > 0 && ` · overtime ${formatMoney(p.overtimeRatePerHour)}/hour`}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Absent days"
          name="absentDays"
          type="number"
          min="0"
          max={p.daysInPeriod}
          step="0.5"
          inputMode="decimal"
          defaultValue={p.absentDays}
          hint="Deducted pro rata. Half days are fine."
        />
        <Field
          label="Overtime hours"
          name="overtimeHours"
          type="number"
          min="0"
          max="1000"
          step="0.25"
          inputMode="decimal"
          defaultValue={p.overtimeHours}
          disabled={p.overtimeRatePerHour === 0 && p.overtimeHours === 0}
          hint={p.overtimeRatePerHour === 0 ? "Set an overtime rate on the employee first." : undefined}
        />
        <Field label="Bonus" name="bonus" type="number" min="0" step="0.01" inputMode="decimal" defaultValue={p.bonus} />
        <Field
          label="Other deductions"
          name="otherDeductions"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          defaultValue={p.otherDeductions}
          hint="Fines, breakages, etc."
        />
      </div>
      {p.recoveries.length > 0 && (
        <fieldset className="space-y-3 rounded-lg border border-slate-200 p-4">
          <legend className="px-1 text-sm font-medium text-slate-700">Loan recovery</legend>
          <input type="hidden" name="hasRecoveries" value="1" />
          {p.recoveries.map((r) => (
            <Field
              key={r.loanId}
              label={`${r.loanNumber} (${r.loanType === "Advance" ? "advance" : "loan"})`}
              name={`rec_${r.loanId}`}
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              defaultValue={r.amount}
            />
          ))}
          <p className="text-xs text-slate-500">Set 0 to skip this month; the balance carries over.</p>
        </fieldset>
      )}
      <Field label="Note" name="note" maxLength={500} defaultValue={p.note ?? ""} placeholder="Optional, shown on the payslip" />
    </>
  );
}

async function Content({ params }: { params: PageProps<"/payroll/runs/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Payroll")) return <PlanUpgrade module="Payroll" />;
  if (!can(user, P.PayrollView)) return <NoAccess what="payroll" />;

  const run = await erpGetOr404<PayRun>(`/api/payroll/runs/${encodeURIComponent(id)}`);
  const s = run.summary;
  const write = writeAccess(user, P.PayrollManage);
  const guard = { disabled: !write.allowed, disabledReason: write.reason };
  const draft = s.status === "Draft";
  const today = todayIso();
  const unpaid = s.employeeCount - s.paidCount;
  const unpaidAmount = s.totalNet - s.paidAmount;
  const totalAbsent = run.payslips.reduce((sum, p) => sum + p.absentDeduction, 0);
  const totalOvertime = run.payslips.reduce((sum, p) => sum + p.overtimeAmount, 0);
  const totalBonus = run.payslips.reduce((sum, p) => sum + p.bonus, 0);
  const period =
    s.frequency === "Monthly"
      ? new Date(`${s.periodStart}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
      : `Week of ${formatDate(s.periodStart)}`;

  return (
    <>
      <PageHeader
        back={{ href: "/payroll/runs", label: "Pay runs" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{s.number}</span>
            <PayRunStatusBadge status={s.status} />
          </span>
        }
        description={`${period} · ${s.frequency} staff · ${formatDate(s.periodStart)} – ${formatDate(s.periodEnd)}`}
        actions={
          draft ? (
            <>
              <ConfirmAction
                action={deletePayRun}
                fields={{ id: s.id }}
                label="Delete"
                confirmText={`Delete draft ${s.number}? Loan instalments it planned to recover are released.`}
                {...guard}
              />
              <ConfirmAction
                action={refreshPayRun}
                fields={{ id: s.id }}
                label="Refresh employees"
                variant="secondary"
                pendingLabel="Refreshing…"
                confirmText="Add employees who joined, drop those no longer eligible and re-copy current salaries? Absences, overtime, bonuses and deductions you entered are kept."
                {...guard}
              />
              <ConfirmAction
                action={finalisePayRun}
                fields={{ id: s.id }}
                label="Finalise"
                variant="primary"
                pendingLabel="Finalising…"
                confirmText={`Finalise ${s.number}? Payslips are locked and loan recoveries (${formatMoney(s.totalLoanRecovery)}) are counted. You can reopen it while nothing is paid.`}
                disabled={guard.disabled || s.employeeCount === 0}
                disabledReason={s.employeeCount === 0 ? "No payslips." : guard.disabledReason}
              />
            </>
          ) : (
            <>
              <ConfirmAction
                action={reopenPayRun}
                fields={{ id: s.id }}
                label="Reopen"
                variant="secondary"
                confirmText={`Reopen ${s.number} as a draft? Loan recoveries are taken back until you finalise again.`}
                disabled={guard.disabled || s.paidCount > 0}
                disabledReason={s.paidCount > 0 ? "Some salaries are marked paid. Mark them unpaid first." : guard.disabledReason}
              />
              {unpaid > 0 && (
                <FormDialog
                  trigger={`Pay all (${unpaid})`}
                  title={`Pay ${unpaid} unpaid salar${unpaid === 1 ? "y" : "ies"}`}
                  description={`Marks every unpaid payslip as paid: ${formatMoney(unpaidAmount)} in total.`}
                  action={payAllPayslips}
                  submitLabel="Mark all paid"
                  {...guard}
                >
                  <input type="hidden" name="id" value={s.id} />
                  <PaidFields today={today} min={s.periodStart} />
                </FormDialog>
              )}
            </>
          )
        }
      />

      {draft ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
          Draft. Enter absences, overtime, bonuses and deductions on each payslip, then finalise to lock it.
        </div>
      ) : unpaid === 0 && s.employeeCount > 0 ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">Every salary in this run is paid.</div>
      ) : null}

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Employees", value: String(s.employeeCount) },
          { label: "Gross pay", value: formatMoney(s.totalGross), hint: `Overtime ${formatMoney(totalOvertime)} · Bonus ${formatMoney(totalBonus)}` },
          {
            label: "Deductions",
            value: formatMoney(s.totalLoanRecovery + s.totalOtherDeductions),
            hint: `Loans ${formatMoney(s.totalLoanRecovery)} · Other ${formatMoney(s.totalOtherDeductions)}`,
          },
          {
            label: "Net pay",
            value: formatMoney(s.totalNet),
            hint: draft ? undefined : `Paid ${formatMoney(s.paidAmount)} (${s.paidCount}/${s.employeeCount})`,
          },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className="mt-1.5 text-lg font-semibold tabular-nums">{x.value}</dd>
            {x.hint && <dd className="text-xs text-slate-400">{x.hint}</dd>}
          </div>
        ))}
      </dl>

      <Card title="Salary sheet" bodyClassName="">
        {run.payslips.length === 0 ? (
          <EmptyState title="No payslips" description={draft ? "Refresh employees to add everyone eligible for this period." : undefined} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Employee</Th>
                <Th align="right">Salary</Th>
                <Th align="right">Absent</Th>
                <Th align="right">Overtime</Th>
                <Th align="right">Bonus</Th>
                <Th align="right">Gross</Th>
                <Th align="right">Deductions</Th>
                <Th align="right">Net pay</Th>
                <Th align="right">{draft ? "" : "Paid"}</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {run.payslips.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/payroll/employees/${p.employeeId}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {p.employeeName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{p.employeeCode}</span>
                      {p.designation && ` · ${p.designation}`}
                    </p>
                    {p.note && <p className="mt-0.5 text-xs italic text-slate-500">{p.note}</p>}
                  </Td>
                  <Td align="right">{formatMoney(p.salary)}</Td>
                  <Td align="right" className={p.absentDays > 0 ? "" : "text-slate-400"}>
                    {p.absentDays > 0 ? (
                      <>
                        −{formatMoney(p.absentDeduction)}
                        <span className="block text-xs text-slate-500">
                          {formatQty(p.absentDays)} day{p.absentDays === 1 ? "" : "s"}
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td align="right" className={p.overtimeHours > 0 ? "" : "text-slate-400"}>
                    {p.overtimeHours > 0 ? (
                      <>
                        {formatMoney(p.overtimeAmount)}
                        <span className="block text-xs text-slate-500">{formatQty(p.overtimeHours)} h</span>
                      </>
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td align="right" className={p.bonus > 0 ? "" : "text-slate-400"}>
                    {p.bonus > 0 ? formatMoney(p.bonus) : "—"}
                  </Td>
                  <Td align="right">{formatMoney(p.grossPay)}</Td>
                  <Td align="right" className={p.loanRecovery + p.otherDeductions > 0 ? "" : "text-slate-400"}>
                    {p.loanRecovery + p.otherDeductions > 0 ? (
                      <>
                        −{formatMoney(p.loanRecovery + p.otherDeductions)}
                        {p.loanRecovery > 0 && <span className="block text-xs text-slate-500">loan {formatMoney(p.loanRecovery)}</span>}
                      </>
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td align="right" className="font-semibold">
                    {formatMoney(p.netPay)}
                  </Td>
                  <Td align="right">
                    {draft ? (
                      <FormDialog
                        trigger="Edit"
                        variant="ghost"
                        size="sm"
                        title={`${p.employeeName}'s payslip`}
                        action={updatePayslip}
                        submitLabel="Save"
                        {...guard}
                      >
                        <PayslipEditFields p={p} />
                      </FormDialog>
                    ) : p.isPaid ? (
                      <div className="flex flex-col items-end gap-1">
                        <Badge tone="green">Paid {formatDate(p.paidOn)}</Badge>
                        {p.paidMethod && (
                          <span className="text-xs text-slate-500">
                            {humanize(p.paidMethod)}
                            {p.paidReference && ` · ${p.paidReference}`}
                          </span>
                        )}
                        <ConfirmAction
                          action={unpayPayslip}
                          fields={{ runId: s.id, id: p.id }}
                          label="Undo"
                          variant="ghost"
                          size="sm"
                          confirmText={`Mark ${p.employeeName}'s salary as unpaid?`}
                          {...guard}
                        />
                      </div>
                    ) : (
                      <FormDialog
                        trigger="Mark paid"
                        variant="secondary"
                        size="sm"
                        title={`Pay ${p.employeeName}`}
                        description={`Net pay ${formatMoney(p.netPay)}.`}
                        action={payPayslip}
                        submitLabel="Mark paid"
                        {...guard}
                      >
                        <input type="hidden" name="runId" value={s.id} />
                        <input type="hidden" name="id" value={p.id} />
                        <PaidFields today={today} min={s.periodStart} />
                      </FormDialog>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/60 font-semibold">
                <Td>Total</Td>
                <Td align="right">{formatMoney(run.payslips.reduce((sum, p) => sum + p.salary, 0))}</Td>
                <Td align="right">{totalAbsent > 0 ? `−${formatMoney(totalAbsent)}` : "—"}</Td>
                <Td align="right">{totalOvertime > 0 ? formatMoney(totalOvertime) : "—"}</Td>
                <Td align="right">{totalBonus > 0 ? formatMoney(totalBonus) : "—"}</Td>
                <Td align="right">{formatMoney(s.totalGross)}</Td>
                <Td align="right">−{formatMoney(s.totalLoanRecovery + s.totalOtherDeductions)}</Td>
                <Td align="right">{formatMoney(s.totalNet)}</Td>
                <Td>{null}</Td>
              </tr>
            </tfoot>
          </Table>
        )}
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Created {formatDateTime(s.createdAt)}
          {run.createdBy && ` by ${run.createdBy}`}
          {run.finalisedAt && ` · Finalised ${formatDateTime(run.finalisedAt)}${run.finalisedBy ? ` by ${run.finalisedBy}` : ""}`}
          {run.note && ` · ${run.note}`}
        </p>
      </Card>
    </>
  );
}
