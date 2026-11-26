import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";
import { Badge, Card, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import type { RoleDto } from "@/lib/types";

export const metadata: Metadata = { title: "Roles" };

export default function RolesPage() {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Roles />
    </Suspense>
  );
}

async function Roles() {
  const user = await getAppUser();
  if (!can(user, P.RolesView)) return <NoAccess what="roles" />;
  const roles = await erpFetch<RoleDto[]>("/api/roles");
  const write = writeAccess(user, P.RolesManage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles"
        description="A role is a set of permissions. Every user has one role."
        actions={
          write.allowed ? (
            <Link href="/roles/new" className={buttonClass()}>
              <PlusIcon className="size-4" /> New role
            </Link>
          ) : (
            <span className={buttonClass()} aria-disabled title={write.reason} style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <PlusIcon className="size-4" /> New role
            </span>
          )
        }
      />
      <Card bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>Role</Th>
              <Th align="right">Permissions</Th>
              <Th align="right">Users</Th>
              <Th><span className="sr-only">Actions</span></Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {roles.map((r) => (
              <tr key={r.id}>
                <Td>
                  <Link href={`/roles/${r.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {r.name}
                  </Link>{" "}
                  {r.isSystem && <Badge tone="blue">System</Badge>}
                  {r.description && <p className="text-xs text-slate-500">{r.description}</p>}
                </Td>
                <Td align="right">{r.isSystem ? "All" : r.permissions.length}</Td>
                <Td align="right">{r.userCount}</Td>
                <Td align="right">
                  <Link href={`/roles/${r.id}`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                    {r.isSystem || !write.allowed ? "View" : "Edit"}
                  </Link>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
