// Calendar-date helpers working on "yyyy-MM-dd" strings in UTC (matches the API).

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/** Adds months to a date, clamping to the month's last day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(isoDate: string, months: number) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const target = new Date(Date.UTC(y!, m! - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d!, lastDay));
  return target.toISOString().slice(0, 10);
}

/** Renewals extend from the current paid-until date, or from today if it already passed. */
export function renewalBase(paidUntil: string | undefined) {
  const today = todayIso();
  return paidUntil && paidUntil > today ? paidUntil : today;
}
