import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DaysLeft, StatusBadge } from "@/components/admin/badges";
import { listTenants } from "@/lib/admin";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Companies" };

const STATUSES = ["", "Active", "Expired", "Deactivated"] as const;

export default function CompaniesPage({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Companies</h1>
          <p className="mt-1 text-sm text-slate-600">Every customer workspace, soonest renewal first.</p>
        </div>
        <Link
          href="/admin/tenants/new"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          + New company
        </Link>
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <CompaniesTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CompaniesTable({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const search = one(sp.search);
  const status = (STATUSES as readonly string[]).includes(one(sp.status)) ? one(sp.status) : "";
  const expiring = one(sp.expiring) === "1";
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const data = await listTenants({ search, status, expiring, page });
  const pages = Math.max(1, Math.ceil(data.totalCount / data.pageSize));

  const hrefFor = (overrides: Record<string, string>) => {
    const q = new URLSearchParams({
      ...(search && { search }),
      ...(status && { status }),
      ...(expiring && { expiring: "1" }),
      ...overrides,
    });
    for (const [k, v] of [...q]) if (!v) q.delete(k);
    const s = q.toString();
    return s ? `/admin?${s}` : "/admin";
  };

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1 text-sm font-medium transition ${
      active ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
    }`;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <form action="/admin" className="flex-1 sm:max-w-xs">
          {status && <input type="hidden" name="status" value={status} />}
          {expiring && <input type="hidden" name="expiring" value="1" />}
          <input
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Search company or owner…"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          />
        </form>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <Link key={s || "all"} href={hrefFor({ status: s, page: "" })} className={chip(status === s)}>
              {s || "All"}
            </Link>
          ))}
          <Link href={hrefFor({ expiring: expiring ? "" : "1", page: "" })} className={chip(expiring)}>
            Expiring in 7 days
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {data.items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-medium text-slate-900">No companies found</p>
            <p className="mt-1 text-sm text-slate-500">
              {search || status || expiring ? "Try a different search or filter." : "Create the first customer workspace."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-5 py-3">Plan</th>
                  <th className="px-5 py-3">Paid until</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Users</th>
                  <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/tenants/${t.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                        {t.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {t.ownerName ?? "No owner"}
                        {t.ownerEmail && ` · ${t.ownerEmail}`}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{t.plan}</td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-900">{formatDate(t.paidUntil)}</p>
                      <DaysLeft daysLeft={t.daysLeft} status={t.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">{t.activeUsers}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link href={`/admin/tenants/${t.id}`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>
            Page {data.page} of {pages} · {data.totalCount} companies
          </span>
          <div className="flex gap-2">
            {data.page > 1 && (
              <Link href={hrefFor({ page: String(data.page - 1) })} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-slate-200 hover:bg-slate-50">
                Previous
              </Link>
            )}
            {data.page < pages && (
              <Link href={hrefFor({ page: String(data.page + 1) })} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-slate-200 hover:bg-slate-50">
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      <div className="h-10 w-full max-w-md animate-pulse rounded-lg bg-slate-100" />
      <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
    </div>
  );
}
