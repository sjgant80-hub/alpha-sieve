// fourier.mjs — the discrete Fourier transform of any length: blocks as long as the length's odd part are summed
// directly, then doubled up. The surrogates are built on it, two real series at a time.
//   plan(n)                     → the tables for n points, or null
//   transform(plan, re, im, s)  → { re, im }: s = -1 forward, s = +1 back (not divided by n)
//   both(plan, a, b)            → the spectra of two real series from one transform: { ar, ai, br, bi }
//   back(plan, ar, ai, br, bi)  → the two real series those spectra belong to: { a, b }
import { calm, whole } from './calm.mjs';

export const MAX_N = 65536;

export const plan = calm((n) => {
  if (whole(n, MAX_N) === 0) return null;
  const cos = new Float64Array(n), sin = new Float64Array(n);
  for (let k = 0; k !== n; k++) { const a = (2 * Math.PI * k) / n; cos[k] = Math.cos(a); sin[k] = Math.sin(a); }
  const twos = n & -n;                                                         // the largest power of two in n
  let first = [0];
  for (let h = 1; h < twos; h *= 2) first = [...first.map((x) => 2 * x), ...first.map((x) => 2 * x + 1)];
  return { n, odd: n / twos, first: Uint32Array.from(first), cos, sin };
});

export const transform = calm((p, re, im, sign) => {
  const { n, odd, first, cos, sin } = p, R = new Float64Array(n), I = new Float64Array(n), blocks = first.length;
  for (let b = 0; b !== blocks; b++) {
    for (let k = 0; k !== odd; k++) {
      let x = 0, y = 0;
      for (let j = 0; j !== odd; j++) {
        const q = ((j * k) % odd) * blocks, c = cos[q], s = sign * sin[q], u = re[first[b] + j * blocks], v = im[first[b] + j * blocks];
        x += u * c - v * s; y += u * s + v * c;
      }
      R[b * odd + k] = x; I[b * odd + k] = y;
    }
  }
  for (let h = odd; h !== n; h *= 2) {
    const hop = n / (2 * h);
    for (let at = 0; at !== n; at += 2 * h) {
      for (let k = at, q = 0; q !== h * hop; k++, q += hop) {
        const c = cos[q], s = sign * sin[q], x = R[k + h], y = I[k + h], u = x * c - y * s, v = x * s + y * c;
        R[k + h] = R[k] - u; I[k + h] = I[k] - v; R[k] += u; I[k] += v;
      }
    }
  }
  return { re: R, im: I };
});

export const both = calm((p, a, b) => {
  const { re, im } = transform(p, a, b, -1), n = p.n, ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n);
  for (let k = 0; k !== n; k++) {
    const m = (n - k) % n;
    ar[k] = (re[k] + re[m]) / 2; ai[k] = (im[k] - im[m]) / 2; br[k] = (im[k] + im[m]) / 2; bi[k] = (re[m] - re[k]) / 2;
  }
  return { ar, ai, br, bi };
});

export const back = calm((p, ar, ai, br, bi) => {
  const n = whole(p.n, MAX_N), x = new Float64Array(n), y = new Float64Array(n);
  for (let k = 0; k !== n; k++) { x[k] = (ar[k] - bi[k]) / n; y[k] = (ai[k] + br[k]) / n; }
  const { re, im } = transform(p, x, y, 1);
  return { a: re, b: im };
});
