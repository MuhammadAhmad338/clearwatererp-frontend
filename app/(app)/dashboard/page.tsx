import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BuildingIcon, KeyIcon, LockIcon, UserCogIcon } from "@/components/icons";
import { getAppUser, getSubscription } from "@/lib/auth";
import { describeDaysLeft, describePermission, formatDate } from "@/lib/format";
import { navSections } from "@/lib/nav";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [user, subscription] = await Promise.all([getAppUser(), getSubscription()]);
  const firstName = user.fullName.split(" ")[0];

  const expired = user.subscriptionStatus === "Expired";
  const stats = [
    { label: "Company", value: user.companyName, icon: BuildingIcon },
    { label: "Plan", value: user.plan, icon: KeyIcon },
    {
      label: "Paid until",
      value: formatDate(user.paidUntil),
      note: describeDaysLeft(user.daysLeft),
      tone: expired ? "text-red-600" : user.daysLeft <= 7 ? "text-amber-600" : "text-emerald-600",
      icon: LockIcon,
    },
    { label: "Your role", value: user.role, icon: UserCogIcon },
  ];

  const modules = navSections
    .flatMap((s) => s.items)
    .filter((i) => i.permission)
    .map((i) => ({
      ...i,
      allowed: user.permissions.includes(i.permission!),
      // Plan-only modules (e.g. Manufacturing on Pro) the company hasn't bought.
      inPlan: !i.feature || (user.features ?? []).includes(i.feature),
    }));

  // Group permissions by module: { Inventory: ["View", "Manage"], ... }
  const grouped = user.permissions.reduce<Record<string, string[]>>((acc, p) => {
    const { module, action } = describePermission(p);
    (acc[module] ??= []).push(action);
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {firstName}</h1>
        <p className="mt-1 text-sm text-slate-600">Here&apos;s an overview of your {user.companyName} workspace.</p>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, note, tone, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <dt className="text-sm font-medium text-slate-500">{label}</dt>
              <Icon className="size-5 text-slate-400" />
            </div>
            <dd className="mt-2 truncate text-xl font-semibold text-slate-900">{value}</dd>
            {note && <dd className={`mt-0.5 text-xs font-medium ${tone}`}>{note}</dd>}
          </div>
        ))}
      </dl>

      <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold">Plan usage</h2>
            <p className="text-sm text-slate-500">What your {subscription.plan} plan includes.</p>
          </div>
          {subscription.isReadOnly && (
            <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">Read-only</span>
          )}
        </header>
        <ul className="grid gap-px bg-slate-100 sm:grid-cols-3">
          {subscription.usage.map(({ resource, used, limit }) => {
            const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
            const full = limit !== null && used >= limit;
            return (
              <li key={resource} className="bg-white px-5 py-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-slate-700">{resource}</span>
                  <span className="text-sm tabular-nums text-slate-900">
                    <span className="font-semibold">{used.toLocaleString()}</span>
                    <span className="text-slate-400"> / {limit === null ? "Unlimited" : limit.toLocaleString()}</span>
                  </span>
                </div>
                {limit !== null && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${full ? "bg-red-500" : pct >= 80 ? "bg-amber-500" : "bg-brand-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
                {full && <p className="mt-1.5 text-xs text-red-600">Limit reached. Upgrade your plan to add more.</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          <header className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold">Modules</h2>
            <p className="text-sm text-slate-500">What your role gives you access to.</p>
          </header>
          <ul className="grid gap-px bg-slate-100 sm:grid-cols-2">
            {modules.map((m) => (
              <li key={m.href} className="flex items-center justify-between bg-white px-5 py-4">
                <span className={`text-sm font-medium ${m.allowed && m.inPlan ? "text-slate-900" : "text-slate-400"}`}>{m.label}</span>
                {!m.inPlan ? (
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">Pro plan</span>
                ) : m.allowed ? (
                  <Link href={m.href} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                    Open →
                  </Link>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">No access</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <header className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold">Your permissions</h2>
            <p className="text-sm text-slate-500">Granted through the {user.role} role.</p>
          </header>
          {Object.keys(grouped).length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No permissions assigned yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {Object.entries(grouped).map(([module, actions]) => (
                <li key={module} className="flex items-start justify-between gap-4 px-5 py-3">
                  <span className="text-sm font-medium text-slate-700">{module}</span>
                  <span className="flex flex-wrap justify-end gap-1">
                    {actions.map((a) => (
                      <span key={a} className="rounded bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700">
                        {a}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="space-y-2">
        <div className="h-7 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-80 animate-pulse rounded bg-slate-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[98px] animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-xl bg-slate-100 lg:col-span-2" />
        <div className="h-72 animate-pulse rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}
