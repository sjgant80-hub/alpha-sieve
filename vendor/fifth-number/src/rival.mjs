// ROUND 9 — views. The hypothesis the whole build started from (r1): "primes / zeta zeros as a phi-cut quasicrystal".
// A decisive, held-out, same-protocol test of it: replace the learned field's frequency set {ln p^k} by the golden module {c (m + n phi)}
// with the SAME number of terms, the SAME data, the SAME ridge, and ask whether it explains the zeros' fluctuation S(t) on the held-out half.
// Controls: random frequencies (the null) and the log-prime set (the reference). The scale c (and the random seed) get the SAME treatment:
// the best of 40 is chosen on the VALIDATION range, never on the test range, so the rivals get their best fair shot.
import * as E from './explicit.mjs';
import { rng } from './rng.mjs';

export const PHI = (1 + Math.sqrt(5)) / 2;

// the `count` golden-module frequencies c (m + n phi) in [lo, hi], lowest height max(|m|, |n|) first (ties by value)
export function goldenFrequencies(count, c, lo, hi) {
  if (!Number.isInteger(count) || count < 1) return null;
  if (count > E.MAX_TERMS) return null;
  if (!Number.isFinite(c) || !(c > 0)) return null;                    // c = 0 puts every point at 0, outside any band with lo > 0: >= would be equivalent
  if (!(lo > 0) || !(hi > lo)) return null;
  const pts = [];
  for (let m = -40; m <= 40; m++) for (let n = -40; n <= 40; n++) {
    const u = c * (m + n * PHI);
    if (u >= lo && u <= hi) pts.push({ u, h: Math.max(Math.abs(m), Math.abs(n)) });
  }
  pts.sort((a, b) => a.h - b.h || a.u - b.u);
  return pts.length >= count ? pts.slice(0, count).map((p) => p.u).sort((a, b) => a - b) : null;       // distinct (m, n) give distinct u: phi is irrational
}

// `count` frequencies drawn uniformly (seeded) in [lo, hi]: the null
export function randomFrequencies(count, seed, lo, hi) {
  if (!Number.isInteger(count) || count < 1) return null;
  if (count > E.MAX_TERMS) return null;
  if (!Number.isFinite(seed)) return null;
  if (!(lo > 0) || !(hi > lo)) return null;
  const R = rng(seed);
  return Array.from({ length: count }, () => lo + (hi - lo) * R()).sort((a, b) => a - b);
}

// the log-prime reference: the same number of lowest prime powers
export function logPrimeFrequencies(count) {
  if (!Number.isInteger(count) || count < 1) return null;
  if (count > E.MAX_TERMS) return null;
  return E.powersUpTo(1000).slice(0, count).map((f) => Math.log(f.n));          // 1000 holds far more than MAX_TERMS prime powers
}

// frequencies -> the term list fitField wants (it takes ln n, so n = exp(u))
export function asTerms(us) {
  return Array.isArray(us) && us.every((u) => Number.isFinite(u) && u > 0) ? us.map((u) => ({ n: Math.exp(u), p: 0, k: 1 })) : null;
}
