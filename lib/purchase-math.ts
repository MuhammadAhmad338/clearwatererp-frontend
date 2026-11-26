// Line maths for purchase orders and bills, matching the API:
//   net = qty × unitCost − discount,  tax = net × tax%,  lineTotal = net + tax  (rounded to 2 dp per line)
// Used for the live preview while typing; the API's figures are what get saved.

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const num = (v: string | number | undefined) => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export type LineAmounts = { gross: number; discount: number; net: number; tax: number; total: number };

export function lineAmounts(line: {
  quantity: string | number;
  unitCost: string | number;
  discountPercent?: string | number;
  taxPercent?: string | number;
}): LineAmounts {
  const gross = num(line.quantity) * num(line.unitCost);
  const discount = (gross * num(line.discountPercent)) / 100;
  const net = gross - discount;
  const tax = (net * num(line.taxPercent)) / 100;
  return { gross, discount, net, tax, total: round2(net + tax) };
}

export function documentTotals(lines: Parameters<typeof lineAmounts>[0][]) {
  return lines.reduce(
    (t, l) => {
      const a = lineAmounts(l);
      return {
        subTotal: t.subTotal + a.gross,
        discountTotal: t.discountTotal + a.discount,
        taxTotal: t.taxTotal + a.tax,
        total: round2(t.total + a.total),
      };
    },
    { subTotal: 0, discountTotal: 0, taxTotal: 0, total: 0 },
  );
}
