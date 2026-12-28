// ROUND 6 — training a CORRELATED displacement field. Round 5's red: at the zeros' own density, independent kicks and a gap rescale are
// uncorrelated with the arithmetic and smear the log-prime peaks. The zeros' displacement from a smooth lattice is not independent:
//     N(t) = Nbar(t) + S(t),   Nbar(t) = theta(t)/pi + 1,   S(t) = (1/pi) arg zeta(1/2 + it)
// and S is a sum of prime-power sinusoids (the explicit formula; CITED):   S(t) ~ - sum_{p^k} sin(t ln p^k) / (pi k p^(k/2)).
// This module LEARNS that field from data: least squares for a cos and a sin coefficient at every prime-power frequency, fitted on one
// set of computed zeros and tested on another, then inverts N = Nbar + S_fit to place points. Nothing about the theory coefficients is used
// in the fit; they are used only to ask whether the fit found them.
import { sieve } from './primes.mjs';
import { smoothCount } from './zeta.mjs';
import { solve } from './design.mjs';

export const MAX_TERMS = 99;     // 2 unknowns per term: solve() takes at most 200

// prime powers p^k <= B as { n, p, k } in increasing n
export function powersUpTo(B) {
  if (!Number.isInteger(B) || B < 2 || B > 2000000) return null;
  const out = [];
  for (const p of sieve(B)) for (let n = p, k = 1; n <= B; n *= p, k++) out.push({ n, p, k });
  return out.sort((a, b) => a.n - b.n);
}

// the explicit-formula coefficient of sin(t ln n) in S(t): -1/(pi k sqrt(n))
export function theorySin(f) {
  if (!f || !(f.n > 1) || !(f.k >= 1)) return null;
  return -1 / (Math.PI * f.k * Math.sqrt(f.n));
}

// the data: at the i-th zero (i = first, first+1, ...) the counting function is first-1/2... so S = (i - 1/2) - Nbar(t)
export function fluctuation(gs, firstIndex) {
  const i0 = firstIndex === undefined ? 1 : firstIndex;
  if (!Array.isArray(gs) || gs.length < 1 || !Number.isInteger(i0) || i0 < 1 || gs.some((g) => !(g > 1) || !Number.isFinite(g))) return null;
  return gs.map((t, i) => ({ t, s: i0 + i - 0.5 - smoothCount(t) }));
}

function basis(F, t) {
  const b = [];
  for (const f of F) { const u = t * Math.log(f.n); b.push(Math.cos(u), Math.sin(u)); }
  return b;
}

// ridge least squares for the 2F coefficients (cos, sin per term); null if singular or malformed
export function fitField(rows, F, ridge) {
  if (!Array.isArray(rows) || rows.length < 2) return null;
  if (!Array.isArray(F) || F.length < 1 || F.length > MAX_TERMS) return null;
  if (!(typeof ridge === 'number' && ridge >= 0)) return null;        // a string would coerce; an infinite ridge makes the system NaN, which solve() refuses
  const m = 2 * F.length, A = Array.from({ length: m }, () => new Array(m).fill(0)), y = new Array(m).fill(0);
  for (const r of rows) {
    const b = basis(F, r.t);
    for (let i = 0; i < m; i++) { y[i] += b[i] * r.s; for (let j = 0; j < m; j++) A[i][j] += b[i] * b[j]; }
  }
  for (let i = 0; i < m; i++) A[i][i] += ridge;
  return solve(A, y);
}

export function evalField(c, F, t) {
  if (!Array.isArray(c) || !Array.isArray(F) || c.length !== 2 * F.length || typeof t !== 'number' || !Number.isFinite(t)) return null;
  const b = basis(F, t);
  return b.reduce((s, v, i) => s + v * c[i], 0);
}

// 1 - SSres/SStot of the field against the data rows
export function rSquared(rows, c, F) {
  if (!Array.isArray(rows) || rows.length < 2) return null;
  const mean = rows.reduce((s, r) => s + r.s, 0) / rows.length;
  let tot = 0, res = 0;
  for (const r of rows) { const e = evalField(c, F, r.t); if (e === null) return null; tot += (r.s - mean) ** 2; res += (r.s - e) ** 2; }
  return tot > 0 ? 1 - res / tot : null;
}

// invert Nbar(x) = y by Newton from x0
export function invertSmooth(y, x0) {
  if (typeof y !== 'number' || typeof x0 !== 'number' || !(x0 > 10) || !Number.isFinite(y)) return null;
  let x = x0;
  for (let i = 0; i < 40; i++) {
    const d = (smoothCount(x + 1e-4) - smoothCount(x - 1e-4)) / 2e-4;
    x -= (smoothCount(x) - y) / d;
  }
  return x;
}

function bisect(f, a, b) {
  let fa = f(a);
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
  return (a + b) / 2;
}

