// nulls.mjs — the strong controls. Each takes the user's own test window and destroys one thing, exactly:
//   phased     phase-randomised: every segment keeps its own power spectrum to the last digit, and loses its phases
//   iaaft      every segment keeps its own values exactly and its own spectrum to about one per cent
//   blocks     real moves, cut into blocks and laid down in a new order
//   shuffled   the user's own moves in a random order
//   walk       a random walk's moves: the same volatility and length, no structure
//   kinds(n)                       → the names of every strong copy a window of n moves is tried against
//   copier(v, parts, key, rounds)  → (name, b) → copy number b of that kind
// The dice are konomi-colony's counter hash: draw (key, surrogate, place, stream) is the same number wherever and in
// whatever order it is computed, so the work can be split over workers and still give one answer.
import { MAX_N, plan, both, back } from './fourier.mjs';
import { uni } from '../vendor/konomi-colony/kernel/dice.mjs';
import { calm, whole, size } from './calm.mjs';

const TAU = 2 * Math.PI;
export const STREAM = Object.freeze({ phase: 1, start: 2, shuffle: 3, radius: 4, angle: 5, block: 100 });

/** segments(v, M) → what the two spectral nulls need: the spectrum, amplitudes and sorted values of each of the M equal
 *  segments (M even: they travel in pairs), or null when v does not split into M whole segments */
export const segments = calm((v, M) => {
  const x = Float64Array.from(v), L = x.length / M, p = plan(L);
  if (p === null || M % 2 !== 0) return null;
  const parts = Array.from({ length: M }, (_, s) => {
    const part = x.slice(s * L, (s + 1) * L), f = both(p, part, new Float64Array(L));
    return { re: f.ar, im: f.ai, amp: f.ar.map((a, k) => Math.sqrt(a * a + f.ai[k] * f.ai[k])), sorted: part.sort() };
  });
  return { L, M, p, parts };
});

function turned(S, s, key, b) {
  const L = S.L, re = S.parts[s].re.slice(), im = S.parts[s].im.slice();
  for (let k = 1; k < L - k; k++) {
    const a = TAU * uni(key, b, s * L + k, STREAM.phase), c = Math.cos(a), d = Math.sin(a), x = re[k], y = im[k];
    re[k] = x * c - y * d; im[k] = x * d + y * c; re[L - k] = re[k]; im[L - k] = -im[k];
  }
  if (L % 2 === 0) re[L / 2] *= 1 - 2 * Math.floor(2 * uni(key, b, s * L, STREAM.phase));   // the fastest wave is real: only its sign is free
  return { re, im };
}

export const phased = calm((S, key, b) => {
  const out = new Float64Array(S.L * S.M);
  for (let s = 0; s !== S.M; s += 2) {
    const f = turned(S, s, key, b), g = turned(S, s + 1, key, b), r = back(S.p, f.re, f.im, g.re, g.im);
    out.set(r.a, s * S.L); out.set(r.b, (s + 1) * S.L);
  }
  return out;
});

/** rankOnto(shape, sorted) → the sorted values laid out in the order of shape: its smallest place gets the smallest value.
 *  Each place is packed under its value into one whole number, so a plain numeric sort ranks them; places whose values
 *  agree to one part in GRAINS are filled left to right. */
export const GRAINS = 2 ** 40;
export const rankOnto = calm((shape, sorted) => {
  const n = size(shape), key = new Float64Array(n), out = new Float64Array(n);
  let lo = Infinity, hi = -Infinity;
  for (const x of shape) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
  const grain = (hi - lo || 1) / GRAINS;
  for (let i = 0; i !== n; i++) key[i] = Math.floor((shape[i] - lo) / grain) * n + i;
  key.sort();
  for (let r = 0; r !== n; r++) out[key[r] - Math.floor(key[r] / n) * n] = sorted[r];
  return out;
});

export const iaaft = calm((S, key, b, rounds) => {
  const { L, M, p, parts } = S, out = new Float64Array(L * M), passes = whole(rounds, 1000);
  const start = (s) => rankOnto(parts[s].sorted.map((_, i) => uni(key, b, s * L + i, STREAM.start)), parts[s].sorted);
  const fit = (re, im, amp) => { for (let k = 0; k !== L; k++) { const g = amp[k] / (Math.sqrt(re[k] * re[k] + im[k] * im[k]) || 1); re[k] *= g; im[k] *= g; } };
  for (let s = 0; s !== M; s += 2) {
    const A = parts[s], B = parts[s + 1];
    let x = start(s), y = start(s + 1);
    for (let r = 0; r !== passes; r++) {
      const f = both(p, x, y);
      fit(f.ar, f.ai, A.amp); fit(f.br, f.bi, B.amp);
      const g = back(p, f.ar, f.ai, f.br, f.bi);
      x = rankOnto(g.a, A.sorted); y = rankOnto(g.b, B.sorted);
    }
    out.set(x, s * L); out.set(y, (s + 1) * L);
  }
  return out;
});

export const blocks = calm((v, len, key, b) => {
  const n = size(v), out = new Float64Array(n);
  let from = 0;
  for (let j = 0; j !== n; j++) {
    if (j % len === 0) from = Math.floor(n * uni(key, b, j / len, STREAM.block + len));
    out[j] = v[(from + (j % len)) % n];
  }
  return out;
});

/** lengths(n) → the block lengths a window of n moves is tested at: the cube root, the square root, an eighth */
const root = (n, power) => { let r = 1; while (r ** power < whole(n, MAX_N)) r++; return r; };   // the smallest whole number whose power reaches n
export const lengths = calm((n) => [root(n, 3), root(n, 2), Math.ceil(n / 8)]);

export const kinds = calm((n) => ['phase', 'iaaft', ...lengths(n).map((l) => `block ${l}`)]);

export const copier = calm((v, parts, key, rounds) => {
  const S = segments(v, parts);
  return (name, b) => (name === 'phase' ? phased(S, key, b) : name === 'iaaft' ? iaaft(S, key, b, rounds) : blocks(v, Number(name.split(' ')[1]), key, b));
});

export const shuffled = calm((v, key, b) => {
  const x = Float64Array.from(v);
  for (let i = x.length - 1; i >= 1; i--) { const j = Math.floor((i + 1) * uni(key, b, i, STREAM.shuffle)), t = x[i]; x[i] = x[j]; x[j] = t; }
  return x;
});

export const walk = calm((n, sd, key, b) => {
  return Float64Array.from({ length: whole(n, MAX_N) }, (_, i) => sd * Math.sqrt(-2 * Math.log(1 - uni(key, b, i, STREAM.radius))) * Math.cos(TAU * uni(key, b, i, STREAM.angle)));
});
