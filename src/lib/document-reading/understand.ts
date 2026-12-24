import { findLines, linesAddingUpTo, NOT_AN_ITEM, TOTALS_ROW } from './lines';
import { toRows } from './rows';
import type { Box, ReadDocument, ReadParty, Row } from './types';
import { amountsIn, currencyIn, datesIn, plain, toNumber } from './values';

const DUE = /echeance|\bdue\b|payable|pay\s*(by|before)|date\s*limite|a\s*regler|expir/;
const CUSTOMER = /bill(?:ed)?\s*to|invoice\s*to|sold\s*to|ship\s*to|facture\s*a\b|adresse?\s*a\b|\bdoit\b|\bclient\b|\bcustomer\b|destinataire|a\s*l'attention/;
const TITLE = /^\W*(facture|invoice|recu|receipt|ticket|bill|note|proforma|devis|duplicata?|copie|original|tax invoice|cash receipt|sales receipt|avoir|credit note|bon de (livraison|commande))\b/;
const COMPANY = /\b(sarl|s\.a\.r\.l|suarl|sarlu|s\.?a\.?s?|ltd|limited|llc|plc|inc|corp|gmbh|ets|etablissements?|gie|group|groupe|societe|company|co\.|enterprises?|services?|supermarche|boutique|shop|store|pharmacie|quincaillerie|restaurant|hotel|cabinet|imprimerie|librairie|garage|boulangerie)\b/;
const NUMBER_LABEL = /(?:facture|invoice|fact|inv|recu|receipt|ticket|bill|piece|document|proforma|ref(?:erence)?)\b\s*(?:\b(?:n[°ºo]?|nr|num(?:ero)?|number|no|id|ref)\b|[#°º])?\s*[.:#°º-]*\s*|\bn\s?[°º]\s*[.:]?\s*|^\W*(?:numero|number|no|num)\b\s*[.:°]*\s*/g;

const inYears = (value: number) => value >= 1990 && value <= 2100 && Number.isInteger(value);

/** The same column, one row lower: some forms print the value under its title. */
function below(rows: Row[], at: number, cell: Box): Box | undefined {
  const next = rows[at + 1];
  if (!next || next.page !== rows[at].page) return undefined;
  return next.cells.find((c) => c.x < cell.x + cell.w + cell.h && c.x + c.w > cell.x - cell.h);
}

function findDates(rows: Row[]): { date?: string; dueDate?: string } {
  let date: string | undefined;
  let dueDate: string | undefined;
  let any: string | undefined;
  rows.forEach((row, r) => {
    row.cells.forEach((cell, c) => {
      let from = 0;
      for (const found of datesIn(cell.text)) {
        const inCell = plain(cell.text).slice(from, found.index);
        from = found.index + found.length;
        let label = inCell.trim();
        if (!/[a-z]{3}/.test(label) && c > 0) label = plain(row.cells[c - 1].text);
        if (!/[a-z]{3}/.test(label) || datesIn(label).length) {
          const above = rows[r - 1]?.cells.find((a) => a.x < cell.x + cell.w && a.x + a.w > cell.x);
          if (above && !datesIn(above.text).length) label = plain(above.text);
        }
        if (DUE.test(label)) dueDate ??= found.value;
        else if (/date|emis|issued|\ble\b/.test(label)) date ??= found.value;
        else any ??= found.value;
      }
    });
  });
  date ??= any;
  // A second, later date whose label could not be read is nearly always the due date.
  if (!dueDate && date && any && any > date) dueDate = any;
  return { date, dueDate: dueDate && date && dueDate < date ? undefined : dueDate };
}

function findNumber(rows: Row[]): string | undefined {
  const good = (raw: string | undefined) => {
    const value = raw?.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
    if (!value || value.length < 2 || value.length > 30 || !/\d/.test(value)) return undefined;
    if (datesIn(value).length || inYears(Number(value))) return undefined;
    return value;
  };
  const value = /^[A-Za-z0-9][A-Za-z0-9/_.-]*/;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].cells.length; c++) {
      const cell = rows[r].cells[c];
      const text = plain(cell.text);
      if (CUSTOMER.test(text) || /\brccm\b|\bniu\b|\bt[ei]l\b/.test(text)) continue;
      for (const m of text.matchAll(NUMBER_LABEL)) {
        const rest = cell.text.slice((m.index ?? 0) + m[0].length).trim();
        const direct = good(value.exec(rest)?.[0]);
        if (direct) return direct;
        if (rest) continue;
        const right = rows[r].cells[c + 1];
        const beside = right && good(value.exec(right.text.trim())?.[0]);
        if (beside) return beside;
        const under = below(rows, r, cell);
        const lower = under && good(value.exec(under.text.trim())?.[0]);
        if (lower && /n[°ºo]|num|#|ref/.test(m[0])) return lower;
      }
    }
  }
  return undefined;
}

