// ROUND 5 — topology: the counting-function pin under the local kick. Success rule fixed BEFORE the run (RULES5):
//   rigid          : number variance at L = 20 within a factor 2 of the GUE value (round 4: 2.55 vs 0.52 -> red)
//   and the round-4 results still hold: KS-GUE <= 0.1 · every prime peak >= 100x background · test-band AUC >= 0.95.
// (W, gamma) are selected on the FIRST seed's kick and reported on the OTHER seeds, so the reported numbers are held-out kicks.
import * as P from './primecut.mjs';
import * as R from './repel.mjs';
import * as T from './train.mjs';
import * as N from './numvar.mjs';
import * as PN from './pin.mjs';
import { band } from './look3.mjs';

export const RULES5 = { rigidityFactor: 2, ks: 0.1, peaks: 100, extrapolate: 0.95, L: 20 };
export const R4 = { numberVarianceAt20: 2.554, ksGUE: 0.037 };

export function params5(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  return {
    X: Number.isFinite(o.X) ? o.X : 1600,
    k: Number.isInteger(o.k) ? o.k : 4,
    sigma: Number.isFinite(o.sigma) ? o.sigma : 0.85,
    axisBound: Number.isInteger(o.axisBound) ? o.axisBound : 1000,
    kappa: Number.isFinite(o.kappa) ? o.kappa : 0.1,
    noise: Number.isFinite(o.noise) ? o.noise : 0.15,
    seeds: Array.isArray(o.seeds) ? o.seeds : [1, 2, 3],
    Ws: Array.isArray(o.Ws) ? o.Ws : [3, 5, 10, 20, 50],
    gammas: Array.isArray(o.gammas) ? o.gammas : [0.5, 1],
    testBand: Array.isArray(o.testBand) ? o.testBand : [100, 200],
    windows: Number.isInteger(o.windows) ? o.windows : 300,
  };
}

const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;

// the score a configuration is selected on: distance (in logs) of Sigma^2(L=20) from the GUE value
export function rigidityGap(nv20, gue20) {
  if (typeof nv20 !== 'number' || typeof gue20 !== 'number' || !(nv20 > 0) || !(gue20 > 0)) return null;
  return Math.abs(Math.log(nv20 / gue20));
}

// pick the configuration: among those whose FIRST-seed kick still satisfies the round-4 rules (KS and peaks), the one whose Sigma^2(20)
// is closest to GUE in logs; if none satisfies them, the closest overall. A tie keeps the earlier configuration.
export function selectConfig(grid, gue20) {
  if (!Array.isArray(grid) || grid.length < 1 || grid.some((g) => !g || !Array.isArray(g.rows) || !g.rows[0] || !g.rows[0].m || !Array.isArray(g.rows[0].m.nv))) return null;
  const ok = (m) => m.ks <= RULES5.ks && m.minPeakOverBg >= RULES5.peaks;
  const eligible = grid.filter((g) => ok(g.rows[0].m));
  const pool = eligible.length ? eligible : grid;
  const score = (g) => rigidityGap(g.rows[0].m.nv[2], gue20);
  let chosen = pool[0];
  for (const g of pool.slice(1)) if (score(g) < score(chosen)) chosen = g;
  return chosen;
}

