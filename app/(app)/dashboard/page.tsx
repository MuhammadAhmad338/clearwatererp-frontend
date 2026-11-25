import type { Metadata } from "next";
import { Suspense } from "react";
import { BuildingIcon, KeyIcon, ShieldIcon, UserCogIcon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { describePermission } from "@/lib/format";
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
  const user = await getCurrentUser();
  const firstName = user.fullName.split(" ")[0];

  const stats = [
    { label: "Company", value: user.companyName, icon: BuildingIcon },
    { label: "Plan", value: user.plan, icon: KeyIcon },
    { label: "Your role", value: user.role, icon: UserCogIcon },
    { label: "Permissions", value: String(user.permissions.length), icon: ShieldIcon },
  ];

  const modules = navSections
    .flatMap((s) => s.items)
    .filter((i) => i.permission)
    .map((i) => ({ ...i, allowed: user.permissions.includes(i.permission!) }));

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
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <dt className="text-sm font-medium text-slate-500">{label}</dt>
              <Icon className="size-5 text-slate-400" />
            </div>
            <dd className="mt-2 truncate text-xl font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          <header className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold">Modules</h2>
            <p className="text-sm text-slate-500">What your role gives you access to.</p>
          </header>
          <ul className="grid gap-px bg-slate-100 sm:grid-cols-2">
            {modules.map((m) => (
              <li key={m.href} className="flex items-center justify-between bg-white px-5 py-4">
                <span className={`text-sm font-medium ${m.allowed ? "text-slate-900" : "text-slate-400"}`}>{m.label}</span>
                {m.allowed ? (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    {m.soon ? "Access · coming soon" : "Access"}
                  </span>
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
