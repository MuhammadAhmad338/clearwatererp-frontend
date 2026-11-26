import type { Metadata } from "next";
import { Suspense } from "react";
import { PrintInfo, PrintNotes, PrintParty, PrintSheet, PrintSkeleton, PrintTable, PrintTd, PrintTotals } from "@/components/print/print-sheet";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { NoAccess } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import { getCompanyName, getPartyForPrint, partyLines } from "@/lib/print";
import type { PurchaseReturn } from "@/lib/types";

export const metadata: Metadata = { title: "Print purchase return" };

export default function PrintReturnPage({ params }: PageProps<"/print/purchase-returns/[id]">) {
  return (
    <Suspense fallback={<PrintSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/print/purchase-returns/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase returns" />;
  const ret = await erpGetOr404<PurchaseReturn>(`/api/purchases/returns/${encodeURIComponent(id)}`);
  const [company, supplier] = await Promise.all([getCompanyName(), getPartyForPrint(user, "suppliers", ret.supplierId)]);

  return (
    <>
      <PrintToolbar fileName={`${ret.number} - ${ret.supplierName}`} backHref={`/purchases/returns/${ret.id}`} />
      <PrintSheet companyName={company} title="Purchase return" number={ret.number}>
        <PrintInfo
          left={<PrintParty heading="Returned to" name={ret.supplierName} code={ret.supplierCode} lines={partyLines(supplier)} />}
          right={[
            { label: "Return date", value: formatDate(ret.returnDate) },
            { label: "Against bill", value: <span className="font-mono">{ret.billNumber}</span> },
          ]}
        />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Reason</p>
          <p className="mt-1">{ret.reason}</p>
        </div>
        <PrintTable
          head={[{ label: "Item" }, { label: "Qty", right: true }, { label: "Net", right: true }, { label: "Tax", right: true }, { label: "Amount", right: true }]}
        >
          {ret.lines.map((l) => (
            <tr key={l.id}>
              <PrintTd>
                <p className="font-medium">{l.productName}</p>
                <p className="font-mono text-[11px] text-slate-500">{l.sku}</p>
              </PrintTd>
              <PrintTd right>{formatQty(l.quantity)}</PrintTd>
              <PrintTd right>{formatMoney(l.netAmount)}</PrintTd>
              <PrintTd right>{formatMoney(l.taxAmount)}</PrintTd>
              <PrintTd right className="font-medium">
                {formatMoney(l.lineTotal)}
              </PrintTd>
            </tr>
          ))}
        </PrintTable>
        <PrintTotals
          rows={[
            { label: "Subtotal", value: ret.subTotal },
            { label: "Tax", value: ret.taxTotal },
            { label: "Total credit", value: ret.total, strong: true },
          ]}
        />
        <PrintNotes
          footer={
            <>
              This amount is deducted from what we owe you. Recorded {formatDateTime(ret.createdAt)}
              {ret.createdBy && ` by ${ret.createdBy}`}.
            </>
          }
        />
        <div className="grid grid-cols-2 gap-16 pt-10 text-[11px] text-slate-500">
          <div className="border-t border-slate-400 pt-1">Returned by</div>
          <div className="border-t border-slate-400 pt-1">Received by (supplier)</div>
        </div>
      </PrintSheet>
    </>
  );
}
