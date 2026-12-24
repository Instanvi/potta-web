import type { Box, ReadLine, Row } from './types';
import { amountsIn, plain, toNumber } from './values';

type Role = 'quantity' | 'price' | 'amount' | 'tax' | 'discount';

const HEADERS: Array<[RegExp, Role | 'description']> = [
  [/designation|description|libelle|article|produit|product|\bitems?\b|details?\b|services?\b|particulars/, 'description'],
  [/\bqte|quantit|\bqty|\bnbre?\b|\bnombre\b|\bunits\b/, 'quantity'],
  [/remise|discount|rabais/, 'discount'],
  [/p\.?\s?u\b|p\.\s?u\.|prix|price|\brate\b|tarif|unit cost/, 'price'],
  [/\btva\b|\bvat\b|\btax\b|\btaxe\b/, 'tax'],
  [/montant|amount|\btotal\b|\bp\.?\s?t\b|somme|\bvaleur\b/, 'amount'],
];

/** Rows that end the list of items. */
export const TOTALS_ROW =
  /sub\s*-?\s*total|sous\s*-?\s*total|total\s*(h\.?\s?t|t\.?\s?t\.?\s?c|due|general|net|a payer|amount)|^\W*total\b|net\s*a\s*payer|(amount|balance)\s*due|grand\s*total|montant\s*(total|ht|ttc|net)|^\W*(tva|t\.v\.a|vat|tax|taxe)\b|arrete|\bespeces\b|\bcash\b|\bmonnaie\b|\bchange\b/;

/** Never an item: contact details, company numbers and payment details. */
export const NOT_AN_ITEM =
  /\bt[ei]l\b|phone|mobile|whatsapp|\bfax\b|\bb\.?\s?p\.?\s?\d|\brccm|\bniu|\brue\b|@|www\.|\biban\b|\brib\b|swift|compte|account|\bdate\b|facture|invoice|ticket|receipt|\brecu\b|caisse|cashier|page\s*\d/;

/** The part of a row that is words, and the numbers that stand after it. */
function split(cells: Box[]): { description: string; before: string[]; numbers: string[]; left: number } {
  const words: string[] = [];
  const before: string[] = [];
  const numbers: string[] = [];
  cells.forEach((cell) => {
    const text = cell.text.trim();
    const isNumber = /\d/.test(text) && (toNumber(text) !== null || /^[\d\s.,%x*]+$/i.test(text) || (!/[a-z]{2}/i.test(text.replace(/f\s?cfa|xaf|eur|usd/gi, '')) && amountsIn(text).length > 0));
    if (isNumber && !words.length) {
      before.push(text); // a quantity or a line number in front of the name
      return;
    }
    if (isNumber) {
      numbers.push(text);
      return;
    }
    if (!isNumber && numbers.length) {
      // Words after numbers: the numbers belonged to the name ("2 L bottle").
      if (/[a-z]{3}/i.test(text.replace(/f\s?cfa/gi, ''))) words.push(...numbers.splice(0), text);
      return;
    }
    // Name and price in one piece: "SAVON AZUR 400G 650".
    const tail = /^(.*[a-z)].*?)\s+((?:\d[\d\s.,]*)(?:\s*(?:f\s?cfa|xaf|f))?)$/i.exec(text);
    if (tail && !numbers.length && cell === cells.at(-1)) {
      words.push(tail[1]);
      numbers.push(tail[2]);
      return;
    }
    if (/[a-z]/i.test(text) || words.length) words.push(text);
  });
  return { description: words.join(' ').replace(/\s+/g, ' ').trim(), before, numbers, left: cells[0]?.x ?? 0 };
}

/** All ways to read "20 5 200 104000" as whole numbers, keeping separate cells apart. */
function readings(cells: string[]): Array<Array<{ value: number; percent: boolean }>> {
  let all: Array<Array<{ value: number; percent: boolean }>> = [[]];
  for (const cell of cells) {
    const percent = /%/.test(cell);
    const groups = cell.replace(/f\s?cfa|xaf|eur|usd|[€$%]|\bf\b/gi, ' ').trim().split(/\s+/).filter((g) => /\d/.test(g));
    const options: Array<Array<{ value: number; percent: boolean }>> = [];
    const walk = (at: number, sofar: Array<{ value: number; percent: boolean }>) => {
      if (at === groups.length) {
        options.push(sofar);
        return;
      }
      let text = '';
      for (let end = at; end < groups.length; end++) {
        if (end > at && (!/^\d{3}(?:[.,]\d{1,2})?$/.test(groups[end]) || !/^\d{1,3}$/.test(groups[at]) || /[.,]\d{1,2}$/.test(groups[end - 1]))) break;
        text += (end > at ? ' ' : '') + groups[end];
        const value = toNumber(text);
        if (value !== null) walk(end + 1, [...sofar, { value, percent }]);
      }
    };
    walk(0, []);
    if (options.length) all = all.flatMap((a) => options.slice(0, 40).map((o) => [...a, ...o])).slice(0, 400);
  }
  return all;
}

