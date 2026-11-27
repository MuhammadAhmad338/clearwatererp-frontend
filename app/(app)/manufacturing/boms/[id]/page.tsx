import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteBom } from "@/app/actions/manufacturing";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { ConfirmAction } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Badge, Card, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatMoney, formatQty } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import type { Bom } from "@/lib/types";

export const metadata: Metadata = { title: "Bill of materials" };

export default function BomPage({ params }: PageProps<"/manufacturing/boms/[id]">) {
  return (
    <div className="max-w-6xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/manufacturing/boms/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="bills of materials" />;
  const bom = await erpGetOr404<Bom>(`/api/manufacturing/boms/${encodeURIComponent(id)}`);
  const manage = writeAccess(user, P.ManufacturingManage);
  const plan = bom.isActive && manage.allowed;

  return (
    <>
      <PageHeader
        back={{ href: "/manufacturing/boms", label: "Bills of materials" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {bom.name}
            {bom.isDefault && <Badge tone="blue">Default</Badge>}
            {!bom.isActive && <Badge tone="gray">Inactive</Badge>}
          </span>
        }
        description={
          <>
            <span className="font-mono">{bom.code}</span> · Makes {formatQty(bom.outputQuantity)} {bom.unit} of{" "}
            <Link href={`/products/${bom.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {bom.productName}
            </Link>
          </>
        }
        actions={
          <>
            <ConfirmAction
              action={deleteBom}
              fields={{ id: bom.id }}
              label="Delete"
              confirmText={`Delete ${bom.code}? Only possible if no production order used it; otherwise deactivate it.`}
              disabled={!manage.allowed}
              disabledReason={manage.reason}
            />
            {manage.allowed ? (
              <Link href={`/manufacturing/boms/${bom.id}/edit`} className={buttonClass("secondary")}>
                Edit
              </Link>
            ) : (
              <span className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`} title={manage.reason}>
                Edit
              </span>
            )}
            {plan && (
              <Link href={`/manufacturing/orders/new?bomId=${bom.id}`} className={buttonClass()}>
                Plan production
              </Link>
            )}
          </>
        }
      />

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Material / unit", value: formatMoney(bom.estimatedMaterialCostPerUnit), hint: "incl. expected wastage" },
          { label: "Labour + overhead / unit", value: formatMoney(bom.labourCostPerUnit + bom.overheadCostPerUnit) },
          { label: "Estimated unit cost", value: formatMoney(bom.estimatedUnitCost) },
          {
            label: "Margin per unit",
            value: formatMoney(bom.estimatedMarginPerUnit),
            hint: `at sale price ${formatMoney(bom.productSalePrice)}`,
            tone: bom.estimatedMarginPerUnit < 0 ? "text-red-600" : "text-emerald-700",
          },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className={`mt-1.5 text-lg font-semibold ${x.tone ?? ""}`}>{x.value}</dd>
            {x.hint && <dd className="text-xs text-slate-400">{x.hint}</dd>}
          </div>
        ))}
      </dl>

      <Card title="Components" description="Costs use each component's current average cost." bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>#</Th>
              <Th>Component</Th>
              <Th align="right">Quantity</Th>
              <Th align="right">Wastage</Th>
              <Th align="right">With wastage</Th>
              <Th align="right">Unit cost</Th>
              <Th align="right">Cost</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bom.lines.map((l) => (
              <tr key={l.id}>
                <Td className="text-slate-500">{l.lineNumber}</Td>
                <Td>
                  <Link href={`/products/${l.componentId}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {l.name}
                  </Link>
                  <p className="font-mono text-xs text-slate-500">{l.sku}</p>
                  {l.notes && <p className="text-xs text-slate-500">{l.notes}</p>}
                </Td>
                <Td align="right">
                  {formatQty(l.quantity)} {l.unit}
                </Td>
                <Td align="right">{l.wastagePercent ? `${l.wastagePercent}%` : "—"}</Td>
                <Td align="right">{formatQty(l.quantityWithWastage)}</Td>
                <Td align="right">{formatMoney(l.unitCost)}</Td>
                <Td align="right" className="font-medium">
                  {formatMoney(l.estimatedCost)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        {bom.notes && <p className="whitespace-pre-line border-t border-slate-100 px-5 py-4 text-sm text-slate-600">{bom.notes}</p>}
      </Card>
    </>
  );
}
