import type { Metadata } from "next";
import { Suspense } from "react";
import { renameCompany } from "@/app/actions/erp";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/form";
import { Badge, Card, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser, getPublicConfig, getSubscription } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { describeDaysLeft, formatDate, supportContact } from "@/lib/format";
import { P, writeAccess } from "@/lib/permissions";
import type { TenantDto } from "@/lib/types";

export const metadata: Metadata = { title: "Company" };

export default function CompanyPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Company" description="Your company profile and subscription." />
      <Suspense fallback={<Card><TableSkeleton rows={4} /></Card>}>
        <CompanyContent />
      </Suspense>
    </div>
  );
}

async function CompanyContent() {
  const [user, tenant, subscription, config] = await Promise.all([
    getAppUser(),
    erpFetch<TenantDto>("/api/tenant"),
    getSubscription(),
    getPublicConfig(),
  ]);
  const write = writeAccess(user, P.TenantManage);
  const contact = supportContact(config);
  const expired = subscription.status === "Expired";

  return (
    <>
      <Card title="Company profile" description={`Customer since ${formatDate(tenant.createdAt)}`}>
        {write.allowed ? (
          <ActionForm action={renameCompany} submitLabel="Save name">
            <Field label="Company name" name="name" defaultValue={tenant.name} maxLength={200} required />
          </ActionForm>
        ) : (
          <div>
            <p className="text-sm font-medium text-slate-500">Company name</p>
            <p className="mt-1 text-lg font-semibold">{tenant.name}</p>
            <p className="mt-2 text-xs text-slate-500">{write.reason}</p>
          </div>
        )}
      </Card>

      <Card
        title="Subscription"
        actions={expired ? <Badge tone="red">Expired · read-only</Badge> : <Badge tone="green">Active</Badge>}
      >
        <dl className="grid gap-6 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-slate-500">Plan</dt>
            <dd className="mt-1 text-lg font-semibold">{subscription.plan}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Paid until</dt>
            <dd className="mt-1 text-lg font-semibold">{formatDate(subscription.paidUntil)}</dd>
            <dd className={`text-xs font-medium ${expired ? "text-red-600" : subscription.daysLeft <= 7 ? "text-amber-600" : "text-slate-500"}`}>
              {describeDaysLeft(subscription.daysLeft)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Upgrade or renew</dt>
            <dd className="mt-1 text-sm">
              {contact ? (
                <a href={contact.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:text-emerald-800">
                  {contact.label}
                </a>
              ) : (
                "Contact the ClearwaterERP team"
              )}
            </dd>
          </div>
        </dl>

        <h3 className="mt-8 text-sm font-semibold text-slate-900">Usage</h3>
        <ul className="mt-3 grid gap-4 sm:grid-cols-3">
          {subscription.usage.map(({ resource, used, limit }) => {
            const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
            const full = limit !== null && used >= limit;
            return (
              <li key={resource} className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-slate-700">{resource}</span>
                  <span className="tabular-nums">
                    <span className="font-semibold">{used.toLocaleString()}</span>
                    <span className="text-slate-400"> / {limit === null ? "Unlimited" : limit.toLocaleString()}</span>
                  </span>
                </div>
                {limit !== null && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${full ? "bg-red-500" : pct >= 80 ? "bg-amber-500" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