// Place point i (i = first .. last) at the root of Nbar(x) + S_fit(x) = i - 1/2 nearest to the smooth inverse; { xs, fallbacks }
// the same placement for ANY field function (the fitted sum, the theory sum, or both)
export function predictWith(field, first, last, guess, max) {
  const cap = max === undefined ? 20000 : max;                         // the work bound is a parameter so its boundary can be tested cheaply
  if (typeof field !== 'function' || !Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first || last - first > cap) return null;      // a bad guess is refused by invertSmooth below
  const xs = [];
  let fallbacks = 0, x0 = guess;
  for (let i = first; i <= last; i++) {
    const y = i - 0.5;
    x0 = invertSmooth(y, x0);
    if (x0 === null) return null;
    const spacing = (2 * Math.PI) / Math.log(x0 / (2 * Math.PI)), lo = x0 - 3 * spacing, hi = x0 + 3 * spacing;
    const f = (x) => smoothCount(x) + field(x) - y;
    let prev = f(lo), px = lo, found = null;
    for (let s = 1; s <= 60; s++) {
      const x = lo + ((hi - lo) * s) / 60, v = f(x);
      if (prev * v <= 0) { const r = bisect(f, px, x); if (found === null || Math.abs(r - x0) < Math.abs(found - x0)) found = r; }
      prev = v; px = x;
    }
    if (found === null) { fallbacks++; found = x0; }
    xs.push(found);
  }
  return { xs, fallbacks };
}

export function predictZeros(c, F, first, last, guess, max) {
  if (!Array.isArray(c) || !Array.isArray(F)) return null;
  return predictWith((x) => evalField(c, F, x), first, last, guess, max);
}

// ── round 7: the explicit formula as an INPUT (a prior), not only something to be rediscovered ────────────────────────────────
// Selberg-style taper: weight 1 up to sqrt(B), then linear in ln n down to 0 at B (a smooth cutoff of the prime-power sum)
export function taper(n, B) {
  if (!Number.isFinite(n) || !Number.isFinite(B) || !(n > 1) || !(B > 1)) return null;     // isFinite first: no string coercion of hostile objects
  return Math.min(1, Math.max(0, 2 * (1 - Math.log(n) / Math.log(B))));          // 1 up to sqrt(B), linear in ln n to 0 at B
}

// the theory terms  -w(n) / (pi k sqrt n)  at frequency ln n, for every prime power n <= Bth;  tapered = false gives the hard cutoff
export function theoryTerms(Bth, tapered) {
  const F = powersUpTo(Bth);
  if (F === null) return null;
  return F.map((f) => ({ u: Math.log(f.n), a: (tapered ? taper(f.n, Bth) : 1) * theorySin(f) })).filter((t) => t.a !== 0);
}

export function theoryField(terms, t) {
  if (!Array.isArray(terms) || typeof t !== 'number' || !Number.isFinite(t)) return null;
  let s = 0;
  for (const q of terms) s += q.a * Math.sin(t * q.u);
  return s;
}

// least squares for the correction the data wants ON TOP of the theory prior
export function fitCorrection(rows, terms, F, ridge) {
  if (!Array.isArray(rows) || !Array.isArray(terms)) return null;
  const res = rows.map((r) => ({ t: r.t, s: r.s - theoryField(terms, r.t) }));
  return fitField(res, F, ridge);
}

// the combined field as a function (theory + correction); correction c may be null for theory only
export function combinedField(terms, c, F) {
  return (t) => theoryField(terms, t) + (c === null ? 0 : evalField(c, F, t));
}

// N(t) derived from the field: round(Nbar(t) + S(t))
export function derivedCount(field, t) {
  if (typeof field !== 'function' || typeof t !== 'number' || !(t > 10) || !Number.isFinite(t)) return null;
  return Math.round(smoothCount(t) + field(t));
}

// fraction of mid-gap heights between consecutive TRUE zeros (index i .. i+1) at which derivedCount equals the true count i
export function countAccuracy(field, gs, firstIndex, every) {
  if (typeof field !== 'function' || !Array.isArray(gs) || gs.length < 2 || !Number.isInteger(firstIndex) || firstIndex < 1 || !Number.isInteger(every) || every < 1) return null;
  let ok = 0, n = 0;
  for (let i = 0; i + 1 < gs.length; i += every) { const t = (gs[i] + gs[i + 1]) / 2; n++; if (derivedCount(field, t) === firstIndex + i) ok++; }
  return ok / n;                                                  // gs.length >= 2 guarantees n >= 1
}

// ── round 8: the far tail of the prime-power sum, tabulated ───────────────────────────────────────────────────────────────────────
// Evaluating S at ~10^5 heights against ~10^5 terms directly is too slow, but the tail terms (large n) are tiny and smooth in t at the scale
// of the table step: tabulate  tail(t) = sum a sin(t u)  on a uniform grid ONCE, then read it back by 4-point Lagrange interpolation.
export function tailTable(terms, t0, t1, h, maxPoints) {
  const cap = maxPoints === undefined ? 2000000 : maxPoints;          // a parameter so the boundary can be tested cheaply
  if (!Array.isArray(terms) || !Number.isFinite(t0) || !(t1 > t0)) return null;
  if (!(h > 0)) return null;                                           // h = 0 would already fail the bound below; a negative h would not
  if ((t1 - t0) / h > cap) return null;
  const n = Math.ceil((t1 - t0) / h) + 4;
  return { t0, t1, h, v: Float64Array.from({ length: n }, (_, i) => theoryField(terms, t0 + (i - 1) * h)) };
}

export function readTable(tab, t) {
  if (!tab || typeof t !== 'number' || !(t >= tab.t0) || !(t <= tab.t1)) return null;
  const x = (t - tab.t0) / tab.h, i = Math.floor(x), f = x - i;          // value index i + 1 is the grid point at t0 + i h
  const a = tab.v[i], b = tab.v[i + 1], c = tab.v[i + 2], d = tab.v[i + 3];
  return (-f * (f - 1) * (f - 2) * a) / 6 + ((f + 1) * (f - 1) * (f - 2) * b) / 2 - ((f + 1) * f * (f - 2) * c) / 2 + ((f + 1) * f * (f - 1) * d) / 6;
}
