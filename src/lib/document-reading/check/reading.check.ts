/**
 * Checks the rules that turn the words of a document into the fields of an invoice.
 * `samples.json` holds what was read from invented French and English documents: as a PDF, as a clean
 * picture and as a poor phone photo, each with the right answers.
 * Run: npx tsx src/lib/document-reading/check/reading.check.ts
 */
import { bestMatch, likeness } from '../match';
import { understand } from '../understand';
import { amountsIn, datesIn, toNumber } from '../values';
import samples from './samples.json';

let failed = 0;
const equal = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.error(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
};
const letters = (text = '') => text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

for (const [text, value] of [
  ['104 000', 104000], ['104.000', 104000], ['104,000', 104000], ['104000', 104000], ['1,234.50', 1234.5], ['1 234,50', 1234.5],
  ['293 653 FCFA', 293653], ['XAF599,095', 599095], ['$24.99', 24.99], ['1O 5OO', 10500], ['INV-10', null], ['', null],
] as Array<[string, number | null]>) equal(`number "${text}"`, toNumber(text), value);
equal('percent is not an amount', amountsIn('TVA 19,25% 47 403'), [47403]);
equal('phone is not an amount', amountsIn('+237677123456'), []);
for (const [text, value] of [
  ['14/12/2026', '2026-12-14'], ['14.12.26', '2026-12-14'], ['2026-12-14', '2026-12-14'], ['12/14/2026', '2026-12-14'],
  ['3 December 2026', '2026-12-03'], ['Dec 3, 2026', '2026-12-03'], ['1er février 2027', '2027-02-01'], ['9 août 2026', '2026-08-09'],
  ['31/02/2026', undefined], ['677 12 34 56', undefined],
] as Array<[string, string | undefined]>) equal(`date "${text}"`, datesIn(text)[0]?.value, value);

const suppliers = ['Bluewave Supplies', 'Blue Water Ltd', 'Imprimerie du Wouri SARL', 'Tradex'];
const same = (s: string) => s;
equal('company form does not matter', bestMatch('BLUEWAVE SUPPLIES LTD', suppliers, same), 'Bluewave Supplies');
equal('a lost space does not matter', bestMatch('Imprimeriedu Wouri', suppliers, same), 'Imprimerie du Wouri SARL');
equal('unsure means no match', bestMatch('Blue Sky', suppliers, same), undefined);
equal('nothing to compare', likeness('SARL', 'SARL'), 0);

for (const sample of samples) {
  const boxes = sample.boxes.map(([text, x, y, w, h]) => ({ text: String(text).normalize('NFKC'), x: Number(x), y: Number(y), w: Number(w), h: Number(h), page: 1 }));
  const got = understand(boxes, sample.photo);
  const want = sample.expected as unknown as Record<string, unknown> & { supplier: string; customer?: string; lines: Array<[string, number, number]> };
  equal(`${sample.name}: supplier`, letters(got.supplier?.name), letters(want.supplier));
  if (want.customer) equal(`${sample.name}: customer`, letters(got.customer?.name), letters(want.customer));
  for (const key of ['number', 'date', 'dueDate', 'currency', 'subtotal', 'tax', 'total'] as const) {
    if (want[key] !== undefined) equal(`${sample.name}: ${key}`, got[key], want[key]);
  }
  equal(`${sample.name}: quantities and prices`, got.lines.map((l) => [l.quantity, l.unitPrice]), want.lines.map(([, quantity, price]) => [quantity, price]));
  // The engine itself may confuse O and 0 in a name; the rules cannot repair that.
  const names = (list: string[]) => list.map((n) => letters(n).replace(/0/g, 'o'));
  equal(`${sample.name}: names of the lines`, names(got.lines.map((l) => l.description)), names(want.lines.map(([name]) => name)));
}

equal('an empty page', understand([]).lines, []);
if (failed) {
  console.error(`${failed} checks failed`);
  process.exit(1);
}
console.log(`All checks passed on ${samples.length} documents`);
