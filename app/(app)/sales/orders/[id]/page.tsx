import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  cancelSalesOrder,
  closeSalesOrder,
  confirmSalesOrder,
  dispatchSalesOrder,
  invoiceSalesOrder,
} from "@/app/actions/sales";
import { DocumentTotals } from "@/components/erp/purchasing/badges";
import { ProductionStatusBadge, SalesDocStatusBadge, SalesOrderStatusBadge } from "@/components/erp/sales/badges";
import { ConfirmAction } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import type {
  DeliveryChallanSummary,
  PagedResult,
  ProductionOrderSummary,
  SalesInvoiceSummary,
  SalesOrder,
} from "@/lib/types";

export const metadata: Metadata = { title: "Sales order" };

export default function SalesOrderPage({ params }: PageProps<"/sales/orders/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/sales/orders/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="sales orders" />;

  const order = await erpGetOr404<SalesOrder>(`/api/sales/orders/${encodeURIComponent(id)}`);
  const showProduction = hasFeature(user, "Manufacturing") && can(user, P.ManufacturingView);
  const [challans, invoices, production] = await Promise.all([
    erpFetch<PagedResult<DeliveryChallanSummary>>(`/api/sales/challans?salesOrderId=${order.id}&pageSize=100`),
    erpFetch<PagedResult<SalesInvoiceSummary>>(`/api/sales/invoices?salesOrderId=${order.id}&pageSize=100`),
    showProduction
      ? erpFetch<PagedResult<ProductionOrderSummary>>(`/api/manufacturing/orders?salesOrderId=${order.id}&pageSize=50`)
      : Promise.resolve(null),
  ]);
  const manage = writeAccess(user, P.SalesManage);
  const guard = { disabled: !manage.allowed, disabledReason: manage.reason };

  const s = order.status;
  const running = s === "Confirmed" || s === "PartiallyDelivered";
  const pending = order.lines.some((l) => l.pendingDelivery > 0);
  const anyActivity = order.lines.some((l) => l.deliveredQuantity > 0 || l.invoicedQuantity > 0);
  const uninvoicedChallans = challans.items.filter((c) => c.status === "Posted" && c.invoicedQuantity < c.totalQuantity);
  const planProduction = writeAccess(user, P.ManufacturingManage);

  return (
    <>
      <PageHeader
        back={{ href: "/sales/orders", label: "Sales orders" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{order.number}</span>
            <SalesOrderStatusBadge status={s} />
          </span>
        }
        description={
          <>
            <Link href={`/customers/${order.customerId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {order.customerName}
            </Link>
            {order.customerReference && <> · Ref {order.customerReference}</>} · From {order.warehouseName} · Ordered{" "}
            {formatDate(order.orderDate)}
            {order.deliveryDate && <> · Deliver by {formatDate(order.deliveryDate)}</>}
          </>
        }
        actions={
          <>
            {s === "Draft" &&
              (manage.allowed ? (
                <Link href={`/sales/orders/${order.id}/edit`} className={buttonClass("secondary")}>
                  Edit
                </Link>
              ) : (
                <span className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`} title={manage.reason}>
                  Edit
                </span>
              ))}
            {(s === "Draft" || s === "Confirmed") && !anyActivity && (
              <ConfirmAction
                action={cancelSalesOrder}
                fields={{ id: order.id }}
                label="Cancel order"
                confirmText={`Cancel ${order.number}? This can't be undone.`}
                {...guard}
              />
            )}
            {s === "PartiallyDelivered" && (
              <ConfirmAction
                action={closeSalesOrder}
                fields={{ id: order.id }}
                label="Close order"
                variant="secondary"
                confirmText={`Close ${order.number}? The pending quantities won't be delivered. Delivered goods can still be invoiced.`}
                {...guard}
              />
            )}
            {s === "Draft" && (
              <ConfirmAction
                action={confirmSalesOrder}
                fields={{ id: order.id }}
                label="Confirm order"
                variant="primary"
                confirmText={`Confirm ${order.number}? It can no longer be edited after this.`}
                {...guard}
              />
            )}
            {running && pending && (
              <>
                <ConfirmAction
                  action={invoiceSalesOrder}
                  fields={{ id: order.id }}
                  label="Invoice directly"
                  pendingLabel="Creating invoice…"
                  variant="secondary"
                  confirmText="Create a draft invoice for everything pending? The goods go out when the invoice is posted, without a challan."
                  {...guard}
                />
                <ConfirmAction
                  action={dispatchSalesOrder}
                  fields={{ id: order.id }}
                  label="Dispatch goods"
                  pendingLabel="Creating challan…"
                  variant="primary"
                  confirmText="Create a draft delivery challan for everything pending? You can lower the quantities for a partial dispatch."
                  {...guard}
                />
              </>
            )}
          </>
        }
      />

      {(order.withholdingTaxPercent > 0 || order.retentionPercent > 0) && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-5 py-3 text-sm text-brand-800">
          Contract terms copied to its invoices: withholding tax {order.withholdingTaxPercent}% · retention {order.retentionPercent}%.
        </div>
      )}

      <Card bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>#</Th>
              <Th>Product</Th>
              <Th align="right">Ordered</Th>
              <Th align="right">Delivered</Th>
              <Th align="right">Pending</Th>
              <Th align="right">Invoiced</Th>
              <Th align="right">Unit price</Th>
              <Th align="right">GST %</Th>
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
                <Td align="right" className={l.deliveredQuantity > 0 ? "text-emerald-700" : "text-slate-400"}>
                  {formatQty(l.deliveredQuantity)}
                </Td>
                <Td align="right" className={l.pendingDelivery > 0 ? "font-medium" : "text-slate-400"}>
                  {formatQty(l.pendingDelivery)}
                </Td>
                <Td align="right" className={l.invoicedQuantity > 0 ? "" : "text-slate-400"}>
                  {formatQty(l.invoicedQuantity)}
                  {l.deliveredNotInvoiced > 0 && <p className="text-xs text-amber-700">{formatQty(l.deliveredNotInvoiced)} to bill</p>}
                </Td>
                <Td align="right">
                  {formatMoney(l.unitPrice)}
                  {l.discountPercent ? <span className="block text-xs text-slate-400">−{l.discountPercent}%</span> : null}
                </Td>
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

      <Card
        title="Delivery challans"
        description={
          uninvoicedChallans.length > 0
            ? `${uninvoicedChallans.length} challan${uninvoicedChallans.length === 1 ? " has" : "s have"} goods not yet invoiced.`
            : "Goods leave the warehouse when a challan is posted."
        }
        bodyClassName=""
      >
        {challans.items.length === 0 ? (
          <EmptyState
            title="Nothing dispatched yet"
            description={s === "Draft" ? "Confirm the order first, then use “Dispatch goods”." : running ? "Use “Dispatch goods” when the goods are ready." : undefined}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Challan</Th>
                <Th>Date</Th>
                <Th>Vehicle</Th>
                <Th>Status</Th>
                <Th align="right">Quantity</Th>
                <Th align="right">Invoiced</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {challans.items.map((c) => (
                <tr key={c.id}>
                  <Td>
                    <Link href={`/sales/challans/${c.id}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                      {c.number ?? "Draft"}
                    </Link>
                  </Td>
                  <Td className="text-slate-600">{formatDate(c.challanDate)}</Td>
                  <Td className="text-slate-600">{c.vehicleNumber ?? "—"}</Td>
                  <Td>
                    <SalesDocStatusBadge status={c.status} />
                  </Td>
                  <Td align="right">{formatQty(c.totalQuantity)}</Td>
                  <Td align="right" className={c.status === "Posted" && c.invoicedQuantity < c.totalQuantity ? "text-amber-700" : ""}>
                    {formatQty(c.invoicedQuantity)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card title="Invoices" bodyClassName="">
        {invoices.items.length === 0 ? (
          <EmptyState title="Nothing invoiced yet" description="Open a posted challan and choose “Create invoice”, or use “Invoice directly”." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Invoice</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
                <Th align="right">Net receivable</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.items.map((i) => (
                <tr key={i.id}>
                  <Td>
                    <Link href={`/sales/invoices/${i.id}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                      {i.number ?? "Draft"}
                    </Link>
                  </Td>
                  <Td className="text-slate-600">{formatDate(i.invoiceDate)}</Td>
                  <Td>
                    <SalesDocStatusBadge status={i.status} />
                  </Td>
                  <Td align="right">{formatMoney(i.total)}</Td>
                  <Td align="right" className="font-medium">
                    {formatMoney(i.netReceivable)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {production && (
        <Card
          title="Production"
          description="Production orders made for this sales order."
          actions={
            running && planProduction.allowed ? (
              <Link href={`/manufacturing/orders/new?salesOrderId=${order.id}`} className={buttonClass("secondary", "sm")}>
                Plan production
              </Link>
            ) : undefined
          }
          bodyClassName=""
        >
          {production.items.length === 0 ? (
            <EmptyState title="No production orders" description="Plan production to make the goods for this order." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Production order</Th>
                  <Th>Product</Th>
                  <Th>Status</Th>
                  <Th align="right">Produced</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {production.items.map((p) => (
                  <tr key={p.id}>
                    <Td>
                      <Link href={`/manufacturing/orders/${p.id}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                        {p.number}
                      </Link>
                    </Td>
                    <Td>{p.productName}</Td>
                    <Td>
                      <ProductionStatusBadge status={p.status} />
                    </Td>
                    <Td align="right">
                      {formatQty(p.producedQuantity)} / {formatQty(p.plannedQuantity)}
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
