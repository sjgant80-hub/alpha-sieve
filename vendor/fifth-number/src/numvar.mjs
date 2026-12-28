// NUMBER VARIANCE — the test that separates "GUE-shaped nearest-neighbour gaps" from GUE rigidity.
// Sigma^2(L) = variance of the number of points in an interval of L mean spacings. Poisson: L. GUE (beta = 2), large L:
// (1/pi^2) (ln(2 pi L) + gamma + 1 - pi^2/8). A lattice with local noise saturates; a Poisson set grows like L.
export const EULER = 0.5772156649015329;

export function gueNumberVariance(L) {
  if (typeof L !== 'number' || !(L > 0.5) || !Number.isFinite(L)) return null;
  return (Math.log(2 * Math.PI * L) + EULER + 1 - (Math.PI * Math.PI) / 8) / (Math.PI * Math.PI);
}

// number variance of a point set at interval length L (in units of the mean spacing), sampling `windows` evenly spaced interval starts
export function numberVariance(xs, L, windows) {
  if (!Array.isArray(xs) || xs.length < 20 || !(L > 0) || !Number.isFinite(L) || !Number.isInteger(windows) || windows < 2 || windows > 100000) return null;
  const n = xs.length, mean = (xs[n - 1] - xs[0]) / (n - 1), len = L * mean;
  const span = xs[n - 1] - xs[0] - len;
  if (!(span > 0)) return null;
  const counts = [];
  let lo = 0, hi = 0;
  for (let w = 0; w < windows; w++) {
    const a = xs[0] + (span * w) / (windows - 1), b = a + len;
    while (xs[lo] < a) lo++;                                  // xs[n] is undefined: the comparison is false and the scan stops
    if (hi < lo) hi = lo;
    while (xs[hi] < b) hi++;
    counts.push(hi - lo);
  }
  const m = counts.reduce((s, v) => s + v, 0) / counts.length;
  return counts.reduce((s, v) => s + (v - m) * (v - m), 0) / counts.length;
}
