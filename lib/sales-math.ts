// Invoice-level amounts, matching the API (SalesInvoiceService):
//   withholding tax = WHT% of the amount before GST (subtotal − discount)
//   retention       = retention% of the invoice total
//   net receivable  = total − withholding tax − retention
// Used for the live preview while typing; the API's figures are what get saved.

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const num = (v: string | number | undefined) => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export function invoiceDeductions(
  totals: { subTotal: number; discountTotal: number; total: number },
  withholdingTaxPercent: string | number,
  retentionPercent: string | number,
) {
  const withholdingTax = round2(((totals.subTotal - totals.discountTotal) * num(withholdingTaxPercent)) / 100);
  const retention = round2((totals.total * num(retentionPercent)) / 100);
  return { withholdingTax, retention, netReceivable: round2(totals.total - withholdingTax - retention) };
}
