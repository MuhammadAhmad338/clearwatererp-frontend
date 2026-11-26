import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleEditor } from "@/components/erp/role-editor";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";

export const metadata: Metadata = { title: "New role" };

export default function NewRolePage() {
  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="New role" back={{ href: "/roles", label: "Roles" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const user = await getAppUser();
  if (!can(user, P.RolesView)) return <NoAccess what="roles" />;
  const all = await erpFetch<string[]>("/api/roles/permissions");
  const write = writeAccess(user, P.RolesManage);
  return (
    <Card>
      <RoleEditor allPermissions={all} readOnly={write.allowed ? undefined : write.reason} />
    </Card>
  );
}