type Reading = { quantity: number; unitPrice: number; amount: number; taxRate?: number; exact: boolean; score: number };

const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.006);

/** Finds which number is the quantity, the price and the amount: quantity × price must give the amount. */
function solve(cells: string[], order: Role[]): Reading | null {
  let best: Reading | null = null;
  const keep = (r: Reading) => {
    if (!best || r.score > best.score) best = r;
  };
  const priceFirst = order.indexOf('price') >= 0 && order.indexOf('price') < order.indexOf('quantity');
  for (const numbers of readings(cells)) {
    const n = numbers.length;
    // "1 450" is one number unless splitting it makes the sum work.
    const cut = (n - cells.length) * 15;
    const taxFrom = (skip: number[]) => {
      const rest = numbers.filter((_, i) => !skip.includes(i));
      return rest.find((r) => r.percent)?.value ?? (order.includes('tax') ? rest.find((r) => r.value <= 40)?.value : undefined);
    };
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        for (let k = j + 1; k < n; k++) {
          if (numbers[i].percent || numbers[j].percent || numbers[k].percent) continue;
          const [quantity, unitPrice] = priceFirst ? [numbers[j].value, numbers[i].value] : [numbers[i].value, numbers[j].value];
          const amount = numbers[k].value;
          if (!quantity || !unitPrice) continue;
          const taxRate = taxFrom([i, j, k]);
          const withTax = taxRate ? quantity * unitPrice * (1 + taxRate / 100) : NaN;
          if (near(quantity * unitPrice, amount) || near(withTax, amount)) {
            keep({ quantity, unitPrice, amount: quantity * unitPrice, taxRate, exact: true, score: 100 - n - (n - 1 - k) });
          }
        }
      }
    }
    if (n === 2 && !numbers[0].percent && !numbers[1].percent) {
      const [a, b] = [numbers[0].value, numbers[1].value];
      const hasAmount = order.includes('amount');
      if (hasAmount && order.includes('quantity') && !order.includes('price') && a > 0) {
        keep({ quantity: a, unitPrice: b / a, amount: b, exact: false, score: 40 - cut });
      } else if (hasAmount && order.includes('price') && !order.includes('quantity') && a > 0) {
        const quantity = Math.max(1, Math.round((b / a) * 100) / 100);
        keep({ quantity, unitPrice: a, amount: b, exact: near(quantity * a, b), score: 40 - cut });
      } else if (a > 0 && a < 10_000) {
        keep({ quantity: a, unitPrice: b, amount: a * b, exact: false, score: 30 - cut });
      }
    }
    if (n === 1) keep({ quantity: 1, unitPrice: numbers[0].value, amount: numbers[0].value, exact: false, score: 20 });
    if (n >= 3) {
      // Nothing multiplies: trust the last number, the amount.
      const last = numbers[n - 1].value;
      keep({ quantity: 1, unitPrice: last, amount: last, taxRate: taxFrom([n - 1]), exact: false, score: 5 });
    }
  }
  return best;
}

/** Titles of the columns, also when several were read as one piece ("Qté P.U. Montant"). */
function headerOf(row: Row): Role[] | null {
  const text = plain(row.text);
  const found = HEADERS.map(([pattern, role]) => ({ role, at: text.search(pattern) })).filter((f) => f.at >= 0);
  const roles = found.sort((a, b) => a.at - b.at).map((f) => f.role);
  const numeric = roles.filter((r): r is Role => r !== 'description');
  const isHeader = numeric.length >= 2 || (roles.includes('description') && numeric.length >= 1);
  return isHeader && !/\d{3}/.test(text) ? numeric : null;
}

/** "RIZ 5KG x2", "2 x RIZ 5KG": how many, and the name without it. */
function countInName(name: string): { quantity: number; description: string } {
  const after = /^(.*\S)\s+[x×*]\s?(\d{1,3})$/i.exec(name) ?? /^(.*\S)\s+(\d{1,3})\s?[x×]$/i.exec(name);
  if (after) return { quantity: Number(after[2]), description: after[1] };
  const before = /^(\d{1,3})\s?[x×*]\s*([a-zà-ÿ].+)$/i.exec(name);
  if (before) return { quantity: Number(before[1]), description: before[2] };
  return { quantity: 1, description: name };
}

/** The run of neighbouring items that adds up to the total; the rest was something else. */
export function linesAddingUpTo(amounts: number[], total: number): [number, number] | null {
  for (let size = amounts.length; size > 0; size--) {
    for (let from = 0; from + size <= amounts.length; from++) {
      const sum = amounts.slice(from, from + size).reduce((a, b) => a + b, 0);
      if (Math.abs(sum - total) <= 2) return [from, from + size];
    }
  }
  return null;
}

