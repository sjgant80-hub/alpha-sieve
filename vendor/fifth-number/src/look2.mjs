// ROUND 2 — the rank-k log-prime cut-and-project, the repulsion layer and the sampler claim, MEASURED.
// Every rule that turns a number into HOLDS / PARTIAL / RED is in RULES2 and applied by verdicts2().
import * as P from './primecut.mjs';
import * as R from './repel.mjs';
import * as S from './sampling.mjs';
import { disc2, PHI } from './quasi.mjs';

export const PLASTIC = 1.324717957244746;        // the real root of x^3 = x + 1: the 2-D analogue of phi (Roberts' R2 sequence)
import { rng } from './rng.mjs';

export const RULES2 = {
  detect: 20,            // a peak is detected at >= this many times the continuum background
  selective: 0.95,       // prime powers must out-peak the other smooth numbers in >= this fraction of pairs
  weightCorr: 0.9,       // log-log correlation with the explicit-formula weights ln^2 p / p^j
  gueMatch: 0.1,         // KS to the GUE surmise at or below this
  retention: 0.5,        // fraction of the Bragg peak height kept
  partialKS: 0.6,        // repulsion counts as PARTIAL when KS falls to this fraction of the unrelaxed KS ...
  partialDetect: 10,     // ... and the prime peaks are still this many times the background
};

export function params2(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  return {
    X: Number.isFinite(o.X) ? o.X : 1500,
    ks: Array.isArray(o.ks) ? o.ks : [1, 2, 3, 4, 6, 8],
    sigmas: Array.isArray(o.sigmas) ? o.sigmas : [undefined, 0.3, 0.45, 0.6, 0.8, 1.2],
    kappas: Array.isArray(o.kappas) ? o.kappas : [1, 0.5, 0.2, 0.1, 0.05, 0.02],
    kRepel: Number.isInteger(o.kRepel) ? o.kRepel : 6,
    bound: Number.isInteger(o.bound) ? o.bound : 30,
    sampleN: Number.isInteger(o.sampleN) ? o.sampleN : 1000,
  };
}

export function pearson(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length < 2) return null;
  const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : null;
}

// fraction of (A, B) pairs with A > B  (the area under the ROC curve: 1 = perfectly separated)
export function auc(A, B) {
  if (!Array.isArray(A) || !Array.isArray(B) || A.length < 1 || B.length < 1) return null;
  let wins = 0;
  for (const a of A) for (const b of B) if (a > b) wins++;
  return wins / (A.length * B.length);
}

const HALF = 0.01, STEP = 0.001;

// spectrum of one point set at the k-smooth numbers <= bound
export function spectrum(c, k, bound) {
  if (c === null || typeof c !== 'object' || !Array.isArray(c.xs) || !Array.isArray(c.ws) || c.xs.length < 1) return null;
  const pps = P.primePowers(bound);
  if (pps === null || !Number.isInteger(k) || k < 1) return null;
  const flat = c.ws.every((w) => w === 1);
  const peak = (n) => P.peakNear(c.xs, c.ws, Math.log(n), HALF, STEP);
  const bg = P.background(c.xs, c.ws, 0.3, 3, 0.0137);
  const pp = pps.filter((t) => P.smooth(t.n, k));
  const ppPeaks = pp.map((t) => peak(t.n));
  const ppNs = new Set(pp.map((t) => t.n));
  const comp = [];
  for (let n = 4; n <= bound; n++) if (P.smooth(n, k) && !ppNs.has(n)) comp.push(n);
  const compPeaks = comp.map(peak);
  const first = P.PRIMES.slice(0, k).filter((p) => p <= bound).map((p) => peak(p));
  const target = pp.map((t) => Math.log(t.p) ** 2 / t.n);
  return {
    N: c.xs.length, r: c.r, flat, background: bg, primePowerCount: pp.length, compositeCount: comp.length,
    primesDetected: first.filter((v) => v / bg >= RULES2.detect).length, primesPossible: first.length,
    minPrimeOverBg: first.length ? Math.min(...first) / bg : 0,
    auc: auc(ppPeaks, compPeaks),                                                  // null when either list is empty
    aucPrimes: auc(first, compPeaks),                                              // the primes themselves (j = 1) against the other smooth numbers
    weightCorr: ppPeaks.length >= 3 ? pearson(ppPeaks.map((v) => Math.log(v)), target.map((v) => Math.log(v))) : null,
    maxCompositeOverBg: comp.length ? Math.max(...compPeaks) / bg : 0,
    distinctGaps: P.distinctGaps(c.xs, 1e-6),
  };
}

function medianOf(v) { const s = v.slice().sort((a, b) => a - b); return s[s.length >> 1]; }

