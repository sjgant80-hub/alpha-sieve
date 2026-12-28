// THE PRIMES, locally: sieve, additive spectrum, gap statistics, and the integer-relation check on ln p.

export const MAX_LIMIT = 2000000;
export const MAX_N = 1e9;

export function sieve(limit) {
  if (!Number.isInteger(limit) || limit < 2 || limit > MAX_LIMIT) return null;
  const comp = new Uint8Array(limit + 1);
  const out = [];
  for (let i = 2; i <= limit; i++) {
    if (comp[i] === 0) { out.push(i); for (let j = i * i; j <= limit; j += i) comp[j] = 1; }
  }
  return out;
}

// prime factorisation by trial division: [[p, exponent], ...]
function factor(n) {
  const out = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    let e = 0;
    while (m % p === 0) { m /= p; e++; }
    if (e > 0) out.push([p, e]);
  }
  if (m > 1) out.push([m, 1]);
  return out;
}

export function mobius(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_N) return null;
  const f = factor(n);
  return f.some((t) => t[1] > 1) ? 0 : (f.length % 2 === 0 ? 1 : -1);
}

export function totient(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_N) return null;
  return factor(n).reduce((acc, t) => acc * (t[0] - 1) * Math.pow(t[0], t[1] - 1), 1);
}

// S(k) = |sum_p exp(i k p)|^2 / pi(X) for the primes ps
export function primeStructure(ps, k) {
  if (!Array.isArray(ps) || ps.length < 1 || typeof k !== 'number' || !Number.isFinite(k)) return null;
  let c = 0, s = 0;
  for (const p of ps) { c += Math.cos(k * p); s += Math.sin(k * p); }
  return (c * c + s * s) / ps.length;
}

// Hardy-Littlewood / Vinogradov major arcs: sum_{p<=X} e(a p / q) ~ mu(q)/phi(q) pi(X)  (gcd(a,q)=1),
// so S(2 pi a/q) ~ (mu(q)/phi(q))^2 pi(X). Returns the predicted S.
export function majorArcPrediction(q, count) {
  const mu = mobius(q), ph = totient(q);
  if (mu === null || !(count > 0)) return null;      // totient is null exactly when mobius is
  return ((mu / ph) ** 2) * count;
}

// prime gaps scaled by ln p (mean ~ 1)
export function normalisedGaps(ps) {
  if (!Array.isArray(ps) || ps.length < 3) return null;
  const out = [];
  for (let i = 1; i < ps.length; i++) out.push((ps[i] - ps[i - 1]) * (1 / Math.log(ps[i - 1])));
  return out;
}

// search small integer relations c1 ln p1 + ... + ck ln pk = 0 with |c| <= H (exhaustive). Returns the first, or null.
export function relation(ps, H, tol) {
  if (!Array.isArray(ps) || ps.length < 2 || ps.length > 4 || !Number.isInteger(H) || H < 1 || H > 40) return null;
  const L = ps.map(Math.log), k = ps.length;
  const c = new Array(k).fill(-H);
  for (;;) {
    if (c.some((v) => v !== 0) && Math.abs(c.reduce((s, v, i) => s + v * L[i], 0)) < tol) return c.slice();
    let i = 0;
    while (c[i] === H) { c[i] = -H; i++; }            // c[k] is undefined: the odometer stops there
    if (i === k) return null;
    c[i]++;
  }
}
