// ROUND 3 — views. (1) a designed signed window that suppresses the composite peaks, tested IN and OUT of the designed
// range; (2) the stochastic repulsion layer as a Pareto front of (gap law vs peak height). Round-2's recorded numbers are the
// bar this round has to beat (R2): selectivity 0.802, best KS-GUE 0.161 (at 20% peak retention).
import * as P from './primecut.mjs';
import * as R from './repel.mjs';
import * as D from './design.mjs';
import { spectrum, auc, RULES2 } from './look2.mjs';

export const R2 = { selectivity: 0.802, ksBest: 0.161, retentionAtBest: 0.202 };
export const RULES3 = { generalises: 0.95, negativeCeiling: 0.5 };

export function params3(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  return {
    X: Number.isFinite(o.X) ? o.X : 1500,
    k: Number.isInteger(o.k) ? o.k : 8,
    bound: Number.isInteger(o.bound) ? o.bound : 30,
    ridge: Number.isFinite(o.ridge) ? o.ridge : 1e-6,
    kRepel: Number.isInteger(o.kRepel) ? o.kRepel : 6,
    kappas: Array.isArray(o.kappas) ? o.kappas : [0.5, 0.2, 0.1, 0.05],
    noises: Array.isArray(o.noises) ? o.noises : [0, 0.03, 0.06, 0.1, 0.15, 0.2],
    seeds: Array.isArray(o.seeds) ? o.seeds : [1, 2, 3],
  };
}

const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const medianOf = (v) => { const s = v.slice().sort((a, b) => a - b); return s[s.length >> 1]; };

// peaks of a (xs, ws) set at the smooth numbers in (lo, hi]: prime powers vs the rest, relative to the background
export const anyNull = (list) => list.some((x) => x === null);

const lowestKS = (list) => list.reduce((a, b) => (b.ksGUE < a.ksGUE ? b : a));

// the strict winner (GUE-shaped AND >= 50% of the peak height), else the lowest KS overall; plus the POST-HOC detectable winner
export function pickBest(front) {
  if (!Array.isArray(front) || front.length < 1) return null;
  const ok = front.filter((f) => f.ksGUE <= RULES2.gueMatch && f.peakRetention >= RULES2.retention);
  const det = front.filter((f) => f.ksGUE <= RULES2.gueMatch && f.minPeakOverBg >= RULES2.detect);
  return { best: lowestKS(ok.length ? ok : front), bestDetectable: det.length ? lowestKS(det) : null, full: ok.length > 0 };
}

export function band(c, k, lo, hi) {
  if (!c) return null;                                              // a malformed xs / ws makes the background null below
  const T = D.targets(k, hi);
  if (T === null) return null;
  const half = Math.min(0.01, 0.35 / (2 * hi)), bg = P.background(c.xs, c.ws, 0.3, 3, 0.0137);
  const sel = T.filter((t) => t.n > lo);
  if (sel.length < 2 || !(bg > 0)) return null;                       // null > 0 is false: a missing background is refused here too
  const peak = (n) => P.peakNear(c.xs, c.ws, Math.log(n), half, half / 10);
  const pp = sel.filter((t) => t.prime !== 0).map((t) => peak(t.n)), co = sel.filter((t) => t.prime === 0).map((t) => peak(t.n));
  return { prime: pp.length, composite: co.length, auc: auc(pp, co), maxCompositeOverBg: co.length ? Math.max(...co) / bg : 0, minPrimePowerOverBg: pp.length ? Math.min(...pp) / bg : 0 };
}

