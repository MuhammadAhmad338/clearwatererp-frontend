import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteCategory, deleteUnit, saveCategory, saveUnit } from "@/app/actions/erp";
import { PlusIcon } from "@/components/icons";
import { ConfirmAction, FormDialog } from "@/components/ui/action-form";
import { CheckboxField, Field, TextareaField } from "@/components/ui/form";
import { Badge, Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import type { CategoryDto, UnitDto } from "@/lib/types";

export const metadata: Metadata = { title: "Categories & units" };

export default function CatalogPage() {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Catalog />
    </Suspense>
  );
}

function CategoryFields({ c }: { c?: CategoryDto }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label="Name" name="name" defaultValue={c?.name} maxLength={100} required />
      <TextareaField label="Description" name="description" defaultValue={c?.description ?? ""} rows={2} maxLength={500} />
    </>
  );
}

function UnitFields({ u }: { u?: UnitDto }) {
  return (
    <>
      {u && <input type="hidden" name="id" value={u.id} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Name" name="name" defaultValue={u?.name} placeholder="Kilogram" className="sm:col-span-2" required />
        <Field label="Symbol" name="symbol" defaultValue={u?.symbol} placeholder="kg" required />
      </div>
      <CheckboxField label="Allows decimals" name="allowsDecimals" defaultChecked={u?.allowsDecimals} hint="e.g. 1.5 kg. Leave off for countable items like pieces or boxes." />
    </>
  );
}

async function Catalog() {
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="categories and units" />;
  const [categories, units] = await Promise.all([erpFetch<CategoryDto[]>("/api/categories"), erpFetch<UnitDto[]>("/api/units")]);
  const write = writeAccess(user, P.InventoryManage);
  const dialog = { disabled: !write.allowed, disabledReason: write.reason };

  return (
    <div className="space-y-6">
      <PageHeader title="Categories & units" description="How products are grouped and measured." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Categories"
          bodyClassName=""
          actions={
            <FormDialog trigger={<><PlusIcon className="size-4" /> Add</>} size="sm" title="New category" action={saveCategory} {...dialog}>
              <CategoryFields />
            </FormDialog>
          }
        >
          {categories.length === 0 ? (
            <EmptyState title="No categories" description="Group products, e.g. Beverages, Hardware." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th align="right">Products</Th>
                  <Th><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <Td>
                      <p className="font-medium">{c.name}</p>
                      {c.description && <p className="text-xs text-slate-500">{c.description}</p>}
                    </Td>
                    <Td align="right">
                      <Link href={`/products?categoryId=${c.id}`} className="text-brand-600 hover:text-brand-700">
                        {c.productCount}
                      </Link>
                    </Td>
                    <Td align="right">
                      <div className="flex justify-end gap-1">
                        <FormDialog trigger="Edit" variant="ghost" size="sm" title={`Edit ${c.name}`} action={saveCategory} {...dialog}>
                          <CategoryFields c={c} />
                        </FormDialog>
                        <ConfirmAction
                          action={deleteCategory}
                          fields={{ id: c.id }}
                          label="Delete"
                          size="sm"
                          confirmText={`Delete category ${c.name}?`}
                          {...dialog}
                        />
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card
          title="Units of measure"
          bodyClassName=""
          actions={
            <FormDialog trigger={<><PlusIcon className="size-4" /> Add</>} size="sm" title="New unit" action={saveUnit} {...dialog}>
              <UnitFields />
            </FormDialog>
          }
        >
          {units.length === 0 ? (
            <EmptyState title="No units" description="e.g. Piece (pcs), Kilogram (kg)." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Unit</Th>
                  <Th>Decimals</Th>
                  <Th align="right">Products</Th>
                  <Th><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {units.map((u) => (
                  <tr key={u.id}>
                    <Td>
                      <span className="font-medium">{u.name}</span> <span className="text-slate-500">({u.symbol})</span>
                    </Td>
                    <Td>{u.allowsDecimals ? <Badge tone="blue">Yes</Badge> : <Badge>No</Badge>}</Td>
                    <Td align="right">{u.productCount}</Td>
                    <Td align="right">
                      <div className="flex justify-end gap-1">
                        <FormDialog trigger="Edit" variant="ghost" size="sm" title={`Edit ${u.name}`} action={saveUnit} {...dialog}>
                          <UnitFields u={u} />
                        </FormDialog>
                        <ConfirmAction
                          action={deleteUnit}
                          fields={{ id: u.id }}
                          label="Delete"
                          size="sm"
                          confirmText={`Delete unit ${u.name}? Units used by products can't be deleted.`}
                          {...dialog}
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
    </div>
  );
}
