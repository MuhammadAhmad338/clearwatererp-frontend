import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteBill, postBill, voidBill } from "@/app/actions/purchasing";
import { BillStatusBadge, DocumentTotals } from "@/components/erp/purchasing/badges";
import { PrintLink } from "@/components/print/print-link";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field } from "@/components/ui/form";
import { Badge, Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import type { PagedResult, PurchaseBill, PurchaseReturn } from "@/lib/types";

export const metadata: Metadata = { title: "Bill" };

export default function BillPage({ params }: PageProps<"/purchases/bills/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/purchases/bills/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="bills" />;

  const bill = await erpGetOr404<PurchaseBill>(`/api/purchases/bills/${encodeURIComponent(id)}`);
  const returns =
    bill.status === "Draft"
      ? null
      : await erpFetch<PagedResult<PurchaseReturn>>(`/api/purchases/returns?purchaseBillId=${bill.id}&pageSize=50`);
  const manage = writeAccess(user, P.PurchasesManage);
  const post = writeAccess(user, P.PurchasesPost);
  const s = bill.status;
  const returnable = s === "Posted" && bill.lines.some((l) => l.productType === "Stock" && l.quantity - l.returnedQuantity > 0);
  const label = bill.number ?? "Draft bill";

  return (
    <>
      <PageHeader
        back={{ href: "/purchases/bills", label: "Bills" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className={bill.number ? "font-mono" : ""}>{label}</span>
            <BillStatusBadge status={s} />
          </span>
        }
        description={
          <>
            <Link href={`/suppliers/${bill.supplierId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {bill.supplierName}
            </Link>
            {bill.supplierInvoiceNumber && <> · Invoice {bill.supplierInvoiceNumber}</>} · Into {bill.warehouseName}
            {bill.purchaseOrderId && (
              <>
                {" "}
                · Order{" "}
                <Link href={`/purchases/orders/${bill.purchaseOrderId}`} className="font-mono font-medium text-brand-600 hover:text-brand-700">
                  {bill.purchaseOrderNumber}
                </Link>
              </>
            )}
          </>
        }
        actions={
          <>
            <PrintLink href={`/print/bills/${bill.id}`} />
            {s === "Draft" && (
              <>
                <ConfirmAction
                  action={deleteBill}
                  fields={{ id: bill.id }}
                  label="Delete draft"
                  confirmText="Delete this draft bill?"
                  disabled={!manage.allowed}
                  disabledReason={manage.reason}
                />
                {manage.allowed ? (
                  <Link href={`/purchases/bills/${bill.id}/edit`} className={buttonClass("secondary")}>
                    Edit
                  </Link>
                ) : (
                  <span className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`} title={manage.reason}>
                    Edit
                  </span>
                )}
                <ConfirmAction
                  action={postBill}
                  fields={{ id: bill.id }}
                  label="Post bill"
                  pendingLabel="Posting…"
                  variant="primary"
                  confirmText={`Post this bill for ${formatMoney(bill.total)}? Stock comes into ${bill.warehouseName} and ${bill.supplierName}'s balance goes up. Posted bills can only be voided, not edited.`}
                  disabled={!post.allowed}
                  disabledReason={post.reason}
                />
              </>
            )}
            {s === "Posted" && (
              <>
                <FormDialog
                  trigger="Void bill"
                  variant="danger"
                  title={`Void ${label}`}
                  description="Reverses the stock and the supplier balance. Not possible if the bill has returns or its stock has already been sold or moved."
                  action={voidBill}
                  submitLabel="Void bill"
                  disabled={!post.allowed || bill.returnedTotal > 0}
                  disabledReason={bill.returnedTotal > 0 ? "This bill has returns, so it can't be voided." : post.reason}
                >
                  <input type="hidden" name="id" value={bill.id} />
                  <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Entered twice" required autoFocus />
                </FormDialog>
                {returnable &&
                  (post.allowed ? (
                    <Link href={`/purchases/returns/new?billId=${bill.id}`} className={buttonClass()}>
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
          Voided {formatDateTime(bill.voidedAt)}
          {bill.voidReason && <>: {bill.voidReason}</>}. Its stock and supplier balance were reversed.
        </div>
      )}
      {s === "Draft" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
          This is a draft: nothing has changed in stock or the supplier balance yet. Check the quantities and costs, then post it.
        </div>
      )}

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Bill date", value: formatDate(bill.billDate) },
          { label: "Due date", value: formatDate(bill.dueDate) },
          { label: "Total", value: formatMoney(bill.total) },
          { label: "Returned", value: formatMoney(bill.returnedTotal) },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className="mt-1.5 text-lg font-semibold">{x.value}</dd>
          </div>
        ))}
      </dl>

      <Card bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>#</Th>
              <Th>Product</Th>
              <Th align="right">Qty</Th>
              <Th align="right">Returned</Th>
              <Th align="right">Unit cost</Th>
              <Th align="right">Disc %</Th>
              <Th align="right">Net</Th>
              <Th align="right">Tax</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bill.lines.map((l) => (
              <tr key={l.id}>
                <Td className="text-slate-500">{l.lineNumber}</Td>
                <Td>
                  <Link href={`/products/${l.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {l.productName}
                  </Link>{" "}
                  {l.productType === "Service" && <Badge tone="blue">Service</Badge>}
                  <p className="font-mono text-xs text-slate-500">{l.sku}</p>
                </Td>
                <Td align="right">
                  {formatQty(l.quantity)} {l.unit}
                </Td>
                <Td align="right" className={l.returnedQuantity > 0 ? "text-amber-700" : "text-slate-400"}>
                  {formatQty(l.returnedQuantity)}
                </Td>
                <Td align="right">{formatMoney(l.unitCost)}</Td>
                <Td align="right">{l.discountPercent ? `${l.discountPercent}%` : "—"}</Td>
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
          <div className="flex-1 text-sm text-slate-600">
            {bill.notes && <p className="whitespace-pre-line">{bill.notes}</p>}
            <p className="mt-2 text-xs text-slate-400">
              Created {formatDateTime(bill.createdAt)}
              {bill.createdBy && ` by ${bill.createdBy}`}
              {bill.postedAt && ` · Posted ${formatDateTime(bill.postedAt)}`}
            </p>
          </div>
          <DocumentTotals
            subTotal={bill.subTotal}
            discountTotal={bill.discountTotal}
            taxTotal={bill.taxTotal}
            total={bill.total}
            extra={bill.returnedTotal > 0 ? [{ label: "Returned", value: -bill.returnedTotal, tone: "red" }] : undefined}
          />
        </div>
      </Card>

      {returns && (
        <Card title="Returns" bodyClassName="">
          {returns.items.length === 0 ? (
            <EmptyState title="No returns" description={returnable ? "Use “Return items” to send goods back to the supplier." : undefined} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Return</Th>
                  <Th>Date</Th>
                  <Th>Reason</Th>
                  <Th align="right">Total</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returns.items.map((r) => (
                  <tr key={r.id}>
                    <Td>
                      <Link href={`/purchases/returns/${r.id}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                        {r.number}
                      </Link>
                    </Td>
                    <Td className="text-slate-600">{formatDate(r.returnDate)}</Td>
                    <Td className="max-w-sm text-slate-600">{r.reason}</Td>
                    <Td align="right" className="font-medium">
                      {formatMoney(r.total)}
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
