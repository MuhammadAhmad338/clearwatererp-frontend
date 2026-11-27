import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { ProductionOrderForm } from "@/components/erp/manufacturing/production-order-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { getWarehouses } from "@/lib/purchasing";
import type { BomSummary, PagedResult, ProductionOrder } from "@/lib/types";

export const metadata: Metadata = { title: "Edit production order" };

export default function EditProductionOrderPage({ params }: PageProps<"/manufacturing/orders/[id]/edit">) {
  return (
    <div className="max-w-5xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/manufacturing/orders/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="production orders" />;
  const order = await erpGetOr404<ProductionOrder>(`/api/manufacturing/orders/${encodeURIComponent(id)}`);
  if (order.status !== "Draft") redirect(`/manufacturing/orders/${order.id}`);
  const [boms, warehouses] = await Promise.all([
    erpFetch<PagedResult<BomSummary>>("/api/manufacturing/boms?pageSize=200"),
    getWarehouses(),
  ]);
  const write = writeAccess(user, P.ManufacturingManage);

  return (
    <>
      <PageHeader
        title={`Edit ${order.number}`}
        description="Saving copies the BOM's components again, so recent BOM changes are picked up."
        back={{ href: `/manufacturing/orders/${order.id}`, label: order.number }}
      />
      <Card>
        <ProductionOrderForm
          id={order.id}
          boms={boms.items}
          warehouses={warehouses}
          initial={{
            billOfMaterialsId: order.billOfMaterialsId,
            plannedQuantity: order.plannedQuantity,
            rawMaterialWarehouseId: order.rawMaterialWarehouseId,
            wipWarehouseId: order.wipWarehouseId,
            finishedGoodsWarehouseId: order.finishedGoodsWarehouseId,
            salesOrderId: order.salesOrderId,
            salesOrderNumber: order.salesOrderNumber,
            startDate: order.startDate,
            dueDate: order.dueDate,
            notes: order.notes,
          }}
          disabledReason={write.allowed ? undefined : write.reason}
        />
      </Card>
    </>
  );
}
