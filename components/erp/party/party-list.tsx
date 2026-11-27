import Link from "next/link";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";
import {
  Card,
  EmptyState,
  FilterBar,
  FilterCheckbox,
  FilterSearch,
  FilterSelect,
  NoAccess,
  PageHeader,
  Pagination,
  Table,
  Td,
  Th,
} from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { formatMoney } from "@/lib/format";
import { describeBalance, signedBalance, type PartyConfig } from "@/lib/party";
import { can, writeAccess } from "@/lib/permissions";
import { hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import type { PagedResult, PartyDto } from "@/lib/types";

export async function PartyList({ cfg, searchParams }: { cfg: PartyConfig; searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, cfg.view)) return <NoAccess what={cfg.plural.toLowerCase()} />;

  const search = param(sp, "search");
  const status = oneOf(sp, "status", ["inactive"] as const);
  const withBalanceOnly = param(sp, "withBalanceOnly") === "1";
  const page = pageParam(sp);

  const data = await erpFetch<PagedResult<PartyDto>>(
    `${cfg.api}${qs({ search, withBalanceOnly, isActive: status === "inactive" ? "false" : undefined, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, cfg.manage);
  const filtered = !!(search || status || withBalanceOnly);

  return (
    <div className="space-y-6">
      <PageHeader
        title={cfg.plural}
        description={cfg.kind === "customers" ? "People and businesses you sell to." : "People and businesses you buy from."}
        actions={
          <>
            <Link href={`${cfg.path}/payments`} className={buttonClass("secondary")}>
              {cfg.paymentsTitle}
            </Link>
            {write.allowed ? (
              <Link href={`${cfg.path}/new`} className={buttonClass()}>
                <PlusIcon className="size-4" /> New {cfg.singular.toLowerCase()}
              </Link>
            ) : (
              <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
                <PlusIcon className="size-4" /> New {cfg.singular.toLowerCase()}
              </span>
            )}
          </>
        }
      />
      <Card bodyClassName="">
        <FilterBar action={cfg.path}>
          <FilterSearch defaultValue={search} placeholder="Search name, code, phone, email…" />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[
              { value: "", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
          <FilterCheckbox name="withBalanceOnly" label="With a balance only" defaultChecked={withBalanceOnly} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? `No ${cfg.plural.toLowerCase()} match` : `No ${cfg.plural.toLowerCase()} yet`}
            description={filtered ? "Try other filters." : `Add your first ${cfg.singular.toLowerCase()}.`}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>{cfg.singular}</Th>
                <Th>Contact</Th>
                <Th align="right">{cfg.balanceLabel}</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`${cfg.path}/${p.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {p.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{p.code}</span>
                      {!p.isActive && " · Inactive"}
                    </p>
                  </Td>
                  <Td className="text-slate-600">
                    {p.contactPerson && <p>{p.contactPerson}</p>}
                    <p className="text-xs">{[p.phone, p.email].filter(Boolean).join(" · ") || "—"}</p>
                  </Td>
                  <Td align="right">
                    <p className={`font-semibold ${p.balance > 0 ? "text-slate-900" : p.balance < 0 ? "text-emerald-700" : "text-slate-400"}`}>
                      {signedBalance(p.balance, formatMoney)}
                    </p>
                    <p className="text-xs text-slate-500">{describeBalance(cfg, p.balance)}</p>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(n) => hrefWith(cfg.path, sp, { page: String(n) })} />
      </Card>
    </div>
  );
}
