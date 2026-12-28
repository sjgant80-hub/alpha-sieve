// dial.mjs — the one dial, sigma, set by the engine's own rule (fifth-number, train.selectSigma) and never by eye. The
// whole trial is run in small inside the validation window: each setting reads one half, carries its periods into the
// other, and faces the same strong copies the test window will; then the halves change places. Each period scores the
// chance that the real wave stands above a copy of itself (the engine's AUC); a slot with no period in it scores a coin
// toss; and a setting is worth what it scores against the kind of copy that is hardest on it. A tie goes to the setting
// whose copies reach least high. The test window is not an argument, so it cannot be looked at.
//   score(heights, sheets, slots)    → { auc, leak }: heights of the real waves, sheets[kind][copy][period] of the copies
//   turn(xs, vs, step, parts, rule)  → { sigma, rows: [{ sigma, auc, leak, periods }] }
//   wrong(sigma, sigmas)             → the setting furthest from the chosen one, in ratio: the dial held wrong
import { selectSigma } from '../vendor/fifth-number/src/train.mjs';
import { auc } from '../vendor/fifth-number/src/look2.mjs';
import { scan, peaks, level, taper } from './spectrum.mjs';
import { fit, carriers, arrive } from './carry.mjs';
import { kinds, copier } from './nulls.mjs';
import { calm } from './calm.mjs';

const sum = (list) => list.reduce((s, x) => s + x, 0);

export const score = calm((heights, sheets, slots) => {
  const each = sheets.map((sheet) => (sum(heights.map((h, k) => auc([h], sheet.map((row) => row[k])))) + 0.5 * (slots - heights.length)) / slots);
  return { auc: Math.min(...each), leak: Math.max(...sheets.flat(2)) };
});

export const turn = calm((xs, vs, step, parts, rule) => {
  const h = vs.length / 2, half = [{ x: xs.slice(0, h), v: vs.slice(0, h) }, { x: xs.slice(h), v: vs.slice(h) }], names = kinds(h);
  const copies = half.map(({ v }) => { const copy = copier(v, parts / 2, rule.seed + 1, rule.rounds); return names.map((name) => Array.from({ length: rule.copies }, (_, b) => copy(name, b))); });
  const rows = rule.sigmas.map((sigma) => {
    const read = half.map(({ x, v }) => scan(x, v, sigma, step, rule));
    const folds = half.map((from, f) => {
      const { x, v } = half[1 - f], waves = fit(from.x, from.v, peaks(read[f], rule).map((p) => p.u), rule.ridge), levels = waves.map((w) => level(read[1 - f], w.u)), weights = taper(x, sigma), at = carriers(x, weights, waves);
      const height = (list) => arrive(at, weights, list, levels);
      return { periods: waves.length, ...score(height(v), copies[1 - f].map((set) => set.map(height)), rule.peaks) };
    });
    return { sigma, periods: sum(folds.map((f) => f.periods)), bands: [{ auc: sum(folds.map((f) => f.auc)) / 2, maxCompositeOverBg: Math.max(...folds.map((f) => f.leak)) }] };
  });
  return { sigma: selectSigma(rows, 0).sigma, rows: rows.map((r) => ({ sigma: r.sigma, auc: r.bands[0].auc, leak: r.bands[0].maxCompositeOverBg, periods: r.periods })) };
});

export const wrong = calm((sigma, sigmas) => sigmas.reduce((far, s) => (Math.abs(Math.log(s / sigma)) > Math.abs(Math.log(far / sigma)) ? s : far), sigma));
