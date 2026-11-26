import { Badge } from "@/components/ui/page";
import { formatMoney, humanize } from "@/lib/format";
import type { PurchaseBillStatus, PurchaseOrderStatus } from "@/lib/types";

const orderTones: Record<PurchaseOrderStatus, "green" | "red" | "blue" | "amber" | "gray"> = {
  Draft: "gray",
  Open: "blue",
  PartiallyReceived: "amber",
  Received: "green",
  Closed: "gray",
  Cancelled: "red",
};

export function OrderStatusBadge({ status }: { status: PurchaseOrderStatus }) {
  return <Badge tone={orderTones[status] ?? "gray"}>{humanize(status)}</Badge>;
}

const billTones: Record<PurchaseBillStatus, "green" | "red" | "gray"> = { Draft: "gray", Posted: "green", Voided: "red" };

export function BillStatusBadge({ status }: { status: PurchaseBillStatus }) {
  return <Badge tone={billTones[status] ?? "gray"}>{status}</Badge>;
}

/** Subtotal / discount / tax / total block for order and bill pages. */
export function DocumentTotals({
  subTotal,
  discountTotal,
  taxTotal,
  total,
  extra,
}: {
  subTotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  extra?: { label: string; value: number; tone?: "red" }[];
}) {
  const row = "flex justify-between gap-8 py-1";
  return (
    <dl className="ml-auto w-full max-w-xs text-sm">
      <div className={row}>
        <dt className="text-slate-500">Subtotal</dt>
        <dd className="tabular-nums">{formatMoney(subTotal)}</dd>
      </div>
      {discountTotal !== 0 && (
        <div className={row}>
          <dt className="text-slate-500">Discount</dt>
          <dd className="tabular-nums">−{formatMoney(discountTotal)}</dd>
        </div>
      )}
      <div className={row}>
        <dt className="text-slate-500">Tax</dt>
        <dd className="tabular-nums">{formatMoney(taxTotal)}</dd>
      </div>
      <div className={`${row} mt-1 border-t border-slate-200 pt-2 text-base font-semibold`}>
        <dt>Total</dt>
        <dd className="tabular-nums">{formatMoney(total)}</dd>
      </div>
      {extra?.map((e) => (
        <div key={e.label} className={`${row} ${e.tone === "red" ? "text-red-600" : ""}`}>
          <dt>{e.label}</dt>
          <dd className="tabular-nums">{formatMoney(e.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
