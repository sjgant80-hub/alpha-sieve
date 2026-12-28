// ROUND 4 — TRAINING. Round 3's red: a window fitted to a list of targets interpolates but does not extrapolate.
// The geometric fix: composites are OFF the axes of the exponent lattice (m has two or more non-zero entries), prime powers are ON them
// (m = j e_i). With a smooth Gaussian window the leakage from an axis peak to an off-axis peak is the window's Fourier transform at
// the internal-space distance between them, which is bounded below by the geometry — not by how many targets were fitted.
// So the weights are   w_j = G(n_perp_j) * sum_{prime powers p^e, any e} amp(p^e) cos(ln(p^e) x_j)      (axis modulation only; no composite is
// ever listed) and the one thing TRAINED is the window width sigma, selected on a validation band and reported on a test band.
import * as P from './primecut.mjs';
import * as D from './design.mjs';
import { band } from './look3.mjs';

// axis-modulated weights for a Gaussian-windowed set c (from cutPrime with sigma): every prime power of the k generators up to bound B
export function axisWeights(c, k, B) {
  if (!c || !Array.isArray(c.xs) || !Array.isArray(c.ws) || c.xs.length !== c.ws.length || c.xs.length < 8) return null;
  const T = D.targets(k, B);
  if (T === null) return null;
  const axes = T.filter((t) => t.prime !== 0).map((t) => ({ u: Math.log(t.n), a: D.amplitude(t) }));
  const ws = c.xs.map((x, j) => c.ws[j] * axes.reduce((s, t) => s + t.a * Math.cos(t.u * x), 0));
  return { xs: c.xs, ws, r: c.r, axes: axes.length };
}

// train: for each candidate sigma build the set (radius 3 sigma), modulate, and measure the three bands
export function evaluateSigma(k, sigma, X, bands, B) {
  if (!Array.isArray(bands) || bands.length < 1) return null;                  // a bad sigma is refused by cutPrime below
  const c = P.cutPrime(k, { X, sigma, radius: 3 * sigma });
  if (c === null) return null;
  const m = axisWeights(c, k, B);
  if (m === null) return null;
  const out = bands.map(([lo, hi]) => band(m, k, lo, hi));
  if (out.some((b) => b === null)) return null;
  return { sigma, N: c.xs.length, r: c.r, set: m, bands: out };
}

// the selection rule, fixed in advance: highest AUC on the validation band, ties broken by the smaller composite leakage there
export function selectSigma(rows, valIndex) {
  if (!Array.isArray(rows) || rows.length < 1) return null;                     // a bad valIndex finds no band, which is refused below
  if (rows.some((r) => !r || !Array.isArray(r.bands) || !r.bands[valIndex])) return null;
  let best = rows[0];
  for (const r of rows.slice(1)) {
    const a = r.bands[valIndex], b = best.bands[valIndex];
    if (a.auc > b.auc || (a.auc === b.auc && a.maxCompositeOverBg < b.maxCompositeOverBg)) best = r;
  }
  return best;
}
