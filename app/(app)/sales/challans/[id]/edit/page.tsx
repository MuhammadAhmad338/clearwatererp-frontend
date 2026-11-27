import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ChallanForm } from "@/components/erp/sales/challan-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { getCustomerOptions, getWarehouses } from "@/lib/sales";
import type { DeliveryChallan, SalesOrder } from "@/lib/types";

export const metadata: Metadata = { title: "Edit delivery challan" };

export default function EditChallanPage({ params }: PageProps<"/sales/challans/[id]/edit">) {
  return (
    <div className="max-w-5xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/sales/challans/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="delivery challans" />;
  const challan = await erpGetOr404<DeliveryChallan>(`/api/sales/challans/${encodeURIComponent(id)}`);
  if (challan.status !== "Draft") redirect(`/sales/challans/${challan.id}`);
  const [customers, warehouses, order] = await Promise.all([
    getCustomerOptions(),
    getWarehouses(),
    challan.salesOrderId ? erpFetch<SalesOrder>(`/api/sales/orders/${challan.salesOrderId}`) : Promise.resolve(null),
  ]);
  const pending = new Map(order?.lines.map((l) => [l.id, l.pendingDelivery]) ?? []);
  const manage = writeAccess(user, P.SalesManage);
  const dispatch = writeAccess(user, P.SalesDispatch);

  return (
    <>
      <PageHeader title="Draft delivery challan" back={{ href: `/sales/challans/${challan.id}`, label: "Draft challan" }} />
      <Card>
        <ChallanForm
          id={challan.id}
          customers={customers}
          warehouses={warehouses}
          initial={{
            customerId: challan.customerId,
            warehouseId: challan.warehouseId,
            salesOrderId: challan.salesOrderId,
            salesOrderNumber: challan.salesOrderNumber,
            challanDate: challan.challanDate,
            vehicleNumber: challan.vehicleNumber,
            driverName: challan.driverName,
            deliveryAddress: challan.deliveryAddress,
            notes: challan.notes,
            lines: challan.lines.map((l) => ({
              productId: l.productId,
              sku: l.sku,
              productName: l.productName,
              unit: l.unit,
              quantity: l.quantity,
              salesOrderLineId: l.salesOrderLineId,
              pending: l.salesOrderLineId ? pending.get(l.salesOrderLineId) : undefined,
            })),
          }}
          canPost={dispatch.allowed}
          postDisabledReason="Your role can save drafts; someone with “Dispatch goods” must post them."
          disabledReason={manage.allowed ? undefined : manage.reason}
        />
      </Card>
    </>
  );
}
