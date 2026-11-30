import Link from "next/link";
import { adjustBalance, deleteParty, recordPayment, saveParty } from "@/app/actions/erp";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field, SelectField, TextareaField } from "@/components/ui/form";
import { Badge, Card, EmptyState, FilterBar, FilterDate, NoAccess, PageHeader, Pagination, Table, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { erpFetch, erpGetOr404, qs } from "@/lib/erp";
import { formatDate, formatMoney, humanize } from "@/lib/format";
import { balanceHeading, describeBalance, signedBalance, type PartyConfig } from "@/lib/party";
import { can, P, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, pageParam, type SearchParams } from "@/lib/search-params";
import { PAYMENT_METHODS, type PagedResult, type PartyDto, type PaymentDto, type StatementDto } from "@/lib/types";
import { PrintLink } from "@/components/print/print-link";
import { PartyFields } from "./party-fields";
import { VoidPaymentButton } from "./void-payment-button";

export async function PartyDetail({
  cfg,
  params,
  searchParams,
}: {
  cfg: PartyConfig;
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await getAppUser();
  if (!can(user, cfg.view)) return <NoAccess what={cfg.plural.toLowerCase()} />;

  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const paymentsPage = pageParam(sp);
  const base = `${cfg.api}/${encodeURIComponent(id)}`;

  const party = await erpGetOr404<PartyDto>(base);
  const [statement, payments] = await Promise.all([
    erpFetch<StatementDto>(`${base}/statement${qs({ from, to })}`),
    erpFetch<PagedResult<PaymentDto>>(`${base}/payments${qs({ includeVoided: true, page: paymentsPage, pageSize: 10 })}`),
  ]);

  const manage = writeAccess(user, cfg.manage);
  const pay = writeAccess(user, cfg.payments);
  const path = `${cfg.path}/${party.id}`;
  const overLimit = party.creditLimit !== null && party.balance > party.creditLimit;

  return (
    <>
      <PageHeader
        back={{ href: cfg.path, label: cfg.plural }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {party.name}
            {!party.isActive && <Badge>Inactive</Badge>}
            {overLimit && <Badge tone="red">Over credit limit</Badge>}
          </span>
        }
        description={
          <>
            <span className="font-mono">{party.code}</span>
            {party.contactPerson && <> · {party.contactPerson}</>}
            {party.phone && <> · {party.phone}</>}
            {party.email && <> · {party.email}</>}
          </>
        }
        actions={
          <>
            <FormDialog
              trigger={cfg.paymentAction}
              title={`${cfg.paymentAction}: ${party.name}`}
              description={`Current balance: ${signedBalance(party.balance, formatMoney)} (${describeBalance(cfg, party.balance)}).`}
              action={recordPayment}
              submitLabel="Record payment"
              disabled={!pay.allowed}
              disabledReason={pay.reason}
            >
              <input type="hidden" name="kind" value={cfg.kind} />
              <input type="hidden" name="id" value={party.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  defaultValue={party.balance > 0 ? party.balance : ""}
                  required
                  autoFocus
                />
                <SelectField label="Method" name="method" defaultValue="Cash" options={PAYMENT_METHODS} />
                <Field label="Date" name="paymentDate" type="date" defaultValue={todayIso()} max={todayIso()} />
                <Field label="Reference" name="reference" maxLength={100} placeholder="Cheque / transaction no." />
              </div>
              <TextareaField label="Note" name="note" rows={2} maxLength={500} />
            </FormDialog>
            <FormDialog
              trigger="Adjust balance"
              variant="secondary"
              title="Adjust balance"
              description="For discounts, write-offs or corrections. The reason is kept in the statement."
              action={adjustBalance}
              submitLabel="Post adjustment"
              disabled={!pay.allowed}
              disabledReason={pay.reason}
            >
              <input type="hidden" name="kind" value={cfg.kind} />
              <input type="hidden" name="id" value={party.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Direction"
                  name="direction"
                  defaultValue="decrease"
                  options={[
                    { value: "decrease", label: `Decrease what ${cfg.kind === "customers" ? "they owe" : "you owe"}` },
                    { value: "increase", label: `Increase what ${cfg.kind === "customers" ? "they owe" : "you owe"}` },
                  ]}
                />
                <Field label="Amount" name="amount" type="number" step="0.01" min="0.01" required />
                <Field label="Date" name="entryDate" type="date" defaultValue={todayIso()} max={todayIso()} />
              </div>
              <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Discount for early payment" required />
            </FormDialog>
            <FormDialog
              trigger="Edit"
              variant="secondary"
              title={`Edit ${party.name}`}
              action={saveParty}
              wide
              disabled={!manage.allowed}
              disabledReason={manage.reason}
            >
              <PartyFields cfg={cfg} party={party} />
            </FormDialog>
            <ConfirmAction
              action={deleteParty}
              fields={{ kind: cfg.kind, id: party.id }}
              label="Delete"
              confirmText={`Delete ${party.name}? This only works if there is no history; otherwise mark it inactive.`}
              disabled={!manage.allowed}
              disabledReason={manage.reason}
            />
          </>
        }
      />

      <dl className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:col-span-2">
          <dt className="text-sm text-slate-500">{balanceHeading(cfg, party.balance)}</dt>
          <dd className={`mt-1.5 text-2xl font-semibold ${party.balance < 0 ? "text-emerald-700" : ""}`}>{signedBalance(party.balance, formatMoney)}</dd>
          <dd className="text-xs text-slate-500">{describeBalance(cfg, party.balance)}</dd>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <dt className="text-sm text-slate-500">Credit limit</dt>
          <dd className="mt-1.5 text-lg font-semibold">{party.creditLimit === null ? "None" : formatMoney(party.creditLimit)}</dd>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <dt className="text-sm text-slate-500">Payment terms</dt>
          <dd className="mt-1.5 text-lg font-semibold">{party.paymentTermsDays === 0 ? "Immediate" : `${party.paymentTermsDays} days`}</dd>
        </div>
      </dl>

      {cfg.kind === "suppliers" && can(user, P.PurchasesView) && (
        <div className="flex flex-wrap gap-2">
          <Link href={`/purchases/orders?supplierId=${party.id}`} className={buttonClass("secondary", "sm")}>
            Purchase orders
          </Link>
          <Link href={`/purchases/bills?supplierId=${party.id}`} className={buttonClass("secondary", "sm")}>
            Bills
          </Link>
          <Link href={`/purchases/returns?supplierId=${party.id}`} className={buttonClass("secondary", "sm")}>
            Returns
          </Link>
          {can(user, P.PurchasesManage) && (
            <>
              <Link href={`/purchases/orders/new?supplierId=${party.id}`} className={buttonClass("ghost", "sm")}>
                + New order
              </Link>
              <Link href={`/purchases/bills/new?supplierId=${party.id}`} className={buttonClass("ghost", "sm")}>
                + New bill
              </Link>
            </>
          )}
        </div>
      )}

      {(party.address || party.taxNumber || party.notes) && (
        <Card>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            {party.address && (
              <div>
                <dt className="text-slate-500">Address</dt>
                <dd className="mt-0.5 whitespace-pre-line">{party.address}</dd>
              </div>
            )}
            {party.taxNumber && (
              <div>
                <dt className="text-slate-500">Tax number</dt>
                <dd className="mt-0.5">{party.taxNumber}</dd>
              </div>
            )}
            {party.notes && (
              <div>
                <dt className="text-slate-500">Notes</dt>
                <dd className="mt-0.5 whitespace-pre-line">{party.notes}</dd>
              </div>
            )}
          </dl>
        </Card>
      )}

      <Card
        title="Statement"
        description="Every entry in this account, with the running balance."
        bodyClassName=""
        actions={<PrintLink size="sm" href={`/print/statements/${cfg.kind}/${party.id}${qs({ from, to })}`} />}
      >
        <FilterBar action={path}>
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        <Table>
          <thead>
            <tr>
              <Th>Date</Th>
              <Th>Entry</Th>
              <Th align="right">Debit</Th>
              <Th align="right">Credit</Th>
              <Th align="right">Balance</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(statement.from || statement.to) && (
              <tr className="bg-slate-50/60">
                <Td className="text-slate-500">{formatDate(statement.from)}</Td>
                <Td className="font-medium" >Opening balance</Td>
                <Td />
                <Td />
                <Td align="right" className="font-medium">{formatMoney(statement.openingBalance)}</Td>
              </tr>
            )}
            {statement.entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-500">
                  No entries in this period.
                </td>
              </tr>
            ) : (
              statement.entries.map((e) => (
                <tr key={e.id}>
                  <Td className="whitespace-nowrap text-slate-600">{formatDate(e.entryDate)}</Td>
                  <Td>
                    <p className="font-medium">
                      {humanize(e.type)}
                      {e.referenceNumber && <span className="ml-2 font-mono text-xs text-slate-500">{e.referenceNumber}</span>}
                    </p>
                    {e.description && <p className="text-xs text-slate-500">{e.description}</p>}
                  </Td>
                  <Td align="right">{e.debit ? formatMoney(e.debit) : ""}</Td>
                  <Td align="right">{e.credit ? formatMoney(e.credit) : ""}</Td>
                  <Td align="right" className="font-medium">{formatMoney(e.balance)}</Td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
            <tr>
              <Td />
              <Td>Closing balance</Td>
              <Td align="right">{formatMoney(statement.totalDebit)}</Td>
              <Td align="right">{formatMoney(statement.totalCredit)}</Td>
              <Td align="right">{formatMoney(statement.closingBalance)}</Td>
            </tr>
          </tfoot>
        </Table>
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          {cfg.kind === "customers"
            ? "Debit = they owe you more (e.g. opening balance). Credit = they owe less (payments, discounts)."
            : "Credit = you owe them more (e.g. opening balance). Debit = you owe less (payments, discounts)."}
        </p>
      </Card>

      <Card
        title={cfg.paymentsTitle}
        bodyClassName=""
        actions={
          <Link href={`${cfg.path}/payments`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            All {cfg.paymentsTitle.toLowerCase()}
          </Link>
        }
      >
        {payments.items.length === 0 ? (
          <EmptyState title={`No ${cfg.paymentNoun}s yet`} />
        ) : (
          <PaymentsTable cfg={cfg} payments={payments.items} canVoid={pay.allowed} voidReason={pay.reason} />
        )}
        <Pagination
          page={payments.page}
          pageSize={payments.pageSize}
          totalCount={payments.totalCount}
          hrefFor={(n) => hrefWith(path, sp, { page: String(n) })}
        />
      </Card>
    </>
  );
}

export function PaymentsTable({
  cfg,
  payments,
  canVoid,
  voidReason,
  showParty,
}: {
  cfg: PartyConfig;
  payments: PaymentDto[];
  canVoid: boolean;
  voidReason?: string;
  showParty?: boolean;
}) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Number</Th>
          <Th>Date</Th>
          {showParty && <Th>{cfg.singular}</Th>}
          <Th>Method</Th>
          <Th align="right">Amount</Th>
          <Th><span className="sr-only">Actions</span></Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {payments.map((p) => (
          <tr key={p.id} className={p.isVoided ? "bg-slate-50/60" : ""}>
            <Td>
              <p className={`font-mono text-xs font-semibold ${p.isVoided ? "text-slate-400 line-through" : ""}`}>{p.number}</p>
              {p.isVoided && (
                <p className="mt-1">
                  <Badge tone="red">Voided</Badge>
                  {p.voidReason && <span className="ml-1 text-xs text-slate-500">{p.voidReason}</span>}
                </p>
              )}
            </Td>
            <Td className="whitespace-nowrap text-slate-600">{formatDate(p.paymentDate)}</Td>
            {showParty && (
              <Td>
                <Link href={`${cfg.path}/${p.partyId}`} className="font-medium text-slate-900 hover:text-brand-700">
                  {p.partyName}
                </Link>
                <p className="font-mono text-xs text-slate-500">{p.partyCode}</p>
              </Td>
            )}
            <Td>
              <p>{humanize(p.method)}</p>
              {(p.reference || p.note) && <p className="text-xs text-slate-500">{[p.reference, p.note].filter(Boolean).join(" · ")}</p>}
            </Td>
            <Td align="right" className={`font-semibold ${p.isVoided ? "text-slate-400 line-through" : ""}`}>
              {formatMoney(p.amount)}
            </Td>
            <Td align="right">
              {!p.isVoided && (
                <VoidPaymentButton kind={cfg.kind} partyId={p.partyId} paymentId={p.id} number={p.number} disabled={!canVoid} disabledReason={voidReason} />
              )}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
