import type { Metadata } from "next";
import { Suspense } from "react";
import { BomForm } from "@/components/erp/manufacturing/bom-form";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import type { Bom, ProductDto } from "@/lib/types";

export const metadata: Metadata = { title: "Edit bill of materials" };

export default function EditBomPage({ params }: PageProps<"/manufacturing/boms/[id]/edit">) {
  return (
    <div className="max-w-6xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/manufacturing/boms/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="bills of materials" />;
  const bom = await erpGetOr404<Bom>(`/api/manufacturing/boms/${encodeURIComponent(id)}`);
  const product = await erpFetch<ProductDto>(`/api/products/${bom.productId}`);
  const write = writeAccess(user, P.ManufacturingManage);

  return (
    <>
      <PageHeader
        title={`Edit ${bom.code}`}
        description="Production orders already created keep their own copy of the components."
        back={{ href: `/manufacturing/boms/${bom.id}`, label: bom.name }}
      />
      <Card>
        <BomForm
          id={bom.id}
          initial={{
            code: bom.code,
            name: bom.name,
            product: {
              id: product.id,
              sku: product.sku,
              name: product.name,
              unitSymbol: product.unitSymbol,
              onHand: product.onHand,
              type: product.type,
              costPrice: product.costPrice,
              salePrice: product.salePrice,
            },
            outputQuantity: bom.outputQuantity,
            labourCostPerUnit: bom.labourCostPerUnit,
            overheadCostPerUnit: bom.overheadCostPerUnit,
            isDefault: bom.isDefault,
            isActive: bom.isActive,
            notes: bom.notes,
            lines: bom.lines.map((l) => ({
              componentId: l.componentId,
              sku: l.sku,
              name: l.name,
              unit: l.unit,
              quantity: l.quantity,
              wastagePercent: l.wastagePercent,
              unitCost: l.unitCost,
              notes: l.notes,
            })),
          }}
          disabledReason={write.allowed ? undefined : write.reason}
        />
      </Card>
    </>
  );
}
