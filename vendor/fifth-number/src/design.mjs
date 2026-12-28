// THE DESIGNED WINDOW (round 3). Round 2's red: a rank-k module is a group, so its diffraction has a peak at the log of
// EVERY smooth number, while the explicit formula supports prime powers only. Weights fix that without moving a point:
// give point j the signed weight      w_j = sum_m a_m cos(u_m x_j),     u_m = ln n_m,
// i.e. modulate the strip by cosines at the target frequencies. The amplitude at every target u_m' is then LINEAR in a,
//     A(m') = sum_m a_m * (1/N) sum_j cos(u_m x_j) exp(i u_m' x_j),
// so we solve it: amplitude Lambda(n)/sqrt(n) at prime powers, ZERO at the other smooth numbers (ridge-regularised
// least squares, exact linear algebra on the actual point set). The weights are SIGNED: a signed-measure model set.
import { PRIMES, smooth } from './primecut.mjs';

// the smooth numbers 2..bound over the first k primes
export function targets(k, bound) {
  if (!Number.isInteger(k) || k < 1 || k > PRIMES.length || !Number.isInteger(bound) || bound < 2 || bound > 1000) return null;
  const out = [];
  for (let n = 2; n <= bound; n++) {
    if (!smooth(n, k)) continue;
    let m = n, p0 = 0, j = 0;
    for (const p of PRIMES.slice(0, k)) if (m % p === 0) { p0 = p; while (m % p === 0) { m /= p; j++; } break; }
    out.push({ n, prime: m === 1 ? p0 : 0, j: m === 1 ? j : 0 });       // m === 1 after stripping the smallest prime: a prime power
  }
  return out;
}

// the explicit-formula amplitude Lambda(n)/sqrt(n): ln p / p^(j/2) at a prime power, 0 elsewhere
export function amplitude(t) {
  if (t === null || typeof t !== 'object' || !(t.n > 0) || !Number.isFinite(t.prime)) return null;
  return t.prime === 0 ? 0 : Math.log(t.prime) / Math.sqrt(t.n);
}

// Gaussian elimination with partial pivoting; null if singular
export function solve(A, b) {
  if (!Array.isArray(b)) return null;
  const n = b.length;
  if (!Array.isArray(A) || A.length !== n || n < 1 || n > 200 || A.some((r) => !Array.isArray(r) || r.length !== n)) return null;
  const M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (!(Math.abs(M[p][c]) > 1e-12)) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let q = c; q <= n; q++) M[r][q] -= f * M[c][q];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

// ridge least squares  min |M a - t|^2 + ridge |a|^2
export function lstsq(M, t, ridge) {
  if (!Array.isArray(M) || M.length < 1 || !Array.isArray(t) || t.length !== M.length || !(ridge >= 0) || !Number.isFinite(ridge)) return null;
  const k = M[0].length;
  if (k < 1 || M.some((r) => !Array.isArray(r) || r.length !== k)) return null;
  const G = Array.from({ length: k }, (_, a) => Array.from({ length: k }, (__, b) => M.reduce((s, r) => s + r[a] * r[b], 0) + (a === b ? ridge : 0)));
  const y = Array.from({ length: k }, (_, a) => M.reduce((s, r, i) => s + r[a] * t[i], 0));
  return solve(G, y);
}

// Design the weights for the point set xs so that the diffraction amplitude at ln n equals amp(n) on the targets.
// Returns { ws, coeffs, targets, residual } (ws signed, scaled to max |w| = 1) or null.
export function designWeights(xs, k, bound, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const ridge = o.ridge === undefined ? 1e-6 : o.ridge;
  if (!Array.isArray(xs) || xs.length < 8 || xs.some((v) => typeof v !== 'number')) return null;      // NaN / Infinity points make the system singular: solve() refuses
  const T = targets(k, bound);
  if (T === null) return null;                                  // targets() always holds at least the number 2
  const N = xs.length, u = T.map((t) => Math.log(t.n));
  const rows = [], rhs = [];
  for (let a = 0; a < T.length; a++) {
    const re = [], im = [];
    for (let b = 0; b < T.length; b++) {
      let c = 0, s = 0;
      for (let j = 0; j < N; j++) { const w = Math.cos(u[b] * xs[j]); c += w * Math.cos(u[a] * xs[j]); s += w * Math.sin(u[a] * xs[j]); }
      re.push((2 * c) / N); im.push((2 * s) / N);
    }
    rows.push(re); rhs.push(amplitude(T[a]));
    rows.push(im); rhs.push(0);
  }
  const a = lstsq(rows, rhs, ridge);
  if (a === null) return null;
  const raw = xs.map((x) => a.reduce((s, c, m) => s + c * Math.cos(u[m] * x), 0));
  const top = Math.max(...raw.map(Math.abs));
  if (!(top > 0)) return null;
  const ws = raw.map((v) => v / top);
  const resid = Math.sqrt(rows.reduce((s, r, i) => s + (r.reduce((q, v, m) => q + v * a[m], 0) - rhs[i]) ** 2, 0));
  return { ws, coeffs: a, targets: T, residual: resid };
}
