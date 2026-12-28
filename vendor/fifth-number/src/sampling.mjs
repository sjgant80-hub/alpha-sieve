// Reference point sets for the discrepancy comparison: Halton (radical inverse) and Kronecker ({n alpha}).
// The claim "a log-prime Kronecker/cut-and-project set samples better than the standard low-discrepancy
// sequences" is only worth making against THESE, not against an RNG.

export const MAX_N = 200000;

// the radical inverse of n in an integer base b >= 2 (van der Corput)
export function radicalInverse(n, b) {
  if (!Number.isInteger(n) || n < 0 || !Number.isInteger(b) || b < 2) return null;
  let f = 1 / b, r = 0, m = n;
  while (m > 0) { r += f * (m % b); m = Math.floor(m / b); f /= b; }
  return r;
}

// N points of the Halton sequence in the given bases (n = 1..N)
export function halton(N, bases) {
  if (!Number.isInteger(N) || N < 1 || N > MAX_N || !Array.isArray(bases) || bases.length < 1 || bases.length > 8) return null;
  const out = [];
  for (let n = 1; n <= N; n++) {
    const p = bases.map((b) => radicalInverse(n, b));
    if (p.some((v) => v === null)) return null;
    out.push(p);
  }
  return out;
}

// N points {n alpha_1}, ..., {n alpha_d} (n = 1..N)
export function kronecker(N, alphas) {
  if (!Number.isInteger(N) || N < 1 || N > MAX_N || !Array.isArray(alphas) || alphas.length < 1 || alphas.length > 8) return null;
  if (!alphas.every((a) => typeof a === 'number' && Number.isFinite(a))) return null;
  const out = [];
  for (let n = 1; n <= N; n++) out.push(alphas.map((a) => { const v = n * a; return v - Math.floor(v); }));
  return out;
}
