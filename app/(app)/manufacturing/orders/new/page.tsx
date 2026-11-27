import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { ProductionOrderForm } from "@/components/erp/manufacturing/production-order-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { getWarehouses } from "@/lib/purchasing";
import { param } from "@/lib/search-params";
import type { BomSummary, PagedResult, SalesOrder } from "@/lib/types";

export const metadata: Metadata = { title: "New production order" };

export default function NewProductionOrderPage({ searchParams }: PageProps<"/manufacturing/orders/new">) {
  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="New production order" back={{ href: "/manufacturing/orders", label: "Production orders" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/manufacturing/orders/new">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="production orders" />;

  const salesOrderId = param(sp, "salesOrderId");
  const [boms, warehouses, salesOrder] = await Promise.all([
    erpFetch<PagedResult<BomSummary>>("/api/manufacturing/boms?pageSize=200"),
    getWarehouses(),
    salesOrderId && can(user, P.SalesView)
      ? erpFetch<SalesOrder>(`/api/sales/orders/${encodeURIComponent(salesOrderId)}`).catch(() => null)
      : Promise.resolve(null),
  ]);

  // From a sales order: suggest the default BOM of its first product that has one, and its pending quantity.
  const line = salesOrder?.lines.find((l) => boms.items.some((b) => b.productId === l.productId && b.isDefault));
  const suggested =
    param(sp, "bomId") || (line ? boms.items.find((b) => b.productId === line.productId && b.isDefault)?.id : undefined);
  const write = writeAccess(user, P.ManufacturingManage);

  return (
    <Card>
      <ProductionOrderForm
        boms={boms.items}
        warehouses={warehouses}
        initial={{
          billOfMaterialsId: suggested,
          plannedQuantity: line?.pendingDelivery || undefined,
          salesOrderId: salesOrder?.id,
          salesOrderNumber: salesOrder ? `${salesOrder.number} · ${salesOrder.customerName}` : undefined,
          dueDate: salesOrder?.deliveryDate,
        }}
        disabledReason={write.allowed ? undefined : write.reason}
      />
    </Card>
  );
}
