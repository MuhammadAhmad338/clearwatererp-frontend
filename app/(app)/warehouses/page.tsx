import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteWarehouse, saveWarehouse } from "@/app/actions/erp";
import { PlusIcon } from "@/components/icons";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { CheckboxField, Field, TextareaField } from "@/components/ui/form";
import { Badge, Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import type { WarehouseDto } from "@/lib/types";

export const metadata: Metadata = { title: "Warehouses" };

export default function WarehousesPage() {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Warehouses />
    </Suspense>
  );
}

function WarehouseFields({ w }: { w?: WarehouseDto }) {
  return (
    <>
      {w && <input type="hidden" name="id" value={w.id} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Code" name="code" defaultValue={w?.code} maxLength={20} placeholder="MAIN" required />
        <Field label="Name" name="name" defaultValue={w?.name} maxLength={100} className="sm:col-span-2" required />
      </div>
      <TextareaField label="Address" name="address" defaultValue={w?.address ?? ""} maxLength={500} rows={2} />
      <CheckboxField label="Default warehouse" name="isDefault" defaultChecked={w?.isDefault} hint="Pre-selected in stock forms. Only one can be the default." />
      {w && <CheckboxField label="Active" name="isActive" defaultChecked={w.isActive} hint="Inactive warehouses can't receive new stock." />}
    </>
  );
}

async function Warehouses() {
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="warehouses" />;
  const warehouses = await erpFetch<WarehouseDto[]>("/api/warehouses?includeInactive=true");
  const write = writeAccess(user, P.InventoryManage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warehouses"
        description="Places where you keep stock. Your plan limits how many you can have."
        actions={
          <FormDialog
            trigger={<><PlusIcon className="size-4" /> New warehouse</>}
            title="New warehouse"
            action={saveWarehouse}
            submitLabel="Create warehouse"
            disabled={!write.allowed}
            disabledReason={write.reason}
          >
            <WarehouseFields />
          </FormDialog>
        }
      />
      <Card bodyClassName="">
        {warehouses.length === 0 ? (
          <EmptyState title="No warehouses yet" description="Add the place where you keep your stock." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Name</Th>
                <Th>Address</Th>
                <Th>Status</Th>
                <Th><span className="sr-only">Actions</span></Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {warehouses.map((w) => (
                <tr key={w.id}>
                  <Td className="font-mono text-xs font-semibold">{w.code}</Td>
                  <Td>
                    <Link href={`/stock?warehouseId=${w.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {w.name}
                    </Link>
                  </Td>
                  <Td className="max-w-xs text-slate-600">{w.address ?? "—"}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {w.isDefault && <Badge tone="blue">Default</Badge>}
                      {w.isActive ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}
                    </div>
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-2">
                      <FormDialog
                        trigger="Edit"
                        variant="ghost"
                        size="sm"
                        title={`Edit ${w.name}`}
                        action={saveWarehouse}
                        disabled={!write.allowed}
                        disabledReason={write.reason}
                      >
                        <WarehouseFields w={w} />
                      </FormDialog>
                      <ConfirmAction
                        action={deleteWarehouse}
                        fields={{ id: w.id }}
                        label="Delete"
                        size="sm"
                        confirmText={`Delete warehouse ${w.name}? This only works if it has never held stock.`}
                        disabled={!write.allowed}
                        disabledReason={write.reason}
                      />
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
