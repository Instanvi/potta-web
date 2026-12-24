/** Without accents and in small letters, because photos often lose accents. */
export const plain = (text: string) =>
  text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").toLowerCase();

const CURRENCY = /f\s?\.?\s?cfa|fcfa|\bcfa\b|\bxaf(?![a-z])|\bxof(?![a-z])|\beur(?:os?)?\b|\busd\b|[€$£]|\bfrs?\b|(?<=\d)\s?f\b/gi;

/** Letters that are read in place of digits, corrected only inside something that is clearly a number. */
const fixDigits = (token: string) =>
  /\d/.test(token) && !/[a-km-np-z]/i.test(token.replace(/[lIOo]/g, ''))
    ? token.replace(/[Oo]/g, '0').replace(/[lI]/g, '1')
    : token;

/**
 * "104 000", "104.000", "104,000", "1,234.50" and "1 234,50". Three digits after a separator are
 * thousands, one or two are cents.
 */
export function toNumber(raw: string): number | null {
  const text = fixDigits(raw.replace(CURRENCY, ' ').trim()).replace(/[\s\u00a0\u202f]+/g, ' ');
  if (!/^-?\d[\d .,]*$/.test(text)) return null;
  const cents = /[.,](\d{1,2})$/.exec(text)?.[1] ?? '';
  const whole = text.slice(0, cents ? -cents.length - 1 : undefined).replace(/[ .,]/g, '');
  if (whole.length > 12) return null;
  const value = Number(cents ? `${whole}.${cents}` : whole);
  return Number.isFinite(value) ? value : null;
}

const AMOUNT = /\d{1,3}(?:[ \u00a0\u202f.,]\d{3})+(?:[.,]\d{1,2})?(?![\d])|\d+(?:[.,]\d{1,2})?(?![\d])/g;

/** Every amount in a text, without percentages. */
export function amountsIn(text: string): number[] {
  const clean = text
    .replace(CURRENCY, ' ')
    .replace(/\d+(?:[.,]\d+)?\s*%/g, ' ')
    .split(/(\s+)/)
    .map(fixDigits)
    .join('');
  return (clean.match(AMOUNT) ?? [])
    .map((raw) => toNumber(raw))
    // Nine digits in a row are a phone or an account number.
    .filter((n): n is number => n !== null && n < 1_000_000_000);
}

export function currencyIn(text: string): 'XAF' | 'USD' | 'EUR' | undefined {
  const t = plain(text);
  if (/f\s?\.?\s?cfa|\bcfa\b|\bxaf(?![a-z])|francs?\b/.test(t)) return 'XAF';
  if (/€|\beur(os?)?\b/.test(t)) return 'EUR';
  if (/\$|\busd\b|dollars?\b/.test(t)) return 'USD';
  return undefined;
}

const MONTHS: Array<[RegExp, number]> = [
  [/^jan/, 1], [/^fe[vb]/, 2], [/^mar/, 3], [/^a[vp]r/, 4], [/^ma[iy]/, 5], [/^(juin|jun)/, 6], [/^(juil|jul)/, 7],
  [/^(aou|aug)/, 8], [/^sep/, 9], [/^oct/, 10], [/^nov/, 11], [/^dec/, 12],
];

const iso = (year: number, month: number, day: number): string | null => {
  const y = year < 100 ? 2000 + year : year;
  const date = new Date(Date.UTC(y, month - 1, day));
  if (y < 2000 || y > 2100 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
};

export type FoundDate = { value: string; index: number; length: number };

/** Dates in a text, day first unless that is impossible. Positions are those in `plain(text)`. */
export function datesIn(text: string): FoundDate[] {
  const t = plain(text);
  const found: FoundDate[] = [];
  const add = (m: RegExpMatchArray, value: string | null) => {
    const index = m.index ?? 0;
    if (value && !found.some((f) => index < f.index + f.length && f.index < index + m[0].length)) {
      found.push({ value, index, length: m[0].length });
    }
  };
  for (const m of t.matchAll(/\b(20\d{2})\s?[-/.]\s?(\d{1,2})\s?[-/.]\s?(\d{1,2})\b/g)) add(m, iso(+m[1], +m[2], +m[3]));
  for (const m of t.matchAll(/\b(\d{1,2})\s?[-/.]\s?(\d{1,2})\s?[-/.]\s?(20\d{2}|\d{2})\b/g)) {
    add(m, +m[2] > 12 ? iso(+m[3], +m[1], +m[2]) : iso(+m[3], +m[2], +m[1]));
  }
  const month = (word: string) => MONTHS.find(([pattern]) => pattern.test(word))?.[1] ?? 0;
  for (const m of t.matchAll(/\b(\d{1,2})(?:er|st|nd|rd|th)?[\s-]*([a-z]{3,9})\.?,?[\s-]*(20\d{2}|\d{2})\b/g)) {
    if (month(m[2])) add(m, iso(+m[3], month(m[2]), +m[1]));
  }
  for (const m of t.matchAll(/\b([a-z]{3,9})\.?\s*(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/g)) {
    if (month(m[1])) add(m, iso(+m[3], month(m[1]), +m[2]));
  }
  return found.sort((a, b) => a.index - b.index);
}
