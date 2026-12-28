// THE RANK-k LOG-PRIME CUT-AND-PROJECT (round 2). Round 1's red: a golden cut has a rank-2 Fourier module
// {m + n phi}; the zeta zeros' module is the Z-span of ln 2, ln 3, ln 5, ... (rank >= 3, unbounded).
// This is the cut-and-project whose Fourier module IS that span:
//     x_n = (2 pi / |L|^2) (n . L),   L = (ln p_1, ..., ln p_k),   n in Z^k,   kept iff |n_perp| <= r
// (n_perp = the part of n orthogonal to L: the internal-space coordinate; the window is a (k-1)-ball of radius r).
// Poisson summation puts its Bragg peaks at u = m . L = ln(p_1^m1 ... p_k^mk): the log of every k-smooth number,
// with intensity |W^(2 pi m_perp)|^2 set by the window. Everything is computed; nothing is fitted unless named.
import { structure } from './quasi.mjs';

export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
const TAU = 2 * Math.PI;
export const MAX_K = 8, MAX_X = 4000;

export function logs(k) {
  return Number.isInteger(k) && k >= 1 && k <= MAX_K ? PRIMES.slice(0, k).map((p) => Math.log(p)) : null;
}

// volume of the unit ball in d dimensions: V_0 = 1, V_1 = 2, V_d = V_{d-2} 2 pi / d
export function ballVolume(d) {
  if (!Number.isInteger(d) || d < 0 || d > 40) return null;
  if (d === 0) return 1;
  if (d === 1) return 2;
  return (ballVolume(d - 2) * TAU) / d;
}

// the window radius that gives `density` points per unit length:  density = V_{k-1}(r) |L| / (2 pi)
export function windowRadius(k, density) {
  const L = logs(k);
  if (L === null || k < 2 || typeof density !== 'number' || !(density > 0) || !Number.isFinite(density)) return null;
  const norm = Math.sqrt(L.reduce((s, v) => s + v * v, 0));
  return Math.pow((density * TAU) / (norm * ballVolume(k - 1)), 1 / (k - 1));
}

// The point set. opts: { X: length, density, radius: window radius override (omit => set by density), sigma: Gaussian weight width (omit => sharp window, all weights 1) }.
// k = 1 is the periodic chain 2 pi n / ln 2.  Returns { xs, ws, r, k } sorted by x.
export function cutPrime(k, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const X = o.X, density = o.density === undefined ? 0.8 : o.density;
  const L = logs(k);
  if (L === null || typeof X !== 'number' || !Number.isFinite(X) || X < 1 || X > MAX_X) return null;
  const sigma = o.sigma;
  if (sigma !== undefined && !(typeof sigma === 'number' && sigma > 0 && Number.isFinite(sigma))) return null;
  const norm2 = L.reduce((s, v) => s + v * v, 0), scale = TAU / norm2;
  if (k === 1) {
    const xs = [];
    for (let n = 0; scale * n * L[0] <= X; n++) xs.push(scale * n * L[0]);
    return { xs, ws: xs.map(() => 1), r: 0, k };
  }
  const rad = o.radius;
  if (rad !== undefined && !(typeof rad === 'number' && rad > 0 && Number.isFinite(rad))) return null;
  const r = rad === undefined ? windowRadius(k, density) : rad;
  if (r === null) return null;
  const pts = [];
  const n = new Array(k).fill(0);
  const n1max = Math.floor((X * L[0]) / TAU + r);
  const rec = (i, dot, sq) => {
    if (i === k) {
      const x = scale * dot;
      if (x < 0 || x > X) return;
      const perp2 = sq - (dot * dot) / norm2;
      if (perp2 <= r * r) pts.push({ x, w: sigma === undefined ? 1 : Math.exp(-perp2 / (2 * sigma * sigma)) });
      return;
    }
    const c = (n[0] * L[i]) / L[0], rad = r * (L[i] / L[0] + 1);
    for (let v = Math.ceil(c - rad); v <= Math.floor(c + rad); v++) { n[i] = v; rec(i + 1, dot + v * L[i], sq + v * v); }
  };
  for (let a = -Math.ceil(r); a <= n1max; a++) { n[0] = a; rec(1, a * L[0], a * a); }
  pts.sort((p, q) => p.x - q.x);
  return { xs: pts.map((p) => p.x), ws: pts.map((p) => p.w), r, k };
}

// weighted structure factor  |sum_j w_j exp(i u x_j)|^2 / sum_j w_j^2
export function structureW(xs, ws, u) {
  if (!Array.isArray(xs) || !Array.isArray(ws) || xs.length < 1 || xs.length !== ws.length || typeof u !== 'number' || !Number.isFinite(u)) return null;
  let c = 0, s = 0, w2 = 0;
  for (let j = 0; j < xs.length; j++) { c += ws[j] * Math.cos(u * xs[j]); s += ws[j] * Math.sin(u * xs[j]); w2 += ws[j] * ws[j]; }
  return w2 > 0 ? (c * c + s * s) / w2 : null;
}

// the strongest S in [u0 - half, u0 + half]
export function peakNear(xs, ws, u0, half, step) {
  if (typeof u0 !== 'number' || !Number.isFinite(u0) || !(half > 0) || !(step > 0) || (2 * half) / step > 100000) return null;
  let best = 0;
  for (let u = u0 - half; u <= u0 + half; u += step) { const s = structureW(xs, ws, u); if (s === null) return null; best = Math.max(best, s); }
  return best;
}

// median of S over a grid of u: the continuum background level
export function background(xs, ws, u0, u1, step) {
  if (!(u1 > u0) || !(step > 0) || (u1 - u0) / step > 100000) return null;
  const v = [];
  for (let u = u0; u < u1; u += step) { const s = structureW(xs, ws, u); if (s === null) return null; v.push(s); }
  v.sort((a, b) => a - b);
  return v[v.length >> 1];
}

// is n a product of the first k primes?
export function smooth(n, k) {
  if (!Number.isInteger(n) || n < 2 || !Number.isInteger(k) || k < 1 || k > PRIMES.length) return false;
  let m = n;
  for (const p of PRIMES.slice(0, k)) while (m % p === 0) m /= p;
  return m === 1;
}

// prime powers p^j <= bound (the explicit formula's support), as { n, p, j }
export function primePowers(bound) {
  if (!Number.isInteger(bound) || bound < 2 || bound > 100000) return null;
  const out = [];
  for (const p of PRIMES) for (let n = p, j = 1; n <= bound; n *= p, j++) out.push({ n, p, j });
  return out.sort((a, b) => a.n - b.n);
}

// gaps of a point set normalised to mean 1
export function unitGaps(xs) {
  if (!Array.isArray(xs) || xs.length < 3) return null;
  const g = [];
  for (let i = 1; i < xs.length; i++) g.push(xs[i] - xs[i - 1]);
  const m = g.reduce((a, b) => a + b, 0) / g.length;
  return g.map((v) => v / m);
}

// how many distinct gap lengths (to tolerance tol)
export function distinctGaps(xs, tol) {
  const g = unitGaps(xs);
  if (g === null || !(tol > 0)) return null;
  const s = g.slice().sort((a, b) => a - b);
  let c = 1;
  for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > tol) c++;
  return c;
}

export { structure };
