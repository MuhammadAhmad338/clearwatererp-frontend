import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DaysLeft, StatusBadge } from "@/components/admin/badges";
import { getTenant, getTenantUsers } from "@/lib/admin";
import { ApiError } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { ResetPasswordButton, StatusToggle, SubscriptionForm } from "./tenant-forms";

export const metadata: Metadata = { title: "Company" };

export default function CompanyPage({ params }: PageProps<"/admin/tenants/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm font-medium text-slate-500 hover:text-slate-700">
        ← Companies
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <CompanyDetail params={params} />
      </Suspense>
    </div>
  );
}

async function CompanyDetail({ params }: { params: PageProps<"/admin/tenants/[id]">["params"] }) {
  const { id } = await params;
  let tenant, users;
  try {
    [tenant, users] = await Promise.all([getTenant(id), getTenantUsers(id)]);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{tenant.name}</h1>
            <StatusBadge status={tenant.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {tenant.ownerName ?? "No owner"}
            {tenant.ownerEmail && ` · ${tenant.ownerEmail}`} · Customer since {formatDate(tenant.createdAt)}
          </p>
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <Stat label="Plan" value={tenant.plan} />
        <Stat label="Paid until" value={formatDate(tenant.paidUntil)} extra={<DaysLeft daysLeft={tenant.daysLeft} status={tenant.status} />} />
        <Stat label="Active users" value={String(tenant.activeUsers)} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          <header className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-semibold">Subscription</h2>
            <p className="text-sm text-slate-500">Renew by moving the paid-until date forward. Changes apply immediately.</p>
          </header>
          <div className="p-6">
            <SubscriptionForm
              key={`${tenant.plan}-${tenant.paidUntil}-${tenant.adminNotes ?? ""}`}
              tenantId={tenant.id}
              plan={tenant.plan}
              paidUntil={tenant.paidUntil}
              adminNotes={tenant.adminNotes ?? ""}
            />
          </div>
        </section>

        <section className="h-fit rounded-xl border border-slate-200 bg-white shadow-xs">
          <header className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-semibold">Access</h2>
          </header>
          <div className="p-6">
            <StatusToggle tenantId={tenant.id} isActive={tenant.isActive} companyName={tenant.name} />
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <header className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold">Users</h2>
          <p className="text-sm text-slate-500">Reset a password when someone is locked out. They must change it at next sign-in.</p>
        </header>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">User</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Last sign-in</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="align-top">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-900">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-6 py-3.5 text-slate-700">{u.role}</td>
                  <td className="px-6 py-3.5 text-slate-600">{formatDateTime(u.lastLoginAt)}</td>
                  <td className="px-6 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {u.isActive ? "Active" : "Disabled"}
                      </span>
                      {u.mustChangePassword && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                          Temporary password
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <ResetPasswordButton tenantId={tenant.id} userId={u.id} userName={u.fullName} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function Stat({ label, value, extra }: { label: string; value: string; extra?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="mt-1.5 text-xl font-semibold text-slate-900">{value}</dd>
      {extra && <dd className="mt-0.5">{extra}</dd>}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-8 w-72 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
    </div>
  );
}