export function look3(opts) {
  if (opts === null || typeof opts !== 'object' || !Number.isFinite(opts.X)) return null;
  const p = params3(opts);
  const base = P.cutPrime(p.k, { X: p.X });
  if (base === null) return null;
  const des = D.designWeights(base.xs, p.k, p.bound, { ridge: p.ridge });
  if (des === null) return null;
  const designed = { xs: base.xs, ws: des.ws, r: base.r };
  const sBase = spectrum(base, p.k, p.bound), sDes = spectrum(designed, p.k, p.bound);
  const inBand = band(designed, p.k, 1, p.bound), outBand = band(designed, p.k, p.bound, 2 * p.bound);
  if (anyNull([sBase, sDes, inBand, outBand])) return null;
  const design = {
    bound: p.bound, targets: des.targets.length, residual: des.residual, negativeFraction: des.ws.filter((w) => w < 0).length / des.ws.length,
    base: sBase, designed: sDes, inSample: inBand, outOfSample: outBand,
  };

  const rep = P.cutPrime(p.kRepel, { X: p.X });
  if (rep === null || rep.xs.length < 8) return null;
  const primesN = P.PRIMES.slice(0, p.kRepel).filter((q) => q <= p.bound), ones = rep.xs.map(() => 1);
  const peakSet = (xs) => primesN.map((q) => P.peakNear(xs, ones.slice(0, xs.length), Math.log(q), 0.01, 0.001) / xs.length);
  const bgOf = (xs) => P.background(xs, ones.slice(0, xs.length), 0.3, 3, 0.0137) / xs.length;
  const p0 = peakSet(rep.xs), prof0 = R.profile(rep.xs);
  const front = [];
  for (const kappa of p.kappas) for (const noise of p.noises) {
    const runs = p.seeds.map((seed) => {
      const y = R.relax(rep.xs, { kappa, noise, seed });
      if (y === null) return null;
      const pr = R.profile(y), pk = peakSet(y), bg = bgOf(y);
      return { ks: pr.ksGUE, variance: pr.variance, below025: pr.below025, retention: medianOf(pk.map((v, i) => v / p0[i])), minPeakOverBg: Math.min(...pk) / bg };
    });
    if (runs.length < 1 || anyNull(runs)) return null;
    front.push({ kappa, noise, ksGUE: mean(runs.map((r) => r.ks)), variance: mean(runs.map((r) => r.variance)), below025: mean(runs.map((r) => r.below025)), peakRetention: mean(runs.map((r) => r.retention)), minPeakOverBg: mean(runs.map((r) => r.minPeakOverBg)) });
  }
  const picked = pickBest(front);
  if (picked === null) return null;
  const { best, bestDetectable } = picked;
  const m = { kPrimes: primesN, design, front, best, bestDetectable, unrelaxed: { ...prof0, minPeakOverBg: Math.min(...p0) / bgOf(rep.xs) } };
  return { params: p, ...m, verdicts: verdicts3(m) };
}

export function verdicts3(m) {
  if (!m || !m.design || !m.design.designed || !m.design.inSample || !m.design.outOfSample || !Array.isArray(m.front) || m.front.length < 1 || !m.best) return null;
  const d = m.design;
  const inSample = d.designed.auc >= RULES2.selective && d.inSample.maxCompositeOverBg <= RULES2.detect ? 'HOLDS' : 'RED';
  const generalises = d.outOfSample.auc !== null && d.outOfSample.auc >= RULES3.generalises ? 'HOLDS' : 'RED';
  const improvedSelectivity = d.designed.auc > R2.selectivity;
  const signed = d.negativeFraction > 0;
  const full = m.front.some((f) => f.ksGUE <= RULES2.gueMatch && f.peakRetention >= RULES2.retention);
  const improved = m.best.ksGUE < R2.ksBest;
  const gueDetectable = m.bestDetectable !== undefined && m.bestDetectable !== null;
  const repulsion = full ? 'HOLDS' : improved || gueDetectable ? 'PARTIAL' : 'RED';
  const all = [inSample, generalises, repulsion];
  const overall = all.every((v) => v === 'HOLDS') ? 'HOLDS' : all.every((v) => v === 'RED') ? 'RED' : 'PARTIAL';
  return { inSample, generalises, improvedSelectivity, signedMeasure: signed, repulsion, improvedRepulsion: improved, gueDetectable, overall };
}
