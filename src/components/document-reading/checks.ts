import type { ReadDocument } from '@/lib/document-reading/types';

const amount = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** What a person should look at, once the lines are in the form and add up to `formTotal`. */
export function readingChecks(document: ReadDocument, formTotal: number): string[] {
  const notes: string[] = [];
  if (!document.lines.length) notes.push('The lines could not be read. Add them by hand.');
  if (document.linesFromTotal) notes.push('The separate lines could not be read, so the total was put on one line.');
  if (document.total === undefined) {
    if (document.lines.length) notes.push('The total on the document could not be read, so the lines could not be checked against it.');
  } else if (document.lines.length && Math.abs(formTotal - document.total) > Math.max(2, document.total * 0.001)) {
    notes.push(`The document says ${amount(document.total)} in total, but these lines add up to ${amount(formTotal)}.`);
  }
  return notes;
}
