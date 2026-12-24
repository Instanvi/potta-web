const formatters = new Map<string, Intl.NumberFormat>();

/** "FCFA 12,500" or "USD 12.50", as on the printed documents. FCFA has no cents, so none are shown. */
export function formatMoney(value: unknown, currency: string | null | undefined = 'XAF') {
  const code = (currency || 'XAF').toUpperCase();
  const decimals = code === 'XAF' || code === 'XOF' ? 0 : 2;
  let formatter = formatters.get(code);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    formatters.set(code, formatter);
  }
  const n = Number(value ?? 0);
  const name = decimals ? code : 'FCFA';
  return `${name} ${formatter.format(Number.isFinite(n) ? n : 0)}`;
}
