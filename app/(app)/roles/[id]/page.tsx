import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteRole } from "@/app/actions/erp";
import { RoleEditor } from "@/components/erp/role-editor";
import { ConfirmAction } from "@/components/ui/action-form";
import { Badge, Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404 } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import type { RoleDto } from "@/lib/types";

export const metadata: Metadata = { title: "Role" };

export default function RolePage({ params }: PageProps<"/roles/[id]">) {
  return (
    <div className="max-w-4xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/roles/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.RolesView)) return <NoAccess what="roles" />;
  const [role, all] = await Promise.all([
    erpGetOr404<RoleDto>(`/api/roles/${encodeURIComponent(id)}`),
    erpFetch<string[]>("/api/roles/permissions"),
  ]);
  const write = writeAccess(user, P.RolesManage);
  const readOnly = role.isSystem
    ? "The Owner role always has every permission and can't be changed."
    : write.allowed
      ? undefined
      : write.reason;

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            {role.name} {role.isSystem && <Badge tone="blue">System</Badge>}
          </span>
        }
        description={`${role.userCount} user${role.userCount === 1 ? "" : "s"} with this role.`}
        back={{ href: "/roles", label: "Roles" }}
        actions={
          !role.isSystem && (
            <ConfirmAction
              action={deleteRole}
              fields={{ id: role.id }}
              label="Delete role"
              confirmText={`Delete the ${role.name} role?`}
              disabled={!write.allowed || role.userCount > 0}
              disabledReason={role.userCount > 0 ? "Move its users to another role first." : write.reason}
            />
          )
        }
      />
      <Card>
        <RoleEditor role={role} allPermissions={all} readOnly={readOnly} />
      </Card>
    </>
  );
}
