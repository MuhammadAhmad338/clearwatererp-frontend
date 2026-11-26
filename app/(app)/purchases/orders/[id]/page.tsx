import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { approveOrder, cancelOrder, closeOrder, receiveOrder } from "@/app/actions/purchasing";
import { BillStatusBadge, DocumentTotals, OrderStatusBadge } from "@/components/erp/purchasing/badges";
import { PrintLink } from "@/components/print/print-link";
import { ConfirmAction } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import type { PagedResult, PurchaseBillSummary, PurchaseOrder } from "@/lib/types";

export const metadata: Metadata = { title: "Purchase order" };

export default function OrderPage({ params }: PageProps<"/purchases/orders/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/purchases/orders/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase orders" />;

  const order = await erpGetOr404<PurchaseOrder>(`/api/purchases/orders/${encodeURIComponent(id)}`);
  const bills = await erpFetch<PagedResult<PurchaseBillSummary>>(`/api/purchases/bills?purchaseOrderId=${order.id}&pageSize=50`);
  const manage = writeAccess(user, P.PurchasesManage);
  const guard = { disabled: !manage.allowed, disabledReason: manage.reason };

  const s = order.status;
  const anyReceived = order.lines.some((l) => l.receivedQuantity > 0);
  const receivable = (s === "Open" || s === "PartiallyReceived") && order.lines.some((l) => l.remainingQuantity > 0);

  return (
    <>
      <PageHeader
        back={{ href: "/purchases/orders", label: "Purchase orders" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{order.number}</span>
            <OrderStatusBadge status={s} />
          </span>
        }
        description={
          <>
            <Link href={`/suppliers/${order.supplierId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {order.supplierName}
            </Link>{" "}
            · Deliver to {order.warehouseName} · Ordered {formatDate(order.orderDate)}
            {order.expectedDate && <> · Expected {formatDate(order.expectedDate)}</>}
          </>
        }
        actions={
          <>
            <PrintLink href={`/print/purchase-orders/${order.id}`} />
            {s === "Draft" &&
              (manage.allowed ? (
                <Link href={`/purchases/orders/${order.id}/edit`} className={buttonClass("secondary")}>
                  Edit
                </Link>
              ) : (
                <span className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`} title={manage.reason}>
                  Edit
                </span>
              ))}
            {(s === "Draft" || s === "Open") && !anyReceived && (
              <ConfirmAction
                action={cancelOrder}
                fields={{ id: order.id }}
                label="Cancel order"
                confirmText={`Cancel ${order.number}? This can't be undone.`}
                {...guard}
              />
            )}
            {s === "PartiallyReceived" && (
              <ConfirmAction
                action={closeOrder}
                fields={{ id: order.id }}
                label="Close order"
                variant="secondary"
                confirmText={`Close ${order.number}? The remaining quantities won't be received.`}
                {...guard}
              />
            )}
            {s === "Draft" && (
              <ConfirmAction
                action={approveOrder}
                fields={{ id: order.id }}
                label="Approve"
                variant="primary"
                confirmText={`Approve ${order.number}? It can no longer be edited after this.`}
                {...guard}
              />
            )}
            {receivable && (
              <ConfirmAction
                action={receiveOrder}
                fields={{ id: order.id }}
                label="Receive goods"
                pendingLabel="Creating bill…"
                variant="primary"
                confirmText="Create a draft bill for everything still outstanding on this order? You can adjust quantities before posting."
                {...guard}
              />
            )}
          </>
        }
      />

      <Card bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>#</Th>
              <Th>Product</Th>
              <Th align="right">Ordered</Th>
              <Th align="right">Received</Th>
              <Th align="right">Remaining</Th>
              <Th align="right">Unit cost</Th>
              <Th align="right">Disc %</Th>
              <Th align="right">Tax %</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.lines.map((l) => (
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
                <Td align="right" className={l.receivedQuantity > 0 ? "text-emerald-700" : "text-slate-400"}>
                  {formatQty(l.receivedQuantity)}
                </Td>
                <Td align="right" className={l.remainingQuantity > 0 ? "font-medium" : "text-slate-400"}>
                  {formatQty(l.remainingQuantity)}
                </Td>
                <Td align="right">{formatMoney(l.unitCost)}</Td>
                <Td align="right">{l.discountPercent ? `${l.discountPercent}%` : "—"}</Td>
                <Td align="right">{l.taxPercent ? `${l.taxPercent}%` : "—"}</Td>
                <Td align="right" className="font-medium">
                  {formatMoney(l.lineTotal)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="flex flex-col gap-6 border-t border-slate-100 px-5 py-5 sm:flex-row">
          <div className="flex-1 text-sm text-slate-600">
            {order.notes && <p className="whitespace-pre-line">{order.notes}</p>}
            <p className="mt-2 text-xs text-slate-400">
              Created {formatDateTime(order.createdAt)}
              {order.createdBy && ` by ${order.createdBy}`}
            </p>
          </div>
          <DocumentTotals subTotal={order.subTotal} discountTotal={order.discountTotal} taxTotal={order.taxTotal} total={order.total} />
        </div>
      </Card>

      <Card title="Bills for this order" description="Goods are received when a bill is posted." bodyClassName="">
        {bills.items.length === 0 ? (
          <EmptyState
            title="Nothing received yet"
            description={s === "Draft" ? "Approve the order first, then use “Receive goods”." : receivable ? "Use “Receive goods” when the delivery arrives." : undefined}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Bill</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bills.items.map((b) => (
                <tr key={b.id}>
                  <Td>
                    <Link href={`/purchases/bills/${b.id}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                      {b.number ?? "Draft"}
                    </Link>
                    {b.supplierInvoiceNumber && <p className="text-xs text-slate-500">Invoice {b.supplierInvoiceNumber}</p>}
                  </Td>
                  <Td className="text-slate-600">{formatDate(b.billDate)}</Td>
                  <Td>
                    <BillStatusBadge status={b.status} />
                  </Td>
                  <Td align="right" className="font-medium">
                    {formatMoney(b.total)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