// X (the length of the point sets) must be given: the full-size measurement takes seconds and is never started by accident.
export function look2(opts) {
  if (opts === null || typeof opts !== 'object' || !Number.isFinite(opts.X)) return null;
  const p = params2(opts);
  const dialRows = p.ks.map((k) => spectrum(P.cutPrime(k, { X: p.X }), k, p.bound));
  const kMax = p.ks[p.ks.length - 1];
  const winRows = p.sigmas.map((sigma) => spectrum(P.cutPrime(kMax, { X: p.X, sigma }), kMax, p.bound));
  if (dialRows.length < 1 || dialRows.some((x) => x === null) || winRows.some((x) => x === null)) return null;
  const dial = dialRows.map((row, i) => ({ k: p.ks[i], ...row }));
  const windows = winRows.map((row, i) => ({ sigma: p.sigmas[i] === undefined ? 'sharp' : p.sigmas[i], ...row }));

  // the repulsion trade-off on the sharp-window set at kRepel
  const base = P.cutPrime(p.kRepel, { X: p.X });
  if (base === null || base.xs.length < 8) return null;
  const ones = base.xs.map(() => 1);
  const primesN = P.PRIMES.slice(0, p.kRepel).filter((q) => q <= p.bound);
  const peakSet = (xs) => primesN.map((q) => P.peakNear(xs, ones.slice(0, xs.length), Math.log(q), HALF, STEP) / xs.length);
  const bgOf = (xs) => P.background(xs, ones.slice(0, xs.length), 0.3, 3, 0.0137) / xs.length;
  const p0 = peakSet(base.xs), prof0 = R.profile(base.xs);
  const repulsion = p.kappas.map((kappa) => {
    const y = R.relax(base.xs, { kappa });
    if (y === null) return null;
    const pr = R.profile(y), pk = peakSet(y), bg = bgOf(y);
    return { kappa, ksGUE: pr.ksGUE, variance: pr.variance, below025: pr.below025, peakRetention: medianOf(pk.map((v, i) => v / p0[i])), minPeakOverBg: Math.min(...pk) / bg };
  });

  // the sampler claim, against the standard low-discrepancy sets (2-D, anchored-box discrepancy)
  const N = p.sampleN, rs = [1, 2, 3, 4, 5].map((s) => { const r = rng(s + 100); return disc2(Array.from({ length: N }, () => [r(), r()]), 24); });
  const sampling = {
    N, rng: rs.reduce((a, b) => a + b, 0) / rs.length,
    halton23: disc2(S.halton(N, [2, 3]), 24),
    logprime: disc2(S.kronecker(N, [Math.log(2), Math.log(3)]), 24),
    r2plastic: disc2(S.kronecker(N, [1 / PLASTIC, 1 / (PLASTIC * PLASTIC)]), 24),
    goldenPair: disc2(S.kronecker(N, [1 / PHI, 1 / (PHI * PHI)]), 24),     // degenerate: 1/phi + 1/phi^2 = 1, so the points lie on one line mod 1
  };
  if (repulsion.length < 1 || repulsion.some((x) => x === null)) return null;
  const m = { kPrimes: primesN, dial, windows, repulsion, unrelaxed: { ...prof0, minPeakOverBg: Math.min(...p0) / bgOf(base.xs) }, sampling };
  return { params: p, ...m, verdicts: verdicts2(m) };
}

export function verdicts2(m) {
  if (!m || !Array.isArray(m.dial) || m.dial.length < 1 || !Array.isArray(m.windows) || m.windows.length < 1 || !Array.isArray(m.repulsion) || m.repulsion.length < 1 || !m.unrelaxed || !m.sampling) return null;
  const top = m.dial[m.dial.length - 1];
  const bestAuc = Math.max(...m.windows.map((w) => (w.auc === null ? 0 : w.auc)));
  const bestAucPrimes = Math.max(...m.windows.map((w) => (typeof w.aucPrimes === 'number' ? w.aucPrimes : 0)));
  const bestCorr = Math.max(...m.windows.map((w) => (w.weightCorr === null ? -1 : w.weightCorr)));
  const dialMonotone = m.dial.every((d, i) => i === 0 || d.primesDetected >= m.dial[i - 1].primesDetected);
  const pointAtLogPrimes = top.primesDetected === top.primesPossible && top.primesPossible >= 3 ? 'HOLDS' : 'RED';
  const primeSelective = bestAuc >= RULES2.selective ? 'HOLDS' : bestAucPrimes >= RULES2.selective ? 'PARTIAL' : 'RED';
  const explicitWeights = bestCorr >= RULES2.weightCorr ? 'HOLDS' : 'PARTIAL';
  const full = m.repulsion.some((r) => r.ksGUE <= RULES2.gueMatch && r.peakRetention >= RULES2.retention);
  const part = m.repulsion.some((r) => r.ksGUE <= RULES2.partialKS * m.unrelaxed.ksGUE && r.minPeakOverBg >= RULES2.partialDetect);
  const repulsion = full ? 'HOLDS' : part ? 'PARTIAL' : 'RED';
  const samplerBeatsHalton = m.sampling.logprime < m.sampling.halton23;
  const samplerBeatsRng = m.sampling.logprime < m.sampling.rng;
  const sampler = samplerBeatsHalton ? 'HOLDS' : samplerBeatsRng ? 'PARTIAL' : 'RED';
  const all = [pointAtLogPrimes, primeSelective, repulsion];
  const overall = all.every((v) => v === 'HOLDS') ? 'HOLDS' : all.every((v) => v === 'RED') ? 'RED' : 'PARTIAL';
  return { dialMonotone, pointAtLogPrimes, primeSelective, explicitWeights, repulsion, sampler, samplerBeatsHalton, samplerBeatsRng, overall };
}
