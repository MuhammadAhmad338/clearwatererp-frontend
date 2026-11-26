import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintInfo, PrintNotes, PrintParty, PrintSheet, PrintSkeleton, PrintTable, PrintTd, PrintTotals } from "@/components/print/print-sheet";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { NoAccess } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { erpFetch, erpGetOr404, isPartyKind, qs } from "@/lib/erp";
import { formatDate, formatMoney, humanize } from "@/lib/format";
import { describeBalance, PARTY } from "@/lib/party";
import { can } from "@/lib/permissions";
import { getCompanyName, partyLines } from "@/lib/print";
import { dateParam } from "@/lib/search-params";
import type { PartyDto, StatementDto } from "@/lib/types";

export const metadata: Metadata = { title: "Print statement" };

export default function PrintStatementPage({ params, searchParams }: PageProps<"/print/statements/[kind]/[id]">) {
  return (
    <Suspense fallback={<PrintSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: {
  params: PageProps<"/print/statements/[kind]/[id]">["params"];
  searchParams: PageProps<"/print/statements/[kind]/[id]">["searchParams"];
}) {
  const [{ kind, id }, sp] = await Promise.all([params, searchParams]);
  if (!isPartyKind(kind)) notFound();
  const cfg = PARTY[kind];
  const user = await getAppUser();
  if (!can(user, cfg.view)) return <NoAccess what={cfg.plural.toLowerCase()} />;

  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const base = `${cfg.api}/${encodeURIComponent(id)}`;
  const party = await erpGetOr404<PartyDto>(base);
  const [statement, company] = await Promise.all([erpFetch<StatementDto>(`${base}/statement${qs({ from, to })}`), getCompanyName()]);

  const period =
    from || to ? `${from ? formatDate(from) : "Beginning"} – ${to ? formatDate(to) : formatDate(todayIso())}` : `All entries to ${formatDate(todayIso())}`;
  const backHref = `${cfg.path}/${party.id}${qs({ from, to })}`;

  return (
    <>
      <PrintToolbar fileName={`Statement - ${party.name}${from || to ? ` - ${from || "start"} to ${to || todayIso()}` : ""}`} backHref={backHref} />
      <PrintSheet companyName={company} title="Statement of account">
        <PrintInfo
          left={<PrintParty heading={cfg.singular} name={party.name} code={party.code} lines={partyLines(party)} />}
          right={[
            { label: "Period", value: period },
            { label: "Statement date", value: formatDate(todayIso()) },
            ...(party.paymentTermsDays ? [{ label: "Payment terms", value: `${party.paymentTermsDays} days` }] : []),
            ...(party.creditLimit !== null ? [{ label: "Credit limit", value: formatMoney(party.creditLimit) }] : []),
          ]}
        />
        <PrintTable
          head={[{ label: "Date" }, { label: "Details" }, { label: "Debit", right: true }, { label: "Credit", right: true }, { label: "Balance", right: true }]}
        >
          {(statement.from || statement.to) && (
            <tr className="bg-slate-50">
              <PrintTd>{formatDate(statement.from)}</PrintTd>
              <PrintTd className="font-medium">Opening balance</PrintTd>
              <PrintTd />
              <PrintTd />
              <PrintTd right className="font-medium">
                {formatMoney(statement.openingBalance)}
              </PrintTd>
            </tr>
          )}
          {statement.entries.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-2 py-6 text-center text-slate-500">
                No entries in this period.
              </td>
            </tr>
          ) : (
            statement.entries.map((e) => (
              <tr key={e.id}>
                <PrintTd className="whitespace-nowrap">{formatDate(e.entryDate)}</PrintTd>
                <PrintTd>
                  <p className="font-medium">
                    {humanize(e.type)}
                    {e.referenceNumber && <span className="ml-2 font-mono text-[11px] text-slate-500">{e.referenceNumber}</span>}
                  </p>
                  {e.description && <p className="text-[11px] text-slate-500">{e.description}</p>}
                </PrintTd>
                <PrintTd right>{e.debit ? formatMoney(e.debit) : ""}</PrintTd>
                <PrintTd right>{e.credit ? formatMoney(e.credit) : ""}</PrintTd>
                <PrintTd right className="font-medium">
                  {formatMoney(e.balance)}
                </PrintTd>
              </tr>
            ))
          )}
        </PrintTable>
        <PrintTotals
          rows={[
            ...(statement.from || statement.to ? [{ label: "Opening balance", value: statement.openingBalance }] : []),
            { label: "Total debits", value: statement.totalDebit },
            { label: "Total credits", value: statement.totalCredit },
            { label: "Closing balance", value: statement.closingBalance, strong: true },
          ]}
        />
        <p className="text-right text-sm font-semibold">
          {statement.closingBalance === 0
            ? "Account settled."
            : kind === "customers"
              ? statement.closingBalance > 0
                ? `Amount due to ${company}: ${formatMoney(statement.closingBalance)}`
                : `Credit in your favour: ${formatMoney(-statement.closingBalance)}`
              : statement.closingBalance > 0
                ? `Amount ${company} owes you: ${formatMoney(statement.closingBalance)}`
                : `Advance paid to you: ${formatMoney(-statement.closingBalance)}`}
        </p>
        <PrintNotes
          footer={
            <>
              {kind === "customers"
                ? "Debit = amounts you owe us; credit = payments and credits received."
                : "Credit = amounts we owe you; debit = payments and returns."}{" "}
              Current balance: {formatMoney(Math.abs(party.balance))} ({describeBalance(cfg, party.balance)}). Please contact us if anything
              doesn&apos;t match your records.
            </>
          }
        />
      </PrintSheet>
    </>
  );
}
