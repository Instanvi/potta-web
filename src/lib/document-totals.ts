/** One line of a document form (the rows kept in the draft's `table`). */
export type TotalsRow = {
  qty?: number | string;
  price?: number | string;
  tax?: number | string;
  /** Percent off, kept from estimates and older documents. */
  discountRate?: number | string | null;
};

/**
 * The only place a form or preview adds up a document. Same rule as the server:
 * discount first, then tax on what is left, per line.
 */
export function documentLineTotals(row: TotalsRow) {
  const gross = (Number(row.qty) || 0) * (Number(row.price) || 0);
  const discount = (gross * (Number(row.discountRate) || 0)) / 100;
  const net = gross - discount;
  const tax = (net * (Number(row.tax) || 0)) / 100;
  return { gross, discount, net, tax, total: net + tax };
}

export function documentTotals(rows: TotalsRow[]) {
  return rows.map(documentLineTotals).reduce(
    (sum, line) => ({
      subtotal: sum.subtotal + line.gross,
      discount: sum.discount + line.discount,
      tax: sum.tax + line.tax,
      total: sum.total + line.total,
    }),
    { subtotal: 0, discount: 0, tax: 0, total: 0 },
  );
}
