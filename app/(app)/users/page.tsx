import type { Metadata } from "next";
import { Suspense } from "react";
import { createUser, updateUser } from "@/app/actions/erp";
import { PlusIcon } from "@/components/icons";
import { FormDialog } from "@/components/ui/action-form";
import { CheckboxField, Field, SelectField } from "@/components/ui/form";
import { Badge, Card, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser, getSubscription } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { formatDateTime } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import type { RoleDto, UserDto } from "@/lib/types";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Users />
    </Suspense>
  );
}

async function Users() {
  const me = await getAppUser();
  if (!can(me, P.UsersView)) return <NoAccess what="users" />;

  const canSeeRoles = can(me, P.RolesView);
  const [users, roles, subscription] = await Promise.all([
    erpFetch<UserDto[]>("/api/users"),
    canSeeRoles ? erpFetch<RoleDto[]>("/api/roles") : Promise.resolve([] as RoleDto[]),
    getSubscription(),
  ]);
  const usage = subscription.usage.find((u) => u.resource === "Users");
  const atLimit = usage?.limit != null && usage.used >= usage.limit;

  const write = writeAccess(me, P.UsersManage);
  // Picking a role needs the role list (roles.view).
  const roleOptions = roles.map((r) => ({ value: r.id, label: r.name }));
  const createBlocked = !write.allowed || !canSeeRoles || atLimit;
  const createReason = !write.allowed
    ? write.reason
    : !canSeeRoles
      ? "Viewing roles is needed to assign one."
      : `Your ${subscription.plan} plan allows ${usage?.limit} active users. Upgrade to add more.`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description={
          usage && (
            <>
              People who can sign in to your company.{" "}
              <span className={atLimit ? "font-medium text-red-600" : ""}>
                {usage.used} of {usage.limit ?? "unlimited"} active users on your {subscription.plan} plan.
              </span>
            </>
          )
        }
        actions={
          <FormDialog
            trigger={<><PlusIcon className="size-4" /> Add user</>}
            title="Add user"
            description="They sign in with this email and password. Share the password with them securely."
            action={createUser}
            submitLabel="Add user"
            disabled={createBlocked}
            disabledReason={createReason}
          >
            <Field label="Full name" name="fullName" maxLength={200} required />
            <Field label="Email" name="email" type="email" maxLength={256} required />
            <Field label="Password" name="password" type="password" autoComplete="new-password" hint="8–72 characters with a letter and a number." required />
            <SelectField label="Role" name="roleId" options={roleOptions} placeholder="Choose a role…" required />
          </FormDialog>
        }
      />

      <Card bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>User</Th>
              <Th>Role</Th>
              <Th>Last sign-in</Th>
              <Th>Status</Th>
              <Th><span className="sr-only">Actions</span></Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <Td>
                  <p className="font-medium text-slate-900">
                    {u.fullName} {u.id === me.userId && <span className="text-xs font-normal text-slate-500">(you)</span>}
                  </p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </Td>
                <Td>{u.roleName}</Td>
                <Td className="text-slate-600">{formatDateTime(u.lastLoginAt)}</Td>
                <Td>{u.isActive ? <Badge tone="green">Active</Badge> : <Badge>Disabled</Badge>}</Td>
                <Td align="right">
                  <FormDialog
                    trigger="Edit"
                    variant="ghost"
                    size="sm"
                    title={`Edit ${u.fullName}`}
                    action={updateUser}
                    disabled={!write.allowed || !canSeeRoles}
                    disabledReason={write.reason ?? "Viewing roles is needed to change a role."}
                  >
                    <input type="hidden" name="id" value={u.id} />
                    <Field label="Full name" name="fullName" defaultValue={u.fullName} maxLength={200} required />
                    <SelectField label="Role" name="roleId" defaultValue={u.roleId} options={roleOptions} />
                    <CheckboxField
                      label="Active"
                      name="isActive"
                      defaultChecked={u.isActive}
                      disabled={u.id === me.userId}
                      hint={u.id === me.userId ? "You can't disable your own account." : "Disabled users can't sign in. Their history is kept."}
                    />
                    {u.id === me.userId && <input type="hidden" name="isActive" value="on" />}
                  </FormDialog>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
