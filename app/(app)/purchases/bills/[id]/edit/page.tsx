import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PurchaseDocumentForm } from "@/components/erp/purchasing/purchase-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { getSupplierOptions, getWarehouses } from "@/lib/purchasing";
import type { PurchaseBill } from "@/lib/types";

export const metadata: Metadata = { title: "Edit bill" };

export default function EditBillPage({ params }: PageProps<"/purchases/bills/[id]/edit">) {
  return (
    <div className="max-w-6xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/purchases/bills/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="bills" />;
  const bill = await erpGetOr404<PurchaseBill>(`/api/purchases/bills/${encodeURIComponent(id)}`);
  // Posted and voided bills are final.
  if (bill.status !== "Draft") redirect(`/purchases/bills/${bill.id}`);
  const [suppliers, warehouses] = await Promise.all([getSupplierOptions(), getWarehouses()]);
  const manage = writeAccess(user, P.PurchasesManage);
  const post = writeAccess(user, P.PurchasesPost);

  return (
    <>
      <PageHeader title="Edit draft bill" back={{ href: `/purchases/bills/${bill.id}`, label: "Draft bill" }} />
      <Card>
        <PurchaseDocumentForm
          mode="bill"
          id={bill.id}
          suppliers={suppliers}
          warehouses={warehouses}
          initial={{
            supplierId: bill.supplierId,
            warehouseId: bill.warehouseId,
            purchaseOrderId: bill.purchaseOrderId,
            purchaseOrderNumber: bill.purchaseOrderNumber,
            date: bill.billDate,
            secondDate: bill.dueDate,
            supplierInvoiceNumber: bill.supplierInvoiceNumber,
            notes: bill.notes,
            lines: bill.lines.map((l) => ({
              productId: l.productId,
              sku: l.sku,
              productName: l.productName,
              unit: l.unit,
              productType: l.productType,
              quantity: l.quantity,
              unitCost: l.unitCost,
              discountPercent: l.discountPercent,
              taxPercent: l.taxPercent,
              purchaseOrderLineId: l.purchaseOrderLineId,
            })),
          }}
          canPost={post.allowed}
          postDisabledReason="Your role can save drafts; someone with “Post purchases” must post them."
          disabledReason={manage.allowed ? undefined : manage.reason}
        />
      </Card>
    </>
  );
}
