import { plain } from './values';

const NOISE = /\b(sarl|suarl|sarlu|sas|sa|ltd|limited|llc|plc|inc|corp|ets|etablissements?|societe|company|co|the|le|la|les|et|and)\b/g;
const key = (name: string) => plain(name).replace(/\./g, '').replace(NOISE, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

/** Share of letter pairs two names have in common, from 0 to 1. Forgives a few letters read wrongly. */
export function likeness(a: string, b: string): number {
  // Photos often lose the spaces between words.
  const [x, y] = [key(a), key(b)].map((k) => k.replace(/ /g, ''));
  if (!x || !y) return 0;
  if (x === y) return 1;
  const pairs = (s: string) => Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2));
  const left = pairs(x);
  const right = pairs(y);
  const total = left.length + right.length;
  const shared = left.filter((p) => {
    const at = right.indexOf(p);
    if (at >= 0) right.splice(at, 1);
    return at >= 0;
  }).length;
  return total ? (2 * shared) / total : 0;
}

/** The entry of a list that is almost certainly this name. Unsure means none: a wrong one is worse. */
export function bestMatch<T>(name: string | undefined, list: T[], nameOf: (item: T) => string): T | undefined {
  if (!name) return undefined;
  const ranked = list.map((item) => ({ item, score: likeness(name, nameOf(item)) })).sort((a, b) => b.score - a.score);
  const [first, second] = ranked;
  if (!first || first.score < 0.78) return undefined;
  return second && first.score < 1 && first.score - second.score < 0.05 ? undefined : first.item;
}
