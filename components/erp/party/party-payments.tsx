import { Card, EmptyState, FilterBar, FilterCheckbox, FilterDate, FilterSelect, NoAccess, PageHeader, Pagination } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { formatMoney } from "@/lib/format";
import type { PartyConfig } from "@/lib/party";
import { can, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { PAYMENT_METHODS, type PagedResult, type PaymentDto } from "@/lib/types";
import { PaymentsTable } from "./party-detail";

export async function PartyPayments({ cfg, searchParams }: { cfg: PartyConfig; searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, cfg.view)) return <NoAccess what={cfg.paymentsTitle.toLowerCase()} />;

  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const method = oneOf(sp, "method", PAYMENT_METHODS.map((m) => m.value));
  const includeVoided = param(sp, "includeVoided") === "1";
  const page = pageParam(sp);
  const path = `${cfg.path}/payments`;

  const data = await erpFetch<PagedResult<PaymentDto>>(`${cfg.api}/payments${qs({ from, to, method, includeVoided, page, pageSize: 50 })}`);
  const pay = writeAccess(user, cfg.payments);
  const pageTotal = data.items.filter((p) => !p.isVoided).reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader title={cfg.paymentsTitle} description={cfg.paymentsDescription} back={{ href: cfg.path, label: cfg.plural }} />
      <Card bodyClassName="">
        <FilterBar action={path}>
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
          <FilterSelect name="method" label="Method" defaultValue={method} options={[{ value: "", label: "All methods" }, ...PAYMENT_METHODS]} />
          <FilterCheckbox name="includeVoided" label="Include voided" defaultChecked={includeVoided} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={`No ${cfg.paymentNoun}s found`}
            description={`Record one from a ${cfg.singular.toLowerCase()}'s page with "${cfg.paymentAction}".`}
          />
        ) : (
          <>
            <PaymentsTable cfg={cfg} payments={data.items} canVoid={pay.allowed} voidReason={pay.reason} showParty />
            <p className="border-t border-slate-100 px-5 py-3 text-right text-sm text-slate-600">
              Total on this page (excluding voided): <span className="font-semibold text-slate-900">{formatMoney(pageTotal)}</span>
            </p>
          </>
        )}
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(n) => hrefWith(path, sp, { page: String(n) })} />
      </Card>
    </div>
  );
}
