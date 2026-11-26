import type { Metadata } from "next";
import { Suspense } from "react";
import { PurchaseDocumentForm } from "@/components/erp/purchasing/purchase-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { can, P, writeAccess } from "@/lib/permissions";
import { getSupplierOptions, getWarehouses } from "@/lib/purchasing";
import { param } from "@/lib/search-params";

export const metadata: Metadata = { title: "New bill" };

export default function NewBillPage({ searchParams }: PageProps<"/purchases/bills/new">) {
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title="New bill"
        description="Enter a supplier's invoice. To receive against a purchase order, open the order and use “Receive goods”."
        back={{ href: "/purchases/bills", label: "Bills" }}
      />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/purchases/bills/new">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="bills" />;
  const [suppliers, warehouses] = await Promise.all([getSupplierOptions(), getWarehouses()]);
  const manage = writeAccess(user, P.PurchasesManage);
  const post = writeAccess(user, P.PurchasesPost);
  return (
    <Card>
      <PurchaseDocumentForm
        mode="bill"
        suppliers={suppliers}
        warehouses={warehouses}
        initial={{ supplierId: param(sp, "supplierId") }}
        canPost={post.allowed}
        postDisabledReason="Your role can save drafts; someone with “Post purchases” must post them."
        disabledReason={manage.allowed ? undefined : manage.reason}
      />
    </Card>
  );
}
