import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SalesDocumentForm } from "@/components/erp/sales/sales-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { getCustomerOptions, getWarehouses } from "@/lib/sales";
import type { SalesOrder } from "@/lib/types";

export const metadata: Metadata = { title: "Edit sales order" };

export default function EditSalesOrderPage({ params }: PageProps<"/sales/orders/[id]/edit">) {
  return (
    <div className="max-w-6xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/sales/orders/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="sales orders" />;
  const order = await erpGetOr404<SalesOrder>(`/api/sales/orders/${encodeURIComponent(id)}`);
  if (order.status !== "Draft") redirect(`/sales/orders/${order.id}`);
  const [customers, warehouses] = await Promise.all([getCustomerOptions(), getWarehouses()]);
  const write = writeAccess(user, P.SalesManage);

  return (
    <>
      <PageHeader title={`Edit ${order.number}`} back={{ href: `/sales/orders/${order.id}`, label: order.number }} />
      <Card>
        <SalesDocumentForm
          mode="order"
          id={order.id}
          customers={customers}
          warehouses={warehouses}
          initial={{
            customerId: order.customerId,
            warehouseId: order.warehouseId,
            date: order.orderDate,
            secondDate: order.deliveryDate,
            customerReference: order.customerReference,
            withholdingTaxPercent: order.withholdingTaxPercent,
            retentionPercent: order.retentionPercent,
            notes: order.notes,
            lines: order.lines.map((l) => ({
              productId: l.productId,
              sku: l.sku,
              productName: l.productName,
              unit: l.unit,
              quantity: l.quantity,
              unitPrice: l.unitPrice,
              discountPercent: l.discountPercent,
              taxPercent: l.taxPercent,
            })),
          }}
          disabledReason={write.allowed ? undefined : write.reason}
        />
      </Card>
    </>
  );
}
