/**
 * How far a photographed page is turned, in degrees (positive: it falls to the right). Lines of text
 * make dark stripes; at the right angle the stripes and the gaps between them are the sharpest.
 * `gray` is one byte per pixel; about 600 pixels wide is enough.
 */
export function findTilt(gray: Uint8Array | Uint8ClampedArray, width: number, height: number): number {
  // Text is darker than its surroundings. Comparing with the neighbourhood copes with shadows.
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += gray[y * width + x];
      sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row;
    }
  }
  const reach = Math.max(6, Math.round(width / 60));
  const xs: number[] = [];
  const ys: number[] = [];
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - reach);
    const bottom = Math.min(height, y + reach + 1);
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - reach);
      const right = Math.min(width, x + reach + 1);
      const sum =
        sums[bottom * (width + 1) + right] - sums[top * (width + 1) + right] - sums[bottom * (width + 1) + left] + sums[top * (width + 1) + left];
      if (gray[y * width + x] < sum / ((bottom - top) * (right - left)) - 14) {
        xs.push(x);
        ys.push(y);
      }
    }
  }
  if (xs.length < 200) return 0;
  const every = Math.max(1, Math.floor(xs.length / 40_000));
  const bins = new Float64Array(height + 2 * width);
  const sharpness = (degrees: number) => {
    const slope = Math.tan((degrees * Math.PI) / 180);
    bins.fill(0);
    for (let i = 0; i < xs.length; i += every) bins[Math.round(ys[i] - slope * xs[i]) + width]++;
    let score = 0;
    for (let i = 1; i < bins.length; i++) score += (bins[i] - bins[i - 1]) ** 2;
    return score;
  };
  let best = 0;
  let bestScore = sharpness(0) * 1.02;
  const look = (from: number, to: number, step: number) => {
    for (let angle = from; angle <= to; angle += step) {
      const score = sharpness(angle);
      if (score > bestScore) [best, bestScore] = [angle, score];
    }
  };
  look(-12, 12, 0.5);
  look(best - 0.4, best + 0.4, 0.1);
  return Math.abs(best) < 0.15 ? 0 : best;
}
