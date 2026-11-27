import type { Metadata } from "next";
import { Suspense } from "react";
import { SalesDocumentForm } from "@/components/erp/sales/sales-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { can, P, writeAccess } from "@/lib/permissions";
import { getCustomerOptions, getWarehouses } from "@/lib/sales";
import { param } from "@/lib/search-params";

export const metadata: Metadata = { title: "New invoice" };

export default function NewInvoicePage({ searchParams }: PageProps<"/sales/invoices/new">) {
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title="New invoice"
        description="For a counter sale. To bill an order or a challan, open it and use “Create invoice”."
        back={{ href: "/sales/invoices", label: "Invoices" }}
      />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/sales/invoices/new">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="invoices" />;
  const [customers, warehouses] = await Promise.all([getCustomerOptions(), getWarehouses()]);
  const manage = writeAccess(user, P.SalesManage);
  const post = writeAccess(user, P.SalesPost);
  return (
    <Card>
      <SalesDocumentForm
        mode="invoice"
        customers={customers}
        warehouses={warehouses}
        initial={{ customerId: param(sp, "customerId") }}
        canPost={post.allowed}
        postDisabledReason="Your role can save drafts; someone with “Post sales” must post them."
        disabledReason={manage.allowed ? undefined : manage.reason}
      />
    </Card>
  );
}
