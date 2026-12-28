// THE LEVEL-REPULSION LAYER (round 2). Cut-and-project sets have a finite set of gap lengths and no repulsion tail;
// the zeta zeros have GUE repulsion. This layer is a deterministic nearest-neighbour log-gas relaxation of a point set:
//     u_i <- u_i + eta * F_i ;  u_i <- u_i - kappa * (u_i - u0_i),     F_i = sum_{|j-i|<=reach} (u_i - u_j) / ((u_i-u_j)^2 + eps^2)
// in units of the mean spacing. kappa is the spring back to the original (peak-preserving) positions: kappa = 1
// returns the input, kappa = 0 is free repulsion. The measured trade-off between GUE-ness and Bragg-peak
// retention as kappa and the noise move. noise > 0 adds a seeded Gaussian kick (in mean-spacing units) to every point
// each step: a stochastic, Dyson-Brownian-motion-style layer. noise = 0 is the round-2 deterministic flow, bit for bit.
// retention as kappa moves is the round-2 answer to "can both coexist".
import { ks, gueCdf, variance, fractionBelow } from './zeta.mjs';
import { rng } from './rng.mjs';

export const MAX_N = 100000, MAX_STEPS = 2000;

// a standard normal from two uniforms (Box-Muller); 1 - u keeps the log argument positive
export function normal(next) {
  if (typeof next !== 'function') return null;
  return Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()); }

export function relax(xs, o) {
  const p = o && typeof o === 'object' ? o : {};
  const steps = p.steps === undefined ? 40 : p.steps, eta = p.eta === undefined ? 0.05 : p.eta;
  const noise = p.noise === undefined ? 0 : p.noise, seed = p.seed === undefined ? 1 : p.seed;
  const kappa = p.kappa === undefined ? 0.1 : p.kappa, reach = p.reach === undefined ? 4 : p.reach, eps = p.eps === undefined ? 0.15 : p.eps;
  if (!Array.isArray(xs) || xs.length < 3 || xs.length > MAX_N || xs.some((v) => typeof v !== 'number' || !Number.isFinite(v))) return null;
  if (!Number.isInteger(steps) || steps < 0 || steps > MAX_STEPS || !Number.isInteger(reach) || reach < 1 || reach > 2000) return null;
  if (![eta, kappa, eps, noise, seed].every((v) => typeof v === 'number' && Number.isFinite(v)) || eta < 0 || kappa < 0 || kappa > 1 || !(eps > 0) || noise < 0 || noise > 1) return null;
  for (let i = 1; i < xs.length; i++) if (!(xs[i] > xs[i - 1])) return null;
  const n = xs.length, mean = (xs[n - 1] - xs[0]) / (n - 1);
  const u0 = xs.map((v) => v / mean), u = u0.slice(), next = rng(seed);
  for (let s = 0; s < steps; s++) {
    const F = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let d = 1; d <= reach && i + d < n; d++) {
      const r = u[i + d] - u[i], f = r / (r * r + eps * eps);
      F[i] -= f; F[i + d] += f;
    }
    for (let i = 0; i < n; i++) { u[i] += Math.max(-0.2, Math.min(0.2, eta * F[i])) + noise * normal(next); u[i] -= kappa * (u[i] - u0[i]); }
  }
  for (let i = 1; i < n; i++) if (!(u[i] > u[i - 1])) u[i] = u[i - 1] + 1e-9;      // the flow never reorders points; guard against float ties
  return u.map((v) => v * mean);
}

// gap-statistics profile of a point set (gaps normalised to mean 1): how GUE-like is it?
export function profile(xs) {
  if (!Array.isArray(xs) || xs.length < 8) return null;
  const g = [];
  for (let i = 1; i < xs.length; i++) g.push(xs[i] - xs[i - 1]);
  const m = g.reduce((a, b) => a + b, 0) / g.length;
  const s = g.map((v) => v / m);
  return { n: s.length, variance: variance(s), below025: fractionBelow(s, 0.25), ksGUE: ks(s, gueCdf) };
}