/** An article number, such as "A12" or "10-442". */
const isCode = (text: string) => /\d/.test(text) && /^[A-Za-z0-9./-]{1,14}$/.test(text.trim());

export type FoundLines = { amounts: number[]; lines: ReadLine[]; sum: number; hasHeader: boolean; start: number; end: number };

export function findLines(rows: Row[]): FoundLines {
  const header = rows.findIndex((row) => headerOf(row) !== null && !TOTALS_ROW.test(plain(row.text)));
  const order = header >= 0 ? (headerOf(rows[header]) as Role[]) : [];
  const codes = header >= 0 && /^\W*(ref|code|sku|art\b|n[°o]|#)/.test(plain(rows[header].text));
  const start = header + 1;
  let end = rows.findIndex((row, i) => i >= start && TOTALS_ROW.test(plain(row.text)) && amountsIn(row.text).length > 0);
  if (end < 0) end = rows.length;

  const lines: ReadLine[] = [];
  const amounts: number[] = [];
  let lastLeft = 0;
  let extra = 0;
  // Text without numbers, just above: the name of the next item when its numbers stand between two lines.
  let loose: { row: number; text: string; left: number; joined: boolean } | null = null;
  let lastRow = header;
  /** Is the loose line just above row `i` nearer to it than to the item before? Then it is the start of its name. */
  const startsName = (i: number) => {
    if (header < 0 || !loose || loose.row !== i - 1 || rows[i].page !== rows[loose.row].page) return false;
    const [before, here, after] = [lastRow, loose.row, i].map((r) => rows[r].cells[0].y);
    const gap = after - here;
    return gap < rows[i].cells[0].h * 2 && (rows[lastRow].page !== rows[i].page || gap < (here - before) * 0.85);
  };
  /** Takes the loose line away from the item it was added to. */
  const takeLoose = () => {
    const previous = lines.at(-1);
    if (loose?.joined && previous) previous.description = previous.description.slice(0, -loose.text.length).trim();
    return loose?.text ?? '';
  };
  for (let i = start; i < end; i++) {
    const row = rows[i];
    const text = plain(row.text);
    if (header < 0 && (NOT_AN_ITEM.test(text) || /^[\W_]*$/.test(text))) continue;
    if (header >= 0 && headerOf(row)) continue; // the titles again on the next page
    const cells = codes && row.cells.length > 2 && isCode(row.cells[0].text) ? row.cells.slice(1) : row.cells;
    const { description, before: ahead, numbers, left } = split(cells);
    if (!/[a-z]{2}/i.test(description)) {
      const cellsOnly = ahead.length ? ahead : numbers;
      const alone = header >= 0 && cellsOnly.length > 1 ? solve(cellsOnly, order) : null;
      if (alone?.exact && loose && loose.row === i - 1 && alone.unitPrice > 0) {
        lines.push({
          description: takeLoose(),
          quantity: alone.quantity,
          unitPrice: Math.round(alone.unitPrice * 100) / 100,
          ...(alone.taxRate !== undefined ? { taxRate: alone.taxRate } : {}),
        });
        amounts.push(alone.amount);
        lastRow = i;
        lastLeft = loose.left;
        extra = 0;
      }
      continue;
    }
    // A number in front counts only when it makes the sum work, or when the quantity column is there.
    const whole = ahead.length && numbers.length ? solve([...ahead, ...numbers], order) : null;
    const found = whole && (whole.exact || order[0] === 'quantity') ? whole : numbers.length ? solve(numbers, order) : null;
    if (!found) {
      // The rest of a long name, on its own line under the item.
      const before = lines.at(-1);
      if (header >= 0 && before && extra < 2 && Math.abs(left - lastLeft) < (row.cells[0] as Box).h * 3 && !/:/.test(description)) {
        before.description = `${before.description} ${description}`.slice(0, 250);
        extra++;
        loose = { row: i, text: description, left, joined: true };
      } else loose = { row: i, text: description, left, joined: false };
      continue;
    }
    if (found.unitPrice <= 0) continue;
    const named = found.quantity === 1 ? countInName(description) : { quantity: found.quantity, description };
    const unitPrice = found.quantity === 1 && named.quantity > 1 ? found.unitPrice / named.quantity : found.unitPrice;
    const firstPart = startsName(i) ? `${takeLoose()} ` : '';
    lines.push({
      description: firstPart + named.description.replace(/^[\d]{1,3}[.)]?\s+(?=[A-Za-zÀ-ÿ])/, '').slice(0, 250),
      quantity: named.quantity,
      unitPrice: Math.round(unitPrice * 100) / 100,
      ...(found.taxRate !== undefined ? { taxRate: found.taxRate } : {}),
    });
    amounts.push(found.amount);
    lastRow = i;
    lastLeft = left;
    extra = 0;
  }
  return { lines, amounts, sum: amounts.reduce((a, b) => a + b, 0), hasHeader: header >= 0, start, end };
}
