// THE ZETA ZEROS, computed locally (no tables, no downloads): the Riemann-Siegel formula for the real function
//   Z(t) = 2 sum_{n<=N} cos(theta(t) - t ln n)/sqrt(n) + R(t),   N = floor(sqrt(t/2pi)),
//   R(t) ~ (-1)^(N-1) (t/2pi)^(-1/4) [ Psi(p) + C1(p) (t/2pi)^(-1/2) ],  Psi(p) = cos(2pi(p^2 - p - 1/16)) / cos(2 pi p),
//   C1 = -Psi'''(p) / (96 pi^2) (third derivative by central difference),  p = sqrt(t/2pi) - N.
// Sign changes of Z are zeros of zeta on the critical line. Validated against the cited first zeros in the tests.

const TAU = 2 * Math.PI;
export const MAX_T = 8000, MIN_STEP = 1e-4;   // work bound: at most (MAX_T / MIN_STEP) evaluations

export function theta(t) {
  if (typeof t !== 'number' || !(t > 1)) return null;
  return (t / 2) * Math.log(t / TAU) - t / 2 - Math.PI / 8 + 1 / (48 * t) + 7 / (5760 * t * t * t);
}

const Psi = (p) => Math.cos(TAU * (p * p - p - 1 / 16)) / Math.cos(TAU * p);

export function Z(t) {
  if (typeof t !== 'number' || !(t >= 10) || t > 1e6) return null;
  const a = Math.sqrt(t / TAU), N = Math.floor(a), p = a - N, th = theta(t);
  let s = 0;
  for (let n = 1; n <= N; n++) s += Math.cos(th - t * Math.log(n)) / Math.sqrt(n);
  const h = 0.01, d3 = (Psi(p + 2 * h) - 2 * Psi(p + h) + 2 * Psi(p - h) - Psi(p - 2 * h)) / (2 * h * h * h);
  const corr = Psi(p) - (d3 / (96 * Math.PI * Math.PI)) * Math.pow(t / TAU, -0.5);
  return 2 * s + (N % 2 === 0 ? -1 : 1) * Math.pow(t / TAU, -0.25) * corr;
}

// all zeros in (t0, t1] by sign change on a fine grid, refined by bisection
export function zeros(t0, t1, step) {
  if (typeof t0 !== 'number' || typeof t1 !== 'number' || !(t0 >= 10) || !(t1 > t0) || t1 > MAX_T || !(step >= MIN_STEP)) return null;
  const out = [];
  let a = t0, za = Z(a);
  for (let b = t0 + step; b <= t1 + step / 2; b += step) {
    const zb = Z(b);
    if (za * zb < 0) {
      let lo = a, hi = b, zl = za;
      for (let i = 0; i < 50; i++) {
        const mid = (lo + hi) / 2, zm = Z(mid);
        if (zl * zm <= 0) hi = mid; else { lo = mid; zl = zm; }
      }
      out.push((lo + hi) / 2);
    }
    a = b; za = zb;
  }
  return out;
}

// smooth zero-counting function  N~(t) = theta(t)/pi + 1 : the unfolding map (mean spacing becomes 1)
export function smoothCount(t) { const th = theta(t); return th === null ? null : th / Math.PI + 1; }

export function unfoldedSpacings(gs) {
  if (!Array.isArray(gs) || gs.length < 3 || gs.some((g) => typeof g !== 'number' || !(g > 1))) return null;
  const u = gs.map(smoothCount);
  const out = [];
  for (let i = 1; i < u.length; i++) out.push(u[i] - u[i - 1]);
  return out;
}

// ── distributions ─────────────────────────────────────────────────────────────────────────────────────
export function erf(x) {
  if (typeof x !== 'number' || Number.isNaN(x)) return null;
  const sgn = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return sgn * y;
}

// Wigner surmise for GUE: p(s) = (32/pi^2) s^2 exp(-4 s^2/pi);  CDF below
export function gueCdf(s) {
  if (typeof s !== 'number' || Number.isNaN(s)) return null;
  return s <= 0 ? 0 : erf((2 * s) / Math.sqrt(Math.PI)) - ((4 * s) / Math.PI) * Math.exp((-4 * s * s) / Math.PI);
}
export function poissonCdf(s) { return typeof s !== 'number' || Number.isNaN(s) ? null : s <= 0 ? 0 : 1 - Math.exp(-s); }

// Kolmogorov-Smirnov distance between a sample and a model CDF
export function ks(sample, cdf) {
  if (!Array.isArray(sample) || sample.length < 1 || typeof cdf !== 'function' || sample.some((v) => typeof v !== 'number' || Number.isNaN(v))) return null;
  const s = sample.slice().sort((a, b) => a - b), N = s.length;
  let d = 0;
  for (let i = 0; i < N; i++) { const F = cdf(s[i]); d = Math.max(d, Math.abs(F - i / N), Math.abs(F - (i + 1) / N)); }
  return d;
}

export function mean(v) { return Array.isArray(v) && v.length > 0 ? v.reduce((a, b) => a + b, 0) / v.length : null; }
export function variance(v) { const m = mean(v); return m === null ? null : v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length; }
export function fractionBelow(v, c) { return Array.isArray(v) && v.length > 0 ? v.filter((x) => x < c).length / v.length : null; }

// spectrum of the zero set: S(u) = |sum_n exp(i gamma_n u)|^2 / N   (Dyson: a quasicrystal <=> pure-point; the explicit
// formula puts the Bragg peaks at u = ln(p^k) with weight ln p / p^(k/2))
export function zeroSpectrum(gs, u) {
  if (!Array.isArray(gs) || gs.length < 1 || typeof u !== 'number' || !Number.isFinite(u)) return null;
  let c = 0, s = 0;
  for (const g of gs) { c += Math.cos(g * u); s += Math.sin(g * u); }
  return (c * c + s * s) / gs.length;
}
