// carry.mjs — carrying a reading forward over the wall. The engine's least squares (fifth-number, explicit.fitField)
// gives every period found in the earlier window its size and its beat; the same waves are then run on, unchanged, into
// the later window. A phase-randomised copy has exactly the same spectrum as the data, so the height of a peak can never
// beat it. What a copy cannot keep is the beat: whether the wave ARRIVES in the later window where the earlier one said.
//   fit(xs, vs, us, ridge)               → [{ u, a, b }], the waves
//   wave(w, t)                           → that wave's value at time t
//   carriers(xs, weights, waves)         → each wave at the later window's times, under the same taper, at unit size
//   arrive(rows, weights, vs, levels)    → each wave's carried height: the part of its spectral height that arrived on the
//                                          beat, over the background (below zero: it arrived upside down)
//   arrived(xs, weights, vs, waves)      → how much of the size the earlier window gave the waves turned up, on the beat, in
//                                          the later one: 1 is all of it, 0 none, below 0 upside down
//   foretold(xs, vs, waves)              → the share of the window's variance that moves with the waves carried into it
//                                          (their squared correlation; below zero when they run against it)
import { fitField, evalField } from '../vendor/fifth-number/src/explicit.mjs';
import { asTerms } from '../vendor/fifth-number/src/rival.mjs';
import { pearson } from '../vendor/fifth-number/src/look2.mjs';
import { calm, size } from './calm.mjs';

export const fit = calm((xs, vs, us, ridge) => {
  const c = fitField(xs.map((t, j) => ({ t, s: vs[j] })), asTerms(us), ridge * xs.length);
  return c === null ? [] : us.map((u, k) => ({ u, a: c[2 * k], b: c[2 * k + 1] }));
});

export const wave = calm((w, t) => evalField([w.a, w.b], asTerms([w.u]), t));

export const carriers = calm((xs, weights, waves) => {
  return waves.map((w) => { const tall = Math.sqrt(w.a * w.a + w.b * w.b); return Float64Array.from(xs, (t, j) => (weights[j] * wave(w, t)) / tall); });
});

export const arrive = calm((rows, weights, vs, levels) => {
  const n = size(vs);
  let energy = 0;
  for (let j = 0; j !== n; j++) { const x = weights[j] * vs[j]; energy += x * x; }
  return rows.map((row, k) => { let c = 0; for (let j = 0; j !== n; j++) c += row[j] * vs[j]; return (c * Math.abs(c)) / energy / levels[k]; });
});

export const sumOf = calm((waves, t) => waves.reduce((s, w) => s + wave(w, t), 0));

export const arrived = calm((xs, weights, vs, waves) => {
  let met = 0, sent = 0;
  xs.forEach((t, j) => { const f = weights[j] * sumOf(waves, t); met += f * weights[j] * vs[j]; sent += f * f; });
  return sent === 0 ? 0 : met / sent;
});

export const foretold = calm((xs, vs, waves) => {
  const r = pearson(xs.map((t) => sumOf(waves, t)), vs);
  return r === null ? 0 : r * Math.abs(r);
});
