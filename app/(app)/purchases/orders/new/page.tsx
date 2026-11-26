import type { Metadata } from "next";
import { Suspense } from "react";
import { PurchaseDocumentForm } from "@/components/erp/purchasing/purchase-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { can, P, writeAccess } from "@/lib/permissions";
import { getSupplierOptions, getWarehouses } from "@/lib/purchasing";
import { param } from "@/lib/search-params";

export const metadata: Metadata = { title: "New purchase order" };

export default function NewOrderPage({ searchParams }: PageProps<"/purchases/orders/new">) {
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="New purchase order" back={{ href: "/purchases/orders", label: "Purchase orders" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/purchases/orders/new">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase orders" />;
  const [suppliers, warehouses] = await Promise.all([getSupplierOptions(), getWarehouses()]);
  const write = writeAccess(user, P.PurchasesManage);
  return (
    <Card>
      <PurchaseDocumentForm
        mode="order"
        suppliers={suppliers}
        warehouses={warehouses}
        initial={{ supplierId: param(sp, "supplierId") }}
        disabledReason={write.allowed ? undefined : write.reason}
      />
    </Card>
  );
}
