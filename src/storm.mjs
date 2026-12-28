// storm.mjs — the hardest noise for a calendar: busy and quiet spells with no calendar anywhere in them. Markets bunch
// their big moves together, and a run of busy weeks can pass for a rhythm. So the spells here are as deep and as long as
// the series' own, and they are laid down by dice.
//   memory(l)                     → how much of a run of numbers' distance from their mean is still there one place on: 0
//                                   none, near 1 almost all. Read over the first root-of-n places, so the long spells count
//   spells(v, deep, keep, key, b) → the moves v with spells laid over them: deep is how far a spell reaches (in logs), keep
//                                   its memory. Number b of as many as anyone wants
//   storm(series, job, b, rule)   → the series again, both windows of it: its own moves dealt out whole in a random order,
//                                   under spells like its own
//   beat(n, share, b, rule)       → a daily series of n moves that are bigger on some weekdays than on others, so that the
//                                   weekday alone accounts for that share of the variance of their size, with spells then
//                                   laid over them
import { GRID } from './rigid.mjs';
import { hands as find } from './calendar.mjs';
import { even } from './even.mjs';
import { shuffled, walk } from './nulls.mjs';
import { uni } from '../vendor/konomi-colony/kernel/dice.mjs';
import { calm } from './calm.mjs';

const mean = (l) => l.reduce((s, x) => s + x, 0) / l.length, TAU = 2 * Math.PI, DAY = 86400000;

export const memory = calm((l) => {
  const m = mean(l), d = l.map((x) => x - m), far = Math.ceil(Math.sqrt(l.length)), sums = Array.from({ length: far + 1 }, (_, k) => d.slice(k).reduce((s, x, j) => s + x * d[j], 0));
  const from = (a, b) => sums.slice(a, b).reduce((s, x) => s + x, 0), whole = from(0, far);
  return whole > 0 ? Math.min(0.999, Math.max(0, from(1, far + 1) / whole)) : 0;
});

export const spells = calm((v, deep, keep, key, b) => {
  const dice = walk(v.length, 1, key, b), kick = Math.sqrt(1 - keep * keep);
  let at = 0;
  return Array.from(v, (x, j) => { at = j === 0 ? dice[0] : keep * at + kick * dice[j]; return x * Math.exp(deep * at); });
});

export const storm = calm((series, job, b, rule) => {
  const ms = job.at.map((row) => series.ms[row]), all = find(ms, job.unit, job.size, rule), own = even(job.v.map(Math.abs), all, GRID[1]), depth = own.pace.map(Math.log), m = mean(depth);
  const dealt = shuffled(job.v.map((x, j) => Math.sign(x) * own.a[j]), rule.seed + 7, b), values = spells(dealt, Math.sqrt(mean(depth.map((x) => (x - m) ** 2))), memory(depth), rule.seed + 8, b);
  return { ...series, how: 'asis', ms, values, volume: job.volume, side: job.side };
});

// a move is a bell-curve draw, so its size has mean m and variance 1 - m². A weekday factor of variance f makes that
// (1 + f) - m², and f m² of it is the weekday's own
export const beat = calm((n, share, b, rule) => {
  const m2 = 2 / Math.PI, factor = (share * (1 - m2)) / (m2 - share), turn = TAU * uni(rule.seed, b, 0, 8), from = Date.UTC(2001, 0, 1);
  const moves = Array.from(walk(n, 1, rule.seed + 9, b), (x, j) => x * (1 + Math.sqrt(2 * factor) * Math.cos((TAU * j) / 7 + turn)));
  return { how: 'asis', ms: moves.map((_, j) => from + j * DAY), values: spells(moves, 0.4, 0.95, rule.seed + 10, b), volume: null, side: null };
});