/** The amount that belongs to a label: on the same row, or alone on the next one. */
function amountAt(rows: Row[], r: number): number | undefined {
  const own = amountsIn(rows[r].text).at(-1);
  if (own !== undefined) return own;
  const next = rows[r + 1];
  return next && !/[a-z]{3}/i.test(next.text.replace(/f\s?cfa|xaf|eur|usd/gi, '')) ? amountsIn(next.text).at(-1) : undefined;
}

function findTotals(rows: Row[]) {
  let subtotal: number | undefined;
  let tax: number | undefined;
  let taxRate: number | undefined;
  let total: number | undefined;
  let strength = 0;
  rows.forEach((row, r) => {
    const t = plain(row.text);
    if (/arrete|\bsomme de\b/.test(t)) return;
    if (/sub\s*-?\s*total|sous\s*-?\s*total|(total|montant|net)\s*\(?h\.?\s?t\b/.test(t)) {
      subtotal ??= amountAt(rows, r);
      return;
    }
    if (/(\btva\b|t\.v\.a|\bvat\b|\btax(e|es)?\b)/.test(t) && !/total\s*t\.?t\.?c|tax\s*(id|number|payer)|invoice|\bniu\b|incl/.test(t)) {
      if (TOTALS_ROW.test(t) || /%/.test(t)) {
        const rate = /(\d{1,2}(?:[.,]\d{1,3})?)\s*%/.exec(t)?.[1];
        if (rate) taxRate ??= Number(rate.replace(',', '.'));
        tax ??= amountAt(rows, r);
      }
      return;
    }
    const strong = /t\.?t\.?c\b|net\s*a\s*payer|(amount|total|balance)\s*due|grand\s*total|total\s*(a\s*payer|general)|montant\s*(total|a payer)/.test(t);
    const weak = /\btotal\b/.test(t) && !/articles?\b|items?\b|\bqty\b|quantit|\bqte/.test(t);
    const level = strong ? 2 : weak ? 1 : 0;
    if (level && level >= strength) {
      const amount = amountAt(rows, r);
      if (amount !== undefined) [total, strength] = [amount, level];
    }
  });
  return { subtotal, tax, taxRate, total };
}

function contactIn(text: string): Omit<ReadParty, 'name'> {
  const email = /[\w.+-]+@[\w-]+\.[\w.-]+\w/.exec(text)?.[0];
  const phone = /(?:t[ée]l[^\d+]{0,12}|phone[^\d+]{0,6}|mobile[^\d+]{0,6}|whatsapp[^\d+]{0,6})(\+?[\d][\d\s().-]{6,18}\d)/i.exec(text)?.[1];
  const taxId = /\b(?:niu|n\.i\.u|tax\s*id|nif|vat\s*(?:no|number|id))\b[\s.:°n-]*([A-Z0-9]{8,16})\b/i.exec(text)?.[1];
  return {
    ...(email ? { email } : {}),
    ...(phone ? { phone: phone.replace(/[^\d+]/g, '') } : {}),
    ...(taxId ? { taxId } : {}),
  };
}

function findParties(rows: Row[], tableStart: number): { supplier?: ReadParty; customer?: ReadParty } {
  const top = rows.slice(0, tableStart > 1 ? tableStart - 1 : Math.min(rows.length, 14));
  const theirs = new Set<Box>();
  let customer: string | undefined;
  let label: { x: number; w: number; h: number; left: number } | undefined;
  top.forEach((row, r) => {
    for (const cell of row.cells) {
      const t = plain(cell.text);
      const m = CUSTOMER.exec(t);
      if (m && !TITLE.test(t.slice(0, m.index + 3)) || (m && /facture\s*a\b/.test(m[0]))) {
        const rest = cell.text.slice((m?.index ?? 0) + (m?.[0].length ?? 0)).replace(/^[\s:.-]+/, '').replace(/^(n[°o]|name|nom)\s*[:.]?\s*/i, '').trim();
        theirs.add(cell);
        label = { x: cell.x, w: cell.w, h: cell.h, left: 4 };
        if (/[a-z]{2}/i.test(rest)) customer ??= rest;
        else {
          const beside = row.cells[row.cells.indexOf(cell) + 1];
          const under = below(top, r, cell);
          const name = under && !NOT_AN_ITEM.test(plain(under.text)) ? under : beside;
          if (name && /[a-z]{2}/i.test(name.text) && !datesIn(name.text).length) customer ??= name.text;
        }
      } else if (label && label.left > 0 && cell.x < label.x + label.w + label.h && cell.x + cell.w > label.x - label.h) {
        theirs.add(cell); // address of the customer, under the label
      }
    }
    if (label && !row.cells.some((c) => CUSTOMER.test(plain(c.text)))) label.left--;
  });

  let best: { cell: Box; score: number } | undefined;
  const tallest = Math.max(...top.flatMap((row) => row.cells.map((c) => c.h)), 1);
  top.forEach((row, r) => {
    row.cells.forEach((cell) => {
      const t = plain(cell.text).trim();
      if (theirs.has(cell) || TITLE.test(t) || NOT_AN_ITEM.test(t) || t.length < 3 || t.length > 70) return;
      if ((t.match(/[a-z]/g) ?? []).length < 3 || datesIn(t).length || toNumber(t) !== null || /^(rue|avenue|bd|boulevard|quartier|street|road)\b/.test(t)) return;
      const score = (cell.h / tallest) * 4 + (COMPANY.test(t) ? 3 : 0) - r * 0.45 - (/:/.test(t) ? 2 : 0) - (/\d/.test(t) ? 1 : 0) - (/,/.test(t) ? 1 : 0);
      if (!best || score > best.score) best = { cell, score };
    });
  });

  const text = top.flatMap((row) => row.cells.filter((c) => !theirs.has(c)).map((c) => c.text)).join('\n');
  const theirText = [...theirs].map((c) => c.text).join('\n');
  const clean = (name: string) => name.replace(/^[\W_]+|[\s:;,|-]+$/g, '').slice(0, 100);
  return {
    supplier: best ? { name: clean(best.cell.text), ...contactIn(text) } : undefined,
    customer: customer ? { name: clean(customer), ...contactIn(theirText) } : undefined,
  };
}

const round = (n: number) => Math.round(n * 100) / 100;
const close = (a: number | undefined, b: number | undefined) =>
  a !== undefined && b !== undefined && Math.abs(a - b) <= Math.max(2, Math.abs(b) * 0.006);

/** Turns the words on the pages into the fields of an invoice or a receipt, in French or English. */
export function understand(boxes: Box[], photo = false): ReadDocument {
  const rows = toRows(boxes, photo);
  const text = rows.map((r) => r.text).join('\n');
  const found = findLines(rows);
  const totals = findTotals(rows);
  let { subtotal, tax, total } = totals;
  let rate = totals.taxRate;

  // The three figures check each other: a missing one follows from the other two.
  if (total === undefined && subtotal !== undefined) total = round(subtotal + (tax ?? 0));
  if (subtotal === undefined && total !== undefined && tax !== undefined) subtotal = round(total - tax);
  if (tax === undefined && total !== undefined && subtotal !== undefined && total > subtotal) tax = round(total - subtotal);
  if (rate === undefined && tax && subtotal) {
    const worked = (tax / subtotal) * 100;
    rate = Math.abs(worked - 19.25) < 0.1 ? 19.25 : round(worked);
  }

  let lines = found.lines;
  let linesFromTotal = false;
  let sum = found.sum;
  if (!found.hasHeader) {
    // Without a table there is little to go on, so the items must add up to what the document says.
    const run =
      (total !== undefined && linesAddingUpTo(found.amounts, total)) || (subtotal !== undefined && linesAddingUpTo(found.amounts, subtotal)) || null;
    lines = run ? lines.slice(...run) : [];
    sum = run ? found.amounts.slice(...run).reduce((a, b) => a + b, 0) : 0;
  }
  const taxIncluded = !close(sum, subtotal) && close(sum, total);
  if (lines.length) {
    const own = lines.some((l) => l.taxRate !== undefined);
    lines = lines.map((l) => ({ ...l, taxRate: taxIncluded ? 0 : own ? (l.taxRate ?? 0) : tax === 0 ? 0 : (rate ?? (total !== undefined ? 0 : undefined)) }));
  } else if (total !== undefined && total > 0) {
    const net = subtotal !== undefined && subtotal < total ? subtotal : total;
    lines = [{ description: '', quantity: 1, unitPrice: net, taxRate: net < total ? (rate ?? 0) : 0 }];
    linesFromTotal = true;
  }

  const { supplier, customer } = findParties(rows, found.hasHeader ? found.start : 0);
  return {
    supplier,
    customer,
    number: findNumber(rows),
    ...findDates(rows),
    currency: currencyIn(text),
    lines: lines.map((l) => (l.taxRate === undefined ? { description: l.description, quantity: l.quantity, unitPrice: l.unitPrice } : l)),
    ...(linesFromTotal ? { linesFromTotal } : {}),
    subtotal,
    tax,
    total,
    text,
  };
}
