import { saveRole } from "@/app/actions/erp";
import { ActionForm } from "@/components/ui/action-form";
import { Field, TextareaField } from "@/components/ui/form";
import { PERMISSION_GROUPS } from "@/lib/permissions";
import type { RoleDto } from "@/lib/types";

/** Create/edit form for a role, with permissions grouped by module. */
export function RoleEditor({ role, allPermissions, readOnly }: { role?: RoleDto; allPermissions: string[]; readOnly?: string }) {
  const granted = new Set(role?.isSystem ? allPermissions : (role?.permissions ?? []));
  const known = new Set(PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.key)));
  // Keys the API added later that this screen doesn't label yet still get a checkbox.
  const groups = [
    ...PERMISSION_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => allPermissions.includes(i.key)) })),
    { module: "Other", items: allPermissions.filter((k) => !known.has(k)).map((k) => ({ key: k, label: k, hint: undefined })) },
  ].filter((g) => g.items.length > 0);

  const disabled = !!readOnly;

  return (
    <ActionForm action={saveRole} submitLabel={role ? "Save role" : "Create role"} disabled={disabled} className="space-y-6">
      {role && <input type="hidden" name="id" value={role.id} />}
      {readOnly && <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{readOnly}</p>}
      <fieldset disabled={disabled} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Role name" name="name" defaultValue={role?.name} maxLength={100} placeholder="e.g. Storekeeper" required />
        <TextareaField label="Description" name="description" defaultValue={role?.description ?? ""} rows={1} maxLength={500} />
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-900">Permissions</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {groups.map((g) => (
            <div key={g.module} className="rounded-lg border border-slate-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{g.module}</p>
              <ul className="mt-2 space-y-2.5">
                {g.items.map((item) => (
                  <li key={item.key}>
                    <label className="flex items-start gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        name="permissions"
                        value={item.key}
                        defaultChecked={granted.has(item.key)}
                        className="mt-0.5 size-4 accent-brand-600"
                      />
                      <span>
                        <span className="font-medium text-slate-800">{item.label}</span>
                        {item.hint && <span className="block text-xs text-slate-500">{item.hint}</span>}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      </fieldset>
    </ActionForm>
  );
}
