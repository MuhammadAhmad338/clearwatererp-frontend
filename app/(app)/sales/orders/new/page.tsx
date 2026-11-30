import type { Metadata } from "next";
import { Suspense } from "react";
import { SalesDocumentForm } from "@/components/erp/sales/sales-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { can, P, writeAccess } from "@/lib/permissions";
import { getCustomerOptions, getWarehouses } from "@/lib/sales";
import { param } from "@/lib/search-params";

export const metadata: Metadata = { title: "New sales order" };

export default function NewSalesOrderPage({ searchParams }: PageProps<"/sales/orders/new">) {
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="New sales order" back={{ href: "/sales/orders", label: "Sales orders" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/sales/orders/new">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="sales orders" />;
  const [customers, warehouses] = await Promise.all([getCustomerOptions(), getWarehouses()]);
  const write = writeAccess(user, P.SalesManage);
  return (
    <Card>
      <SalesDocumentForm
        mode="order"
        customers={customers}
        warehouses={warehouses}
        initial={{ customerId: param(sp, "customerId") }}
        disabledReason={write.allowed ? undefined : write.reason}
      />
    </Card>
  );
}
