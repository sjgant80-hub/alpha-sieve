// THE COUNTING-FUNCTION PIN (round 5). Round 4's red: number variance at L = 20 was 2.55 against GUE's 0.52, because nothing
// constrains the counting function N(x) at long wavelengths; local kicks cannot create rigidity.
// The pin works in GAP space, which makes it monotone by construction. Let g_i = x_{i+1} - x_i and gbar the mean gap. The local mean gap
//     m_i = (box average of g over indices i-W .. i+W)
// drifts away from gbar on long scales; that drift IS the long-wavelength density fluctuation. Rescale every gap by the factor
//     g_i' = g_i * (1 - gamma * (m_i - gbar) / m_i)        so that the local mean gap is pulled toward gbar
// and rebuild positions by cumulative sum (then rescale so the total length is unchanged). g_i' > 0 whenever gamma <= 1, so points can
// never reorder; gap RATIOS inside a window are untouched, so the local statistics and the Bragg peaks are preserved.
// gamma = 0 is the identity; gamma = 1 flattens the density at scales >= W.

export const MAX_N = 200000;

// centred box mean over indices [i-W, i+W], clipped at the ends (prefix sums: O(N))
export function movingAverage(v, W) {
  if (!Array.isArray(v) || v.length < 1 || v.length > MAX_N || !Number.isInteger(W) || W < 0 || v.some((x) => !Number.isFinite(x))) return null;
  const n = v.length, pre = new Array(n + 1).fill(0);
  v.forEach((x, i) => { pre[i + 1] = pre[i] + x; });
  return v.map((_, i) => { const a = Math.max(0, i - W), b = Math.min(n - 1, i + W); return (pre[b + 1] - pre[a]) / (b - a + 1); });
}

// the pinned positions; null if the input is malformed
export function pinCounting(xs, o) {
  const p = o && typeof o === 'object' ? o : {};
  const W = p.W === undefined ? 20 : p.W, gamma = p.gamma === undefined ? 1 : p.gamma;
  if (!Array.isArray(xs) || xs.length < 3 || xs.length > MAX_N || xs.some((v) => !Number.isFinite(v))) return null;
  if (!(typeof gamma === 'number' && gamma >= 0 && gamma <= 1)) return null;
  for (let i = 1; i < xs.length; i++) if (!(xs[i] > xs[i - 1])) return null;
  const n = xs.length, g = xs.slice(1).map((x, i) => x - xs[i]), gbar = (xs[n - 1] - xs[0]) / (n - 1);
  const m = movingAverage(g, W);
  if (m === null) return null;
  const g2 = g.map((v, i) => v * (1 - (gamma * (m[i] - gbar)) / m[i]));
  const total = g2.reduce((s, v) => s + v, 0), scale = (xs[n - 1] - xs[0]) / total;
  const y = [xs[0]];
  for (let i = 0; i < g2.length; i++) y.push(y[i] + g2[i] * scale);
  return y;
}
