import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteChallan, invoiceChallan, postChallan, voidChallan } from "@/app/actions/sales";
import { SalesDocStatusBadge } from "@/components/erp/sales/badges";
import { PrintLink } from "@/components/print/print-link";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field } from "@/components/ui/form";
import { Card, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatQty } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import type { DeliveryChallan } from "@/lib/types";

export const metadata: Metadata = { title: "Delivery challan" };

export default function ChallanPage({ params }: PageProps<"/sales/challans/[id]">) {
  return (
    <div className="max-w-6xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/sales/challans/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="delivery challans" />;

  const challan = await erpGetOr404<DeliveryChallan>(`/api/sales/challans/${encodeURIComponent(id)}`);
  const manage = writeAccess(user, P.SalesManage);
  const dispatch = writeAccess(user, P.SalesDispatch);
  const s = challan.status;
  const anyInvoiced = challan.lines.some((l) => l.invoicedQuantity > 0);
  const uninvoiced = s === "Posted" && challan.lines.some((l) => l.uninvoicedQuantity > 0);
  const label = challan.number ?? "Draft challan";

  return (
    <>
      <PageHeader
        back={{ href: "/sales/challans", label: "Delivery challans" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className={challan.number ? "font-mono" : ""}>{label}</span>
            <SalesDocStatusBadge status={s} />
          </span>
        }
        description={
          <>
            <Link href={`/customers/${challan.customerId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {challan.customerName}
            </Link>{" "}
            · From {challan.warehouseName} · {formatDate(challan.challanDate)}
            {challan.salesOrderId && (
              <>
                {" "}
                · Order{" "}
                <Link href={`/sales/orders/${challan.salesOrderId}`} className="font-mono font-medium text-brand-600 hover:text-brand-700">
                  {challan.salesOrderNumber}
                </Link>
              </>
            )}
          </>
        }
        actions={
          <>
            <PrintLink href={`/print/challans/${challan.id}`} />
            {s === "Draft" && (
              <>
                <ConfirmAction
                  action={deleteChallan}
                  fields={{ id: challan.id }}
                  label="Delete draft"
                  confirmText="Delete this draft challan?"
                  disabled={!manage.allowed}
                  disabledReason={manage.reason}
                />
                {manage.allowed ? (
                  <Link href={`/sales/challans/${challan.id}/edit`} className={buttonClass("secondary")}>
                    Edit
                  </Link>
                ) : (
                  <span className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`} title={manage.reason}>
                    Edit
                  </span>
                )}
                <ConfirmAction
                  action={postChallan}
                  fields={{ id: challan.id }}
                  label="Post & dispatch"
                  pendingLabel="Posting…"
                  variant="primary"
                  confirmText={`Post this challan? The goods leave ${challan.warehouseName}. Posted challans can only be voided, not edited.`}
                  disabled={!dispatch.allowed}
                  disabledReason={dispatch.reason}
                />
              </>
            )}
            {s === "Posted" && (
              <>
                <FormDialog
                  trigger="Void challan"
                  variant="danger"
                  title={`Void ${label}`}
                  description="Puts the stock back and reduces the order's delivered quantity. Not possible once anything on it was invoiced."
                  action={voidChallan}
                  submitLabel="Void challan"
                  disabled={!dispatch.allowed || anyInvoiced}
                  disabledReason={anyInvoiced ? "This challan has been invoiced. Void the invoice first." : dispatch.reason}
                >
                  <input type="hidden" name="id" value={challan.id} />
                  <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Truck came back" required autoFocus />
                </FormDialog>
                {uninvoiced && (
                  <ConfirmAction
                    action={invoiceChallan}
                    fields={{ id: challan.id }}
                    label="Create invoice"
                    pendingLabel="Creating invoice…"
                    variant="primary"
                    confirmText="Create a draft invoice for everything on this challan not yet invoiced? Prices and tax terms come from the order."
                    disabled={!manage.allowed}
                    disabledReason={manage.reason}
                  />
                )}
              </>
            )}
          </>
        }
      />

      {s === "Voided" && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          Voided {formatDateTime(challan.voidedAt)}
          {challan.voidReason && <>: {challan.voidReason}</>}. The stock was put back.
        </div>
      )}
      {s === "Draft" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
          This is a draft: nothing has left the warehouse yet. Check the quantities, then post it when the goods go out.
        </div>
      )}

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Vehicle", value: challan.vehicleNumber ?? "—" },
          { label: "Driver", value: challan.driverName ?? "—" },
          { label: "Customer reference", value: challan.customerReference ?? "—" },
          { label: "Deliver to", value: challan.deliveryAddress ?? "—" },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className="mt-1.5 font-semibold">{x.value}</dd>
          </div>
        ))}
      </dl>

      <Card bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>#</Th>
              <Th>Product</Th>
              <Th align="right">Quantity</Th>
              <Th align="right">Invoiced</Th>
              <Th align="right">Not yet invoiced</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {challan.lines.map((l) => (
              <tr key={l.id}>
                <Td className="text-slate-500">{l.lineNumber}</Td>
                <Td>
                  <Link href={`/products/${l.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {l.productName}
                  </Link>
                  <p className="font-mono text-xs text-slate-500">{l.sku}</p>
                </Td>
                <Td align="right">
                  {formatQty(l.quantity)} {l.unit}
                </Td>
                <Td align="right" className={l.invoicedQuantity > 0 ? "text-emerald-700" : "text-slate-400"}>
                  {formatQty(l.invoicedQuantity)}
                </Td>
                <Td align="right" className={s === "Posted" && l.uninvoicedQuantity > 0 ? "font-medium text-amber-700" : "text-slate-400"}>
                  {formatQty(l.uninvoicedQuantity)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="border-t border-slate-100 px-5 py-4 text-sm text-slate-600">
          {challan.notes && <p className="whitespace-pre-line">{challan.notes}</p>}
          <p className="mt-1 text-xs text-slate-400">
            Created {formatDateTime(challan.createdAt)}
            {challan.createdBy && ` by ${challan.createdBy}`}
            {challan.postedAt && ` · Posted ${formatDateTime(challan.postedAt)}`}
          </p>
        </div>
      </Card>
    </>
  );
}
