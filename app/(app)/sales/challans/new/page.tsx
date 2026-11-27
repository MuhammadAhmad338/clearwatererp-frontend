import type { Metadata } from "next";
import { Suspense } from "react";
import { ChallanForm } from "@/components/erp/sales/challan-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { can, P, writeAccess } from "@/lib/permissions";
import { getCustomerOptions, getWarehouses } from "@/lib/sales";

export const metadata: Metadata = { title: "New delivery challan" };

export default function NewChallanPage() {
  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="New delivery challan"
        description="For goods sent without a sales order. To dispatch an order, open it and choose “Dispatch goods”."
        back={{ href: "/sales/challans", label: "Delivery challans" }}
      />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="delivery challans" />;
  const [customers, warehouses] = await Promise.all([getCustomerOptions(), getWarehouses()]);
  const manage = writeAccess(user, P.SalesManage);
  const dispatch = writeAccess(user, P.SalesDispatch);
  return (
    <Card>
      <ChallanForm
        customers={customers}
        warehouses={warehouses}
        canPost={dispatch.allowed}
        postDisabledReason="Your role can save drafts; someone with “Dispatch goods” must post them."
        disabledReason={manage.allowed ? undefined : manage.reason}
      />
    </Card>
  );
}
