// rigid.mjs — the engine's rigidity layer, asked the engine's own question on a market's own clock. The market is made
// into points: a tick of that clock falls each time the running total of its moves, sizes only, crosses one more equal
// step. The engine's pin (fifth-number, pin.pinCounting) then straightens the count, its setting picked on the validation
// window by the engine's rule (look5.selectConfig), and the test window is judged by the engine's four rules, unchanged
// (look5.verdicts5): number variance at twenty within a factor two of the target, gaps within 0.1 of the target law,
// every peak at 100 times background or more, and the peaks told from the rest with an AUC of 0.95.
//   events(xs, vs, step)       → the points
//   gauge(points, us, job, rule) → { ks, nv, minPeakOverBg, auc }
//   rigidity(job, us, rule)    → { chosen, test, unpinned, verdicts }: us are the periods the reading found
import { pinCounting } from '../vendor/fifth-number/src/pin.mjs';
import { profile } from '../vendor/fifth-number/src/repel.mjs';
import { numberVariance, gueNumberVariance } from '../vendor/fifth-number/src/numvar.mjs';
import { selectConfig, verdicts5 } from '../vendor/fifth-number/src/look5.mjs';
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { auc } from '../vendor/fifth-number/src/look2.mjs';
import { scan, level, taper } from './spectrum.mjs';
import { calm } from './calm.mjs';

export const GRID = Object.freeze([3, 5, 10, 20, 50].flatMap((W) => [0.5, 1].map((gamma) => Object.freeze({ W, gamma }))));   // look5, params5
const SPANS = [1, 5, 20], WINDOWS = 300;

/** events(xs, vs, step) → one point per move on average, at the moments the activity crosses equal steps */
export const events = calm((xs, vs, step) => {
  const n = vs.length, each = vs.reduce((s, v) => s + Math.abs(v), 0) / n, out = [];
  let done = 0;
  vs.forEach((v, j) => {
    const size = Math.abs(v), from = j === 0 ? xs[0] - step : xs[j - 1];
    while (out.length !== n && (out.length + 0.5) * each < done + size) out.push(from + ((xs[j] - from) * ((out.length + 0.5) * each - done)) / size);
    done += size;
  });
  return out;
});

/** gauge(points, us, job, rule) → what the engine's rules are read from: how a set of points is spaced, how evenly it is
 *  counted, and how far the periods us stand out of its own spectrum */
export const gauge = calm((points, us, job, rule) => {
  const sc = scan(points, points.map(() => 1), job.dial.sigma, job.step, rule), ws = taper(points, job.dial.sigma), tall = us.map((u) => structureW(points, ws, u) / level(sc, u));
  return { ks: profile(points).ksGUE, nv: SPANS.map((L) => numberVariance(points, L, WINDOWS)), minPeakOverBg: Math.min(...tall), auc: auc(tall, sc.S.map((s, i) => s / level(sc, sc.us[i]))) };
});

export const rigidity = calm((job, us, rule) => {
  const measure = (points) => gauge(points, us, job, rule);
  const target = SPANS.map(gueNumberVariance), early = events(job.early.x, job.early.v, job.step), late = events(job.late.x, job.late.v, job.step);
  const chosen = selectConfig(GRID.map((o) => ({ ...o, rows: [{ m: measure(pinCounting(early, o)) }] })), target[2]);
  const test = measure(pinCounting(late, chosen)), unpinned = measure(late);
  const verdicts = verdicts5({ chosen, heldOut: { ks: test.ks, numberVariance: test.nv, minPeakOverBg: test.minPeakOverBg }, unpinned: { numberVariance: unpinned.nv }, gueNumberVariance: target, testAuc: test.auc });
  return { chosen: { W: chosen.W, gamma: chosen.gamma }, target: target[2], test, unpinned, verdicts };
});
