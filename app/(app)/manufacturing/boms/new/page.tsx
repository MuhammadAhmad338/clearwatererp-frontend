import type { Metadata } from "next";
import { Suspense } from "react";
import { BomForm } from "@/components/erp/manufacturing/bom-form";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";

export const metadata: Metadata = { title: "New bill of materials" };

export default function NewBomPage() {
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="New bill of materials" back={{ href: "/manufacturing/boms", label: "Bills of materials" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="bills of materials" />;
  const write = writeAccess(user, P.ManufacturingManage);
  return (
    <Card>
      <BomForm disabledReason={write.allowed ? undefined : write.reason} />
    </Card>
  );
}
