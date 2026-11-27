import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  cancelProduction,
  completeProduction,
  issueMaterial,
  recordOutput,
  releaseProduction,
  returnMaterial,
} from "@/app/actions/manufacturing";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { ProductionStatusBadge } from "@/components/erp/sales/badges";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field } from "@/components/ui/form";
import { Badge, Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty, humanize } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import type { ProductionEntryType, ProductionOrder, ProductionOrderLine } from "@/lib/types";

export const metadata: Metadata = { title: "Production order" };

const qtyInput =
  "block w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right text-sm tabular-nums shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

const entryTones: Record<ProductionEntryType, "blue" | "green" | "amber" | "red"> = {
  Issue: "blue",
  Return: "amber",
  Output: "green",
  WriteOff: "red",
};

export default function ProductionOrderPage({ params }: PageProps<"/manufacturing/orders/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

/** Per-component quantity inputs for the issue / return dialogs (named qty_<lineId>). */
function MaterialTable({
  lines,
  column,
  value,
  max,
}: {
  lines: ProductionOrderLine[];
  column: string;
  value: (l: ProductionOrderLine) => number;
  max?: (l: ProductionOrderLine) => number;
}) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <th className="pb-2">Component</th>
          <th className="pb-2 text-right">{column}</th>
          <th className="pb-2 pl-3 text-right">Quantity</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {lines.map((l) => (
          <tr key={l.id}>
            <td className="py-2">
              <p className="font-medium text-slate-900">{l.name}</p>
              <p className="font-mono text-xs text-slate-500">{l.sku}</p>
            </td>
            <td className="py-2 text-right tabular-nums text-slate-600">
              {formatQty(value(l))} {l.unit}
            </td>
            <td className="py-2 pl-3">
              <input
                name={`qty_${l.id}`}
                type="number"
                min="0"
                max={max?.(l)}
                step="any"
                defaultValue={value(l) > 0 ? value(l) : ""}
                placeholder="0"
                aria-label={`Quantity of ${l.name}`}
                className={`${qtyInput} ml-auto`}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

async function Content({ params }: { params: PageProps<"/manufacturing/orders/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="production orders" />;

  const order = await erpGetOr404<ProductionOrder>(`/api/manufacturing/orders/${encodeURIComponent(id)}`);
  const manage = writeAccess(user, P.ManufacturingManage);
  const produce = writeAccess(user, P.ManufacturingProduce);
  const guard = { disabled: !produce.allowed, disabledReason: produce.reason };
  const s = order.status;
  const running = s === "Released" || s === "InProgress";
  const inWip = order.lines.filter((l) => l.inWip > 0);
  const leftoverValue = order.lines.reduce((sum, l) => sum + (l.inWip > 0 ? l.issuedValue - l.returnedValue - l.consumedValue - l.writtenOffValue : 0), 0);
  const overWastage = order.lines.filter((l) => l.overWastage);

  return (
    <>
      <PageHeader
        back={{ href: "/manufacturing/orders", label: "Production orders" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{order.number}</span>
            <ProductionStatusBadge status={s} />
          </span>
        }
        description={
          <>
            {formatQty(order.plannedQuantity)} {order.unit} of{" "}
            <Link href={`/products/${order.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {order.productName}
            </Link>
            {order.bomCode && (
              <>
                {" "}
                · BOM{" "}
                <Link href={`/manufacturing/boms/${order.billOfMaterialsId}`} className="font-mono text-brand-600 hover:text-brand-700">
                  {order.bomCode}
                </Link>
              </>
            )}
            {order.salesOrderId && (
              <>
                {" "}
                · For{" "}
                <Link href={`/sales/orders/${order.salesOrderId}`} className="font-mono text-brand-600 hover:text-brand-700">
                  {order.salesOrderNumber}
                </Link>
              </>
            )}
          </>
        }
        actions={
          <>
            {s === "Draft" &&
              (manage.allowed ? (
                <Link href={`/manufacturing/orders/${order.id}/edit`} className={buttonClass("secondary")}>
                  Edit
                </Link>
              ) : (
                <span className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`} title={manage.reason}>
                  Edit
                </span>
              ))}
            {(s === "Draft" || (running && order.producedQuantity === 0)) && (
              <ConfirmAction
                action={cancelProduction}
                fields={{ id: order.id }}
                label="Cancel"
                confirmText={
                  inWip.length > 0
                    ? `${order.number} still has material on the factory floor. Return it to the store first, then cancel.`
                    : `Cancel ${order.number}?`
                }
                disabled={!manage.allowed || inWip.length > 0}
                disabledReason={inWip.length > 0 ? "Return the material on the factory floor first." : manage.reason}
              />
            )}
            {s === "Draft" && (
              <ConfirmAction
                action={releaseProduction}
                fields={{ id: order.id }}
                label="Release to factory"
                variant="primary"
                confirmText={`Release ${order.number}? Material can then be issued to the factory floor. It can no longer be edited.`}
                disabled={!manage.allowed}
                disabledReason={manage.reason}
              />
            )}
            {running && (
              <>
                {inWip.length > 0 && (
                  <FormDialog
                    trigger="Return material"
                    variant="secondary"
                    title="Return unused material to the store"
                    description={`From ${order.wipWarehouseName} back to ${order.rawMaterialWarehouseName}. Return good leftovers before completing, or they're counted as wastage.`}
                    action={returnMaterial}
                    submitLabel="Return"
                    wide
                    {...guard}
                  >
                    <input type="hidden" name="id" value={order.id} />
                    <MaterialTable lines={inWip} column="On the floor" value={() => 0} max={(l) => l.inWip} />
                    <Field label="Note" name="note" maxLength={500} placeholder="Optional" />
                  </FormDialog>
                )}
                <FormDialog
                  trigger="Issue material"
                  variant="secondary"
                  title="Issue material to the factory floor"
                  description={`From ${order.rawMaterialWarehouseName} to ${order.wipWarehouseName}. Prefilled with what's still needed (BOM + expected wastage); issue more if the cutting needs it.`}
                  action={issueMaterial}
                  submitLabel="Issue"
                  wide
                  {...guard}
                >
                  <input type="hidden" name="id" value={order.id} />
                  <MaterialTable lines={order.lines} column="Still needed" value={(l) => l.stillToIssue} />
                  <Field label="Note" name="note" maxLength={500} placeholder="Optional" />
                </FormDialog>
                {order.remainingQuantity > 0 && (
                  <FormDialog
                    trigger="Receive output"
                    title={`Receive finished ${order.productName}`}
                    description={`Into ${order.finishedGoodsWarehouseName}. Components are used up from the factory floor at BOM quantity + expected wastage.`}
                    action={recordOutput}
                    submitLabel="Receive"
                    {...guard}
                  >
                    <input type="hidden" name="id" value={order.id} />
                    <Field
                      label={`Quantity (${order.unit})`}
                      name="quantity"
                      type="number"
                      min="0"
                      max={order.remainingQuantity}
                      step="any"
                      defaultValue={order.remainingQuantity}
                      hint={`${formatQty(order.remainingQuantity)} left to produce. Partial batches are fine.`}
                      required
                      autoFocus
                    />
                    <Field label="Note" name="note" maxLength={500} placeholder="Optional" />
                  </FormDialog>
                )}
                {order.producedQuantity > 0 && (
                  <ConfirmAction
                    action={completeProduction}
                    fields={{ id: order.id }}
                    label="Complete"
                    variant="primary"
                    confirmText={
                      inWip.length > 0
                        ? `Complete ${order.number}? ${inWip.length} component${inWip.length === 1 ? " is" : "s are"} still on the factory floor (${formatMoney(
                            leftoverValue,
                          )}). It will be written off as wastage. Return good leftovers first.`
                        : `Complete ${order.number}? Nothing is left on the factory floor.`
                    }
                    {...guard}
                  />
                )}
              </>
            )}
          </>
        }
      />

      {s === "Draft" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-700">
          Planned. Release it when the factory is ready, then issue material.
        </div>
      )}
      {s === "Completed" && overWastage.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          More was lost than the BOM allows on {overWastage.map((l) => l.name).join(", ")}: {formatMoney(order.wastageCost)} written off as
          wastage.
        </div>
      )}

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Produced", value: `${formatQty(order.producedQuantity)} / ${formatQty(order.plannedQuantity)} ${order.unit}` },
          { label: "Cost per unit", value: order.unitCost === null ? "—" : formatMoney(order.unitCost), hint: "material + labour + overhead" },
          { label: "Finished goods value", value: formatMoney(order.outputValue) },
          {
            label: "Wastage written off",
            value: formatMoney(order.wastageCost),
            tone: order.wastageCost > 0 ? "text-red-600" : undefined,
          },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{x.label}</dt>
            <dd className={`mt-1.5 text-lg font-semibold ${x.tone ?? ""}`}>{x.value}</dd>
            {x.hint && <dd className="text-xs text-slate-400">{x.hint}</dd>}
          </div>
        ))}
      </dl>

      <Card
        title="Components"
        description={`${order.rawMaterialWarehouseName} → ${order.wipWarehouseName} → ${order.finishedGoodsWarehouseName}`}
        bodyClassName=""
      >
        <Table>
          <thead>
            <tr>
              <Th>Component</Th>
              <Th align="right">Per unit</Th>
              <Th align="right">Planned</Th>
              <Th align="right">Issued</Th>
              <Th align="right">Returned</Th>
              <Th align="right">Used</Th>
              <Th align="right">On floor</Th>
              <Th align="right">Wastage</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.lines.map((l) => (
              <tr key={l.id}>
                <Td>
                  <Link href={`/products/${l.componentId}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {l.name}
                  </Link>
                  <p className="font-mono text-xs text-slate-500">{l.sku}</p>
                </Td>
                <Td align="right">
                  {formatQty(l.quantityPerUnit)} {l.unit}
                  {l.wastagePercent > 0 && <span className="block text-xs text-slate-400">+{l.wastagePercent}% wastage</span>}
                </Td>
                <Td align="right">{formatQty(l.plannedQuantity)}</Td>
                <Td align="right">
                  {formatQty(l.issuedQuantity)}
                  {running && l.stillToIssue > 0 && <span className="block text-xs text-amber-700">{formatQty(l.stillToIssue)} to issue</span>}
                </Td>
                <Td align="right" className={l.returnedQuantity > 0 ? "" : "text-slate-400"}>
                  {formatQty(l.returnedQuantity)}
                </Td>
                <Td align="right">
                  {formatQty(l.actualUsed)}
                  {l.writtenOffQuantity > 0 && <span className="block text-xs text-red-600">{formatQty(l.writtenOffQuantity)} written off</span>}
                </Td>
                <Td align="right" className={l.inWip > 0 ? "font-medium" : "text-slate-400"}>
                  {formatQty(l.inWip)}
                </Td>
                <Td align="right">
                  {l.actualWastagePercent === null ? (
                    <span className="text-slate-400">—</span>
                  ) : (
                    <>
                      <span className={l.overWastage ? "font-semibold text-red-600" : ""}>{l.actualWastagePercent}%</span>
                      <span className="block text-xs text-slate-400">allowed {l.wastagePercent}%</span>
                    </>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Wastage = used beyond the BOM quantity for what was produced. Material used: {formatMoney(order.materialCost)} · Labour{" "}
          {formatMoney(order.labourCost)} · Overhead {formatMoney(order.overheadCost)}.
        </p>
      </Card>

      <Card title="History" bodyClassName="">
        {order.entries.length === 0 ? (
          <EmptyState title="Nothing yet" description={running ? "Issue material to start." : undefined} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>What</Th>
                <Th>Details</Th>
                <Th align="right">Value</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.entries.map((e) => (
                <tr key={e.id} className="align-top">
                  <Td className="text-slate-600">
                    <p>{formatDate(e.entryDate)}</p>
                    <p className="text-xs text-slate-400">
                      {formatDateTime(e.createdAt)}
                      {e.createdBy && ` · ${e.createdBy}`}
                    </p>
                  </Td>
                  <Td>
                    <Badge tone={entryTones[e.type]}>{e.type === "WriteOff" ? "Wastage written off" : humanize(e.type)}</Badge>
                    {e.type === "Output" && (
                      <p className="mt-1 font-medium">
                        {formatQty(e.outputQuantity)} {order.unit}
                      </p>
                    )}
                  </Td>
                  <Td className="text-xs text-slate-600">
                    {e.lines.map((l) => (
                      <p key={l.componentId}>
                        {l.name}: {formatQty(l.quantity)}
                      </p>
                    ))}
                    {e.note && <p className="mt-1 italic text-slate-500">{e.note}</p>}
                  </Td>
                  <Td align="right" className="font-medium">
                    {formatMoney(e.value)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Created {formatDateTime(order.createdAt)}
          {order.createdBy && ` by ${order.createdBy}`} · Started {formatDate(order.startDate)}
          {order.dueDate && ` · Due ${formatDate(order.dueDate)}`}
          {order.completedAt && ` · Completed ${formatDateTime(order.completedAt)}`}
        </p>
      </Card>
    </>
  );
}
