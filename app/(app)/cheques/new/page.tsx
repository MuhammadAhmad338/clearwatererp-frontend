import type { Metadata } from "next";
import { Suspense } from "react";
import { NewChequeForm } from "@/components/erp/cheques/new-cheque-form";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { getPartyOptions } from "@/lib/payroll";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { oneOf, param } from "@/lib/search-params";
import { CHEQUE_DIRECTIONS } from "@/lib/types";

export const metadata: Metadata = { title: "Record cheque" };

export default function NewChequePage({ searchParams }: PageProps<"/cheques/new">) {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Record cheque" back={{ href: "/cheques", label: "Cheques" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/cheques/new">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Cheques")) return <PlanUpgrade module="Cheques" />;
  if (!can(user, P.ChequesView)) return <NoAccess what="cheques" />;
  const [customers, suppliers] = await Promise.all([getPartyOptions("customers"), getPartyOptions("suppliers")]);
  const write = writeAccess(user, P.ChequesManage);
  return (
    <Card>
      {!write.allowed && <p className="mb-5 text-sm text-slate-500">{write.reason}</p>}
      <NewChequeForm
        customers={customers}
        suppliers={suppliers}
        today={todayIso()}
        disabled={!write.allowed}
        initial={{ direction: oneOf(sp, "direction", CHEQUE_DIRECTIONS) || undefined, partyId: param(sp, "partyId") || undefined }}
      />
    </Card>
  );
}
