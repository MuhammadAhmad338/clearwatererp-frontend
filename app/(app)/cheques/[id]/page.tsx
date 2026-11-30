import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { bounceCheque, cancelCheque, clearCheque, depositCheque, updateCheque } from "@/app/actions/cheques";
import { ChequeFields } from "@/components/erp/cheques/cheque-fields";
import { ChequeDateHint, ChequeDirectionBadge, ChequeStatusBadge } from "@/components/erp/finance-badges";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { FormDialog } from "@/components/ui/action-form";
import { Field } from "@/components/ui/form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { getPartyOptions } from "@/lib/payroll";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import type { Cheque, ChequeStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Cheque" };

export default function ChequePage({ params }: PageProps<"/cheques/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

const dot: Record<ChequeStatus, string> = {
  Pending: "bg-amber-400",
  Deposited: "bg-brand-500",
  Cleared: "bg-emerald-500",
  Bounced: "bg-red-500",
  Cancelled: "bg-slate-400",
};

async function Content({ params }: { params: PageProps<"/cheques/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Cheques")) return <PlanUpgrade module="Cheques" />;
  if (!can(user, P.ChequesView)) return <NoAccess what="cheques" />;

  const c = await erpGetOr404<Cheque>(`/api/cheques/${encodeURIComponent(id)}`);
  const write = writeAccess(user, P.ChequesManage);
  const guard = { disabled: !write.allowed, disabledReason: write.reason };
  const today = todayIso();
  const received = c.direction === "Received";
  const s = c.status;
  const postDated = c.chequeDate > today;
  const notYet = { disabled: true, disabledReason: `Dated ${formatDate(c.chequeDate)}; it can't be banked before then.` };
  const dateGuard = postDated ? notYet : guard;

  const canDeposit = received && (s === "Pending" || s === "Bounced");
  const canClear = received ? s === "Pending" || s === "Deposited" : s === "Pending";
  const canBounce = received ? s === "Deposited" || s === "Cleared" : s === "Pending" || s === "Cleared";
  const canCancel = s === "Pending" || s === "Bounced";
  const canEdit = s === "Pending";

  const party = received ? "customers" : "suppliers";
  const partyOptions = canEdit && write.allowed ? await getPartyOptions(party) : null;
  const dateField = (label: string, min?: string | null) => (
    <Field label={label} name="date" type="date" min={min ?? c.chequeDate} max={today} defaultValue={today} required />
  );

  return (
    <>
      <PageHeader
        back={{ href: "/cheques", label: "Cheques" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{c.number}</span>
            <ChequeStatusBadge status={s} />
          </span>
        }
        description={
          <>
            {received ? "From " : "To "}
            <Link href={`/${party}/${c.partyId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {c.partyName}
            </Link>{" "}
            · Cheque #{c.chequeNumber}, {c.bankName}
            {c.branchName && ` (${c.branchName})`}
          </>
        }
        actions={
          <>
            {canEdit && (
              <FormDialog trigger="Edit" variant="secondary" title={`Edit ${c.number}`} action={updateCheque} submitLabel="Save" wide {...guard}>
                <input type="hidden" name="id" value={c.id} />
                <ChequeFields
                  customers={received ? partyOptions : []}
                  suppliers={received ? [] : partyOptions}
                  initial={c}
                  directionLocked
                  today={today}
                />
              </FormDialog>
            )}
            {canCancel && (
              <FormDialog
                trigger="Cancel cheque"
                variant="danger"
                title={`Cancel ${c.number}`}
                description="Returned to the party, torn up or stopped. This is final."
                action={cancelCheque}
                submitLabel="Cancel cheque"
                {...guard}
              >
                <input type="hidden" name="id" value={c.id} />
                <Field label="Date" name="date" type="date" min={c.bouncedOn ?? c.issueDate} max={today} defaultValue={today} />
                <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Returned to customer" required autoFocus />
              </FormDialog>
            )}
            {canBounce && (
              <FormDialog
                trigger="Mark bounced"
                variant="danger"
                title={`${c.number} bounced`}
                description={
                  s === "Cleared"
                    ? `The payment ${c.paymentNumber ?? ""} is voided and ${c.partyName}'s balance goes back up.`
                    : received
                      ? "The bank returned it unpaid. You can deposit it again later or cancel it."
                      : "Your bank refused to pay it. Settle with the supplier another way, then cancel it."
                }
                action={bounceCheque}
                submitLabel="Mark bounced"
                {...dateGuard}
              >
                <input type="hidden" name="id" value={c.id} />
                {dateField("Bounced on", s === "Cleared" ? c.clearedOn : c.depositedOn)}
                <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Insufficient funds" required autoFocus />
              </FormDialog>
            )}
            {canDeposit && (
              <FormDialog
                trigger={s === "Bounced" ? "Deposit again" : "Deposit"}
                variant={canClear ? "secondary" : "primary"}
                title={`Deposit ${c.number}`}
                description="Hand it to your bank. Mark it cleared once the money arrives."
                action={depositCheque}
                submitLabel="Deposit"
                {...dateGuard}
              >
                <input type="hidden" name="id" value={c.id} />
                {dateField("Deposited on", c.bouncedOn)}
                <Field label="Deposited to" name="depositAccount" maxLength={150} defaultValue={c.depositAccount ?? ""} placeholder="e.g. Meezan current a/c" />
                <Field label="Note" name="note" maxLength={500} placeholder="Optional" />
              </FormDialog>
            )}
            {canClear && (
              <FormDialog
                trigger="Mark cleared"
                title={`${c.number} cleared`}
                description={`Records a ${formatMoney(c.amount)} ${received ? "receipt from" : "payment to"} ${c.partyName}, dated the clearing date.`}
                action={clearCheque}
                submitLabel="Mark cleared"
                {...dateGuard}
              >
                <input type="hidden" name="id" value={c.id} />
                {dateField("Cleared on", s === "Deposited" ? c.depositedOn : null)}
                <Field label="Note" name="note" maxLength={500} placeholder="Optional" />
              </FormDialog>
            )}
          </>
        }
      />

      {s === "Pending" && postDated && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
          Post-dated. It can be {received ? "deposited" : "presented"} from {formatDate(c.chequeDate)} ({c.daysToChequeDate} day
          {c.daysToChequeDate === 1 ? "" : "s"} to go).
        </div>
      )}
      {s === "Pending" && c.daysToChequeDate < 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
          The cheque date passed {-c.daysToChequeDate} day{c.daysToChequeDate === -1 ? "" : "s"} ago.{" "}
          {received ? "Deposit it soon; cheques go stale after about six months." : "Check whether the supplier has presented it."}
        </div>
      )}
      {s === "Bounced" && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          Bounced on {formatDate(c.bouncedOn)}: {c.bounceReason}.{" "}
          {received ? "Deposit it again, or cancel it and collect another way." : "Pay the supplier another way, then cancel it."}
        </div>
      )}

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Amount", value: formatMoney(c.amount) },
          { label: "Cheque date", value: formatDate(c.chequeDate), extra: <ChequeDateHint days={c.daysToChequeDate} status={s} /> },
          { label: received ? "Received on" : "Issued on", value: formatDate(c.issueDate) },
          {
            label: "Payment",
            value: c.paymentId ? (
              <Link href={`/${party}/${c.partyId}`} className="font-mono text-brand-600 hover:text-brand-700">
                {c.paymentNumber}
              </Link>
            ) : (
              <span className="text-slate-400">Not yet</span>
            ),
            extra: c.clearedOn ? <span className="text-xs text-slate-500">Cleared {formatDate(c.clearedOn)}</span> : null,
          },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className="mt-1.5 text-lg font-semibold">{x.value}</dd>
            {x.extra && <dd>{x.extra}</dd>}
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Details" className="lg:col-span-1">
          <dl className="space-y-3 text-sm">
            {[
              ["Type", <ChequeDirectionBadge key="d" direction={c.direction} />],
              [received ? "Customer" : "Supplier", `${c.partyCode} · ${c.partyName}`],
              ["Bank", c.branchName ? `${c.bankName}, ${c.branchName}` : c.bankName],
              ["Deposited to", c.depositAccount ?? "—"],
              ["Times bounced", c.bounceCount],
              ["Note", c.note ?? "—"],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between gap-4">
                <dt className="text-slate-500">{k}</dt>
                <dd className="text-right font-medium text-slate-800">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="History" className="lg:col-span-2">
          <ol className="relative space-y-5 border-l border-slate-200 pl-6">
            {c.events.map((e, i) => (
              <li key={i} className="relative">
                <span className={`absolute top-1.5 -left-[1.95rem] size-3 rounded-full ring-4 ring-white ${dot[e.status]}`} aria-hidden />
                <p className="text-sm">
                  <span className="font-medium text-slate-900">{formatDate(e.eventDate)}</span>
                  {e.note && <span className="text-slate-700"> · {e.note}</span>}
                </p>
                <p className="text-xs text-slate-400">
                  {formatDateTime(e.createdAt)}
                  {e.createdBy && ` · ${e.createdBy}`}
                </p>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
