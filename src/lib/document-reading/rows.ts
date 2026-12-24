import type { Box, Row } from './types';

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

type Slopes = (y: number) => number;

/**
 * How much the text still climbs or falls per pixel to the right, after the photo was turned straight.
 * A photo taken at an angle leans differently at the top and at the bottom, so the slope may change on
 * the way down. Keeps the slopes that put the most boxes on common lines.
 */
export function pageSlopes(boxes: Box[], textHeight: number): Slopes {
  const straight: Slopes = () => 0;
  if (boxes.length < 4) return straight;
  const top = Math.min(...boxes.map((b) => b.y));
  const length = Math.max(...boxes.map((b) => b.y + b.h)) - top || 1;
  const centre = (Math.min(...boxes.map((b) => b.x)) + Math.max(...boxes.map((b) => b.x + b.w))) / 2;
  const score = (at: Slopes) => {
    const levels = boxes.map((b) => b.y + b.h / 2 - at(b.y) * (b.x + b.w / 2 - centre)).sort((a, b) => a - b);
    let sum = 0;
    for (let i = 0; i < levels.length; i++) {
      for (let j = i + 1; j < levels.length && levels[j] - levels[i] < textHeight; j++) {
        sum += 1 - (levels[j] - levels[i]) / textHeight;
      }
    }
    return sum;
  };
  let best = straight;
  let bestScore = score(straight) * 1.03 + 0.8; // a straight page wins a near tie
  for (let middle = -0.045; middle <= 0.0451; middle += 0.003) {
    for (let change = -0.06; change <= 0.0601; change += 0.01) {
      const slopes: Slopes = (y) => middle + change * ((y - top) / length - 0.5);
      const s = score(slopes) * (1 - Math.abs(change) * 0.3);
      if (s > bestScore) [best, bestScore] = [slopes, s];
    }
  }
  return best;
}

/** Neighbours closer than a space belong together: a PDF often stores every word on its own. */
function joinCells(cells: Box[], textHeight: number): Box[] {
  const joined: Box[] = [];
  for (const cell of cells) {
    const last = joined.at(-1);
    const gap = last ? cell.x - (last.x + last.w) : Infinity;
    // A title is larger than the rest, and so are the spaces in it.
    const size = last ? Math.max(textHeight, Math.min(last.h, cell.h)) : textHeight;
    if (last && gap < size * 0.7) {
      last.text += (gap > textHeight * 0.12 && !/\s$/.test(last.text) ? ' ' : '') + cell.text;
      last.w = Math.max(last.w, cell.x + cell.w - last.x);
      last.h = Math.max(last.h, cell.h);
    } else {
      joined.push({ ...cell });
    }
  }
  return joined.map((c) => ({ ...c, text: c.text.replace(/\s+/g, ' ').trim() }));
}

/** Puts the boxes of each page back into lines of text, top to bottom. `photo`: the page may lean. */
export function toRows(boxes: Box[], photo = false): Row[] {
  const rows: Row[] = [];
  const pages = [...new Set(boxes.map((b) => b.page))].sort((a, b) => a - b);
  for (const page of pages) {
    const own = boxes.filter((b) => b.page === page && b.text.trim());
    if (!own.length) continue;
    // The box around tilted text is taller than the text, more so when it is wide: use the short ones.
    const short = own.filter((b) => b.w < b.h * 8);
    const textHeight = median((short.length > 3 ? short : own).map((b) => b.h));
    const slopes: Slopes = photo ? pageSlopes(own, textHeight) : () => 0;
    const centre = (Math.min(...own.map((b) => b.x)) + Math.max(...own.map((b) => b.x + b.w))) / 2;
    const straight = own
      .map((b) => ({
        box: { ...b, h: Math.max(b.h - Math.abs(slopes(b.y)) * b.w, textHeight * 0.5) },
        at: b.y + b.h / 2 - slopes(b.y) * (b.x + b.w / 2 - centre),
      }))
      .sort((a, b) => a.at - b.at);
    let line: typeof straight = [];
    const close = () => {
      if (!line.length) return;
      const cells = joinCells(line.map((l) => l.box).sort((a, b) => a.x - b.x), textHeight);
      rows.push({ cells, text: cells.map((c) => c.text).join('  '), page });
      line = [];
    };
    for (const item of straight) {
      const mean = line.reduce((sum, l) => sum + l.at, 0) / (line.length || 1);
      if (line.length && item.at - mean > textHeight * 0.55) close();
      line.push(item);
    }
    close();
  }
  return rows;
}
