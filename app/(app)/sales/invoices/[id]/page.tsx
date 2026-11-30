import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteSalesInvoice, postSalesInvoice, voidSalesInvoice } from "@/app/actions/sales";
import { DocumentTotals } from "@/components/erp/purchasing/badges";
import { SalesDocStatusBadge } from "@/components/erp/sales/badges";
import { PrintLink } from "@/components/print/print-link";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field } from "@/components/ui/form";
import { Badge, Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import type { PagedResult, SalesInvoice, SalesReturn } from "@/lib/types";

export const metadata: Metadata = { title: "Invoice" };

export default function InvoicePage({ params }: PageProps<"/sales/invoices/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/sales/invoices/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="invoices" />;

  const invoice = await erpGetOr404<SalesInvoice>(`/api/sales/invoices/${encodeURIComponent(id)}`);
  const returns =
    invoice.status === "Draft"
      ? null
      : await erpFetch<PagedResult<SalesReturn>>(`/api/sales/returns?salesInvoiceId=${invoice.id}&pageSize=50`);
  const manage = writeAccess(user, P.SalesManage);
  const post = writeAccess(user, P.SalesPost);
  const s = invoice.status;
  const returnable = s === "Posted" && invoice.lines.some((l) => l.quantity - l.returnedQuantity > 0);
  const label = invoice.number ?? "Draft invoice";
  const hasDeductions = invoice.withholdingTaxAmount > 0 || invoice.retentionAmount > 0;
  const fromChallans = invoice.lines.filter((l) => l.deliveryChallanLineId).length;
  const goingOut = invoice.lines.some((l) => !l.deliveryChallanLineId && l.productType === "Stock");

  return (
    <>
      <PageHeader
        back={{ href: "/sales/invoices", label: "Invoices" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className={invoice.number ? "font-mono" : ""}>{label}</span>
            <SalesDocStatusBadge status={s} />
          </span>
        }
        description={
          <>
            <Link href={`/customers/${invoice.customerId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {invoice.customerName}
            </Link>
            {invoice.customerReference && <> · Ref {invoice.customerReference}</>}
            {invoice.salesOrderId && (
              <>
                {" "}
                · Order{" "}
                <Link href={`/sales/orders/${invoice.salesOrderId}`} className="font-mono font-medium text-brand-600 hover:text-brand-700">
                  {invoice.salesOrderNumber}
                </Link>
              </>
            )}
          </>
        }
        actions={
          <>
            <PrintLink href={`/print/sales-invoices/${invoice.id}`} />
            {s === "Draft" && (
              <>
                <ConfirmAction
                  action={deleteSalesInvoice}
                  fields={{ id: invoice.id }}
                  label="Delete draft"
                  confirmText="Delete this draft invoice?"
                  disabled={!manage.allowed}
                  disabledReason={manage.reason}
                />
                {manage.allowed ? (
                  <Link href={`/sales/invoices/${invoice.id}/edit`} className={buttonClass("secondary")}>
                    Edit
                  </Link>
                ) : (
                  <span className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`} title={manage.reason}>
                    Edit
                  </span>
                )}
                <ConfirmAction
                  action={postSalesInvoice}
                  fields={{ id: invoice.id }}
                  label="Post invoice"
                  pendingLabel="Posting…"
                  variant="primary"
                  confirmText={`Post this invoice for ${formatMoney(invoice.total)}? ${invoice.customerName}'s balance goes up by ${formatMoney(
                    invoice.total - invoice.withholdingTaxAmount,
                  )}${goingOut ? ` and stock leaves ${invoice.warehouseName}` : ""}. Posted invoices can only be voided, not edited.`}
                  disabled={!post.allowed}
                  disabledReason={post.reason}
                />
              </>
            )}
            {s === "Posted" && (
              <>
                <FormDialog
                  trigger="Void invoice"
                  variant="danger"
                  title={`Void ${label}`}
                  description="Reverses the customer balance, puts back stock it took out, and frees challan and order quantities for re-billing. Not possible once goods were returned."
                  action={voidSalesInvoice}
                  submitLabel="Void invoice"
                  disabled={!post.allowed || invoice.returnedTotal > 0}
                  disabledReason={invoice.returnedTotal > 0 ? "This invoice has returns, so it can't be voided." : post.reason}
                >
                  <input type="hidden" name="id" value={invoice.id} />
                  <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Wrong price" required autoFocus />
                </FormDialog>
                {returnable &&
                  (post.allowed ? (
                    <Link href={`/sales/returns/new?invoiceId=${invoice.id}`} className={buttonClass()}>
                      Return items
                    </Link>
                  ) : (
                    <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={post.reason}>
                      Return items
                    </span>
                  ))}
              </>
            )}
          </>
        }
      />

      {s === "Voided" && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          Voided {formatDateTime(invoice.voidedAt)}
          {invoice.voidReason && <>: {invoice.voidReason}</>}. The customer balance and stock were reversed.
        </div>
      )}
      {s === "Draft" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
          This is a draft: nothing has changed in stock or the customer balance yet.
          {fromChallans > 0 && ` ${fromChallans} line${fromChallans === 1 ? " bills" : "s bill"} goods already sent on challans (no stock moves for those).`}{" "}
          Check prices and quantities, then post it.
        </div>
      )}

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Invoice date", value: formatDate(invoice.invoiceDate) },
          { label: "Due date", value: formatDate(invoice.dueDate) },
          { label: "Total", value: formatMoney(invoice.total) },
          { label: "Net receivable now", value: formatMoney(invoice.netReceivable), hint: hasDeductions ? "After WHT and retention" : undefined },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className="mt-1.5 text-lg font-semibold">{x.value}</dd>
            {x.hint && <dd className="text-xs text-slate-400">{x.hint}</dd>}
          </div>
        ))}
      </dl>

      {hasDeductions && (
        <Card title="Contract deductions">
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Withholding tax ({invoice.withholdingTaxPercent}% before GST)</dt>
              <dd className="mt-0.5 text-base font-semibold">{formatMoney(invoice.withholdingTaxAmount)}</dd>
              <dd className="text-xs text-slate-400">Deducted at source by the customer; already taken off their balance.</dd>
            </div>
            <div>
              <dt className="text-slate-500">Retention held ({invoice.retentionPercent}% of total)</dt>
              <dd className="mt-0.5 text-base font-semibold">{formatMoney(invoice.retentionAmount)}</dd>
              <dd className="text-xs text-slate-400">
                Still owed by the customer
                {invoice.retentionDueDate ? `, due back ${formatDate(invoice.retentionDueDate)}` : ", due at the end of the contract"}.
              </dd>
            </div>
            {invoice.returnedTotal > 0 && (
              <div>
                <dt className="text-slate-500">Reduced by returns</dt>
                <dd className="mt-0.5 text-base font-semibold">
                  WHT {formatMoney(invoice.returnedWithholdingTax)} · Retention {formatMoney(invoice.returnedRetention)}
                </dd>
              </div>
            )}
          </dl>
        </Card>
      )}

      <Card bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>#</Th>
              <Th>Product</Th>
              <Th align="right">Qty</Th>
              <Th align="right">Returned</Th>
              <Th align="right">Unit price</Th>
              <Th align="right">Net</Th>
              <Th align="right">GST</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoice.lines.map((l) => (
              <tr key={l.id}>
                <Td className="text-slate-500">{l.lineNumber}</Td>
                <Td>
                  <Link href={`/products/${l.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {l.productName}
                  </Link>{" "}
                  {l.productType === "Service" && <Badge tone="blue">Service</Badge>}
                  <p className="font-mono text-xs text-slate-500">
                    {l.sku}
                    {l.deliveryChallanNumber && <span className="ml-2 font-sans text-brand-700">Challan {l.deliveryChallanNumber}</span>}
                  </p>
                </Td>
                <Td align="right">
                  {formatQty(l.quantity)} {l.unit}
                </Td>
                <Td align="right" className={l.returnedQuantity > 0 ? "text-amber-700" : "text-slate-400"}>
                  {formatQty(l.returnedQuantity)}
                </Td>
                <Td align="right">
                  {formatMoney(l.unitPrice)}
                  {l.discountPercent ? <span className="block text-xs text-slate-400">−{l.discountPercent}%</span> : null}
                </Td>
                <Td align="right">{formatMoney(l.netAmount)}</Td>
                <Td align="right">
                  {formatMoney(l.taxAmount)}
                  {l.taxPercent ? <span className="block text-xs text-slate-400">{l.taxPercent}%</span> : null}
                </Td>
                <Td align="right" className="font-medium">
                  {formatMoney(l.lineTotal)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="flex flex-col gap-6 border-t border-slate-100 px-5 py-5 sm:flex-row">
          <div className="flex-1 space-y-2 text-sm text-slate-600">
            {invoice.notes && <p className="whitespace-pre-line">{invoice.notes}</p>}
            {s === "Posted" && (
              <p>
                Cost of goods {formatMoney(invoice.costTotal)} · Gross profit{" "}
                <span className={`font-semibold ${invoice.grossProfit < 0 ? "text-red-600" : "text-emerald-700"}`}>
                  {formatMoney(invoice.grossProfit)}
                </span>
              </p>
            )}
            <p className="text-xs text-slate-400">
              Created {formatDateTime(invoice.createdAt)}
              {invoice.createdBy && ` by ${invoice.createdBy}`}
              {invoice.postedAt && ` · Posted ${formatDateTime(invoice.postedAt)}`}
            </p>
          </div>
          <DocumentTotals
            subTotal={invoice.subTotal}
            discountTotal={invoice.discountTotal}
            taxTotal={invoice.taxTotal}
            total={invoice.total}
            extra={[
              ...(invoice.withholdingTaxAmount > 0 ? [{ label: "Withholding tax", value: -invoice.withholdingTaxAmount }] : []),
              ...(invoice.retentionAmount > 0 ? [{ label: "Retention held", value: -invoice.retentionAmount }] : []),
              ...(hasDeductions ? [{ label: "Net receivable now", value: invoice.netReceivable }] : []),
              ...(invoice.returnedTotal > 0 ? [{ label: "Returned", value: -invoice.returnedTotal, tone: "red" as const }] : []),
            ]}
          />
        </div>
      </Card>

      {returns && (
        <Card title="Returns" bodyClassName="">
          {returns.items.length === 0 ? (
            <EmptyState title="No returns" description={returnable ? "Use “Return items” when the customer sends goods back." : undefined} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Return</Th>
                  <Th>Date</Th>
                  <Th>Reason</Th>
                  <Th align="right">Credited</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returns.items.map((r) => (
                  <tr key={r.id}>
                    <Td>
                      <Link href={`/sales/returns/${r.id}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                        {r.number}
                      </Link>
                    </Td>
                    <Td className="text-slate-600">{formatDate(r.returnDate)}</Td>
                    <Td className="max-w-sm text-slate-600">{r.reason}</Td>
                    <Td align="right" className="font-medium">
                      {formatMoney(r.creditedToCustomer)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      )}
    </>
  );
}
