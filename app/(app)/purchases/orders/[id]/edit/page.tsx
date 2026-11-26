import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PurchaseDocumentForm } from "@/components/erp/purchasing/purchase-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { getSupplierOptions, getWarehouses } from "@/lib/purchasing";
import type { PurchaseOrder } from "@/lib/types";

export const metadata: Metadata = { title: "Edit purchase order" };

export default function EditOrderPage({ params }: PageProps<"/purchases/orders/[id]/edit">) {
  return (
    <div className="max-w-6xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/purchases/orders/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase orders" />;
  const order = await erpGetOr404<PurchaseOrder>(`/api/purchases/orders/${encodeURIComponent(id)}`);
  // Only drafts can be edited.
  if (order.status !== "Draft") redirect(`/purchases/orders/${order.id}`);
  const [suppliers, warehouses] = await Promise.all([getSupplierOptions(), getWarehouses()]);
  const write = writeAccess(user, P.PurchasesManage);

  return (
    <>
      <PageHeader title={`Edit ${order.number}`} back={{ href: `/purchases/orders/${order.id}`, label: order.number }} />
      <Card>
        <PurchaseDocumentForm
          mode="order"
          id={order.id}
          suppliers={suppliers}
          warehouses={warehouses}
          initial={{
            supplierId: order.supplierId,
            warehouseId: order.warehouseId,
            date: order.orderDate,
            secondDate: order.expectedDate,
            notes: order.notes,
            lines: order.lines.map((l) => ({
              productId: l.productId,
              sku: l.sku,
              productName: l.productName,
              unit: l.unit,
              quantity: l.quantity,
              unitCost: l.unitCost,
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
