import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SalesDocumentForm } from "@/components/erp/sales/sales-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { getCustomerOptions, getWarehouses } from "@/lib/sales";
import type { SalesInvoice } from "@/lib/types";

export const metadata: Metadata = { title: "Edit invoice" };

export default function EditInvoicePage({ params }: PageProps<"/sales/invoices/[id]/edit">) {
  return (
    <div className="max-w-6xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/sales/invoices/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="invoices" />;
  const invoice = await erpGetOr404<SalesInvoice>(`/api/sales/invoices/${encodeURIComponent(id)}`);
  if (invoice.status !== "Draft") redirect(`/sales/invoices/${invoice.id}`);
  const [customers, warehouses] = await Promise.all([getCustomerOptions(), getWarehouses()]);
  const manage = writeAccess(user, P.SalesManage);
  const post = writeAccess(user, P.SalesPost);

  return (
    <>
      <PageHeader title="Edit draft invoice" back={{ href: `/sales/invoices/${invoice.id}`, label: "Draft invoice" }} />
      <Card>
        <SalesDocumentForm
          mode="invoice"
          id={invoice.id}
          customers={customers}
          warehouses={warehouses}
          initial={{
            customerId: invoice.customerId,
            warehouseId: invoice.warehouseId,
            salesOrderId: invoice.salesOrderId,
            salesOrderNumber: invoice.salesOrderNumber,
            date: invoice.invoiceDate,
            secondDate: invoice.dueDate,
            customerReference: invoice.customerReference,
            withholdingTaxPercent: invoice.withholdingTaxPercent,
            retentionPercent: invoice.retentionPercent,
            retentionDueDate: invoice.retentionDueDate,
            notes: invoice.notes,
            lines: invoice.lines.map((l) => ({
              productId: l.productId,
              sku: l.sku,
              productName: l.productName,
              unit: l.unit,
              productType: l.productType,
              quantity: l.quantity,
              unitPrice: l.unitPrice,
              discountPercent: l.discountPercent,
              taxPercent: l.taxPercent,
              // A challan line already carries its order line; sending both is rejected.
              salesOrderLineId: l.deliveryChallanLineId ? null : l.salesOrderLineId,
              deliveryChallanLineId: l.deliveryChallanLineId,
              challanNumber: l.deliveryChallanNumber,
            })),
          }}
          canPost={post.allowed}
          postDisabledReason="Your role can save drafts; someone with “Post sales” must post them."
          disabledReason={manage.allowed ? undefined : manage.reason}
        />
      </Card>
    </>
  );
}