export function look5(opts) {
  if (opts === null || typeof opts !== 'object' || !Number.isFinite(opts.X)) return null;
  const p = params5(opts);
  if (p.seeds.length < 2) return null;                                  // held-out kicks need at least two; an empty grid is refused by selectConfig
  const c = P.cutPrime(p.k, { X: p.X, sigma: p.sigma, radius: 3 * p.sigma });
  if (c === null) return null;
  const set = T.axisWeights(c, p.k, p.axisBound);
  if (set === null) return null;
  const primes = P.PRIMES.slice(0, p.k);
  const peakSet = (xs) => primes.map((q) => P.peakNear(xs, set.ws, Math.log(q), 0.01, 0.002));
  const bgOf = (xs) => P.background(xs, set.ws, 0.3, 3, 0.0137);
  const gue20 = N.gueNumberVariance(RULES5.L);
  const p0 = peakSet(set.xs);
  const measure = (xs) => {
    const pr = R.profile(xs), pk = peakSet(xs), bg = bgOf(xs);
    return { ks: pr.ksGUE, variance: pr.variance, below025: pr.below025, minPeakOverBg: Math.min(...pk) / bg, retention: mean(pk.map((v, i) => v / p0[i])), nv: [1, 5, RULES5.L].map((L) => N.numberVariance(xs, L, p.windows)) };
  };
  const relaxed = p.seeds.map((seed) => R.relax(set.xs, { kappa: p.kappa, noise: p.noise, seed }));
  if (relaxed.some((y) => y === null)) return null;
  const unpinned = relaxed.map(measure);

  const grid = [];
  for (const W of p.Ws) for (const gamma of p.gammas) {
    const rows = relaxed.map((y) => { const z = PN.pinCounting(y, { W, gamma }); return z === null ? null : { z, m: measure(z) }; });
    if (rows.some((r) => r === null)) return null;
    grid.push({ W, gamma, rows });
  }
  const chosen = selectConfig(grid, gue20);
  if (chosen === null) return null;
  const held = chosen.rows.slice(1);
  const heldOut = {
    ks: mean(held.map((r) => r.m.ks)), variance: mean(held.map((r) => r.m.variance)), below025: mean(held.map((r) => r.m.below025)),
    minPeakOverBg: mean(held.map((r) => r.m.minPeakOverBg)), retention: mean(held.map((r) => r.m.retention)),
    numberVariance: [0, 1, 2].map((i) => mean(held.map((r) => r.m.nv[i]))),
  };
  const tb = band({ xs: held[0] ? chosen.rows[1].z : chosen.rows[0].z, ws: set.ws }, p.k, p.testBand[0], p.testBand[1]);
  const table = grid.map((g) => ({ W: g.W, gamma: g.gamma, selectionNv20: g.rows[0].m.nv[2], heldKs: mean(g.rows.slice(1).map((r) => r.m.ks)), heldNv: [0, 1, 2].map((i) => mean(g.rows.slice(1).map((r) => r.m.nv[i]))), heldMinPeak: mean(g.rows.slice(1).map((r) => r.m.minPeakOverBg)) }));
  const m = {
    N: set.xs.length, chosen: { W: chosen.W, gamma: chosen.gamma }, heldOut, testAuc: tb === null ? null : tb.auc,
    unpinned: { ks: mean(unpinned.map((u) => u.ks)), numberVariance: [0, 1, 2].map((i) => mean(unpinned.map((u) => u.nv[i]))), minPeakOverBg: mean(unpinned.map((u) => u.minPeakOverBg)) },
    gueNumberVariance: [1, 5, RULES5.L].map(N.gueNumberVariance), table,
  };
  return { params: p, ...m, verdicts: verdicts5(m) };
}

export function verdicts5(m) {
  if (!m || !m.chosen || !m.heldOut || !Array.isArray(m.heldOut.numberVariance) || !Array.isArray(m.gueNumberVariance) || !m.unpinned || !Array.isArray(m.unpinned.numberVariance)) return null;
  const nv20 = m.heldOut.numberVariance[2], g20 = m.gueNumberVariance[2];
  const within = typeof nv20 === 'number' && typeof g20 === 'number' && nv20 <= RULES5.rigidityFactor * g20 && nv20 >= g20 / RULES5.rigidityFactor;
  const rigid = within ? 'HOLDS' : 'RED';
  const gueKept = m.heldOut.ks <= RULES5.ks ? 'HOLDS' : 'RED';
  const peaksKept = m.heldOut.minPeakOverBg >= RULES5.peaks ? 'HOLDS' : 'RED';
  const extrapolationKept = typeof m.testAuc === 'number' && m.testAuc >= RULES5.extrapolate ? 'HOLDS' : 'RED';
  const all = [rigid, gueKept, peaksKept, extrapolationKept];
  const overall = all.every((v) => v === 'HOLDS') ? 'HOLDS' : all.every((v) => v === 'RED') ? 'RED' : 'PARTIAL';
  return { rigid, gueKept, peaksKept, extrapolationKept, improvedRigidity: typeof nv20 === 'number' && nv20 < R4.numberVarianceAt20, numberVarianceAt20: nv20, gueNumberVarianceAt20: g20, overall };
}
