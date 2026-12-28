// instrument.mjs — the whole reading, end to end, in three pure steps, so a page can share the middle one out over workers
// and still get the answer one machine would:
//   begin(series, rule)               → a job, or { refused, why, have, need }
//   sheet(job, name, from, to, rule)  → surrogates from..to-1 of one null, scored at every period
//   end(job, sheets, rule)            → the result: every peak with its trial, the readers, the gate at every bar
//   read(series, rule)                → all three at once, on this machine
// series: { ms: [ms or null], values, volume, side, how }     one entry per row, in time order
import { clock } from './clock.mjs';
import { moves } from './moves.mjs';
import { wall } from './wall.mjs';
import { turn } from './dial.mjs';
import { scan, peaks, level, taper } from './spectrum.mjs';
import { fit, carriers, arrive, arrived, foretold } from './carry.mjs';
import { kinds, copier } from './nulls.mjs';
import { draw, crowd, against } from './trial.mjs';
import { readers } from './readers.mjs';
import { along } from './gate.mjs';
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { calm } from './calm.mjs';

export const NULLS = Object.freeze(['phase', 'iaaft', 'block']);
const centred = (v) => { const m = v.reduce((s, x) => s + x, 0) / v.length; return v.map((x) => x - m); };
const still = (v) => v.every((x) => x === v[0]);

/** carryOver(early, late, step, sigma, us, rule) → periods us fitted in the early window and run into the late one */
export const carryOver = calm((early, late, step, sigma, us, rule) => {
  const waves = fit(early.x, early.v, us, rule.ridge), sc = scan(late.x, late.v, sigma, step, rule), weights = taper(late.x, sigma);
  const levels = waves.map((w) => level(sc, w.u)), rows = carriers(late.x, weights, waves);
  return { waves, sc, weights, levels, rows, carried: arrive(rows, weights, late.v, levels), later: waves.map((w, k) => structureW(late.x, sc.ws, w.u) / levels[k]) };
});

export const begin = calm((series, rule) => {
  const m = moves(series.values, series.how), w = wall(m.v.length, rule);
  if (w === null) return { refused: 'TOO SHORT', why: `the dial needs a window to choose in and a later one to report in, of at least ${rule.least} moves each`, have: m.v.length, need: 2 * rule.least };
  const c = clock(series.ms), at = m.at.slice(w.validation[0]), x0 = c.x[m.at[w.test[0]]], x = at.map((i) => c.x[i] - x0), v = m.v.slice(w.validation[0]);
  const before = v.slice(0, w.size), after = v.slice(w.size), early = { x: x.slice(0, w.size), v: centred(before) }, late = { x: x.slice(w.size), v: centred(after) };
  if (still(before) || still(after)) return { refused: 'FLAT', why: 'nothing moves in one of the two windows', have: m.v.length, need: 2 * rule.least };
  const pick = (list) => (list ? at.map((i) => list[i]) : null);
  const dial = turn(early.x, early.v, c.step, w.parts, rule), first = scan(early.x, early.v, dial.sigma, c.step, rule), found = peaks(first, rule);
  const base = { how: m.how, unit: c.unit, step: c.step, size: w.size, parts: w.parts, at, x, v, volume: pick(series.volume), side: pick(series.side), early, late, dial, first };
  return { ...base, ...aim(base, dial.sigma, found, rule) };
});

/** aim(base, sigma, found, rule) → the same two windows with another set of periods carried over the wall: how every rival
 *  that picks its periods some other way is given exactly the instrument's own treatment from there on */
export const aim = calm((base, sigma, found, rule) => ({ found, ...carryOver(base.early, base.late, base.step, sigma, found.map((p) => p.u), rule) }));

export const sheet = calm((job, name, from, to, rule) => {
  const copy = copier(job.late.v, job.parts, rule.seed, rule.rounds);
  return draw((v) => arrive(job.rows, job.weights, v, job.levels), (b) => copy(name, b), from, to);
});

/** trials(job, crowds, rule) → every peak with its trial: against each null, the hardest version of it counts */
export const trials = calm((job, crowds, rule) => {
  return judge(job.found.map((p, k) => ({ u: p.u, period: p.period, early: p.height, later: job.later[k], carried: job.carried[k] })), crowds, rule.alpha);
});

/** judge(peaks, crowds, alpha) → the same peaks, each with its trial and whether it lives: what a verifier runs again */
export const judge = calm((peaks, crowds, alpha) => {
  const heights = peaks.map((p) => p.carried), each = Object.keys(crowds).map((name) => ({ name, rows: against(heights, crowds[name], alpha) }));
  return peaks.map((p, k) => {
    const hardest = (kind) => each.filter((t) => t.name.startsWith(kind)).map((t) => ({ name: t.name, ...t.rows[k] })).reduce((a, b) => (b.p > a.p ? b : a));
    const trial = Object.fromEntries(NULLS.map((kind) => [kind, hardest(kind)]));
    return { ...p, trial, alive: NULLS.every((kind) => trial[kind].p <= alpha) };
  });
});

export const end = calm((job, sheets, rule) => {
  const crowds = Object.fromEntries(kinds(job.size).map((name) => [name, crowd(sheets[name])])), list = trials(job, crowds, rule), lives = job.waves.filter((_, k) => list[k].alive);
  const evidence = readers({ t: job.x, v: job.v, volume: job.volume, side: job.side, step: job.step, wall: job.size }, lives, rule);
  return { peaks: list, crowds, alive: lives.length, foretold: foretold(job.late.x, job.late.v, lives), arrived: lives.length ? arrived(job.late.x, job.weights, job.late.v, lives) : null, evidence, strip: along(evidence) };
});

/** quick(job, rule) → which peaks live, found with fewer copies: a peak that rule.hint of the first rule.first copies of any
 *  null reach is dead there and then, and only a job with a peak still standing is given the full trial */
export const quick = calm((job, rule) => {
  let standing = job.found.map(() => true);
  for (const draws of [rule.first, rule.draws]) {
    for (const name of kinds(job.size)) {
      if (!standing.includes(true)) return standing;
      const t = against(job.carried, crowd(sheet(job, name, 0, draws, rule)), rule.alpha);
      standing = standing.map((up, k) => up && (draws === rule.draws ? t[k].p <= rule.alpha : t[k].reached < rule.hint));
    }
  }
  return standing;
});

export const read = calm((series, rule) => {
  const job = begin(series, rule);
  if (job.refused) return { job, result: null };
  return { job, result: end(job, Object.fromEntries(kinds(job.size).map((name) => [name, sheet(job, name, 0, rule.draws, rule)])), rule) };
});
