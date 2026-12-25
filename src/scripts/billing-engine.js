// Amounts are integer cents and hours are integer hundredths, so sums are exact.
export const toHundredths = value => Math.round(Number(value) * 100);

/** Splits total hours into two tiers and rounds each tier once, half up. */
export function bill(hours, { limit, base, extra }) {
  const total = hours.reduce((sum, value) => sum + value, 0);
  const first = Math.min(total, limit);
  const second = total - first;
  const amount = (quantity, rate) => Math.floor((quantity * rate + 50) / 100);
  const lines = [{ hours: first, rate: base, amount: amount(first, base) }, { hours: second, rate: extra, amount: amount(second, extra) }];
  return { hours: total, lines, total: lines[0].amount + lines[1].amount };
}

/** Separates the difference caused by the hours from the one left in the printed total. */
export function reconcile(worked, billed, printed, terms) {
  const expected = bill(worked, terms);
  const invoice = bill(billed, terms);
  return {
    expected, invoice, printed,
    days: billed.map((value, index) => value - worked[index]),
    fromHours: invoice.total - expected.total,
    fromTotal: printed - invoice.total,
    difference: printed - expected.total,
  };
}
