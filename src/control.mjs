// control.mjs — the low-discrepancy controls: the comparison the engine's own ledger says was missed. Each one replaces
// the instrument's reading of the spectrum with periods laid down by a Halton sequence (fifth-number, sampling.halton),
// the evenest way known to spread points over a band, and leaves everything after that untouched.
//   searched(job, rule)  → the strong one: the same number of looks at the spectrum the instrument spent, spread evenly,
//                          and the tallest peaks among them
//   blind(job, rule)     → the same number of periods, spread evenly without looking; the best of rule.shifts spreads,
//                          chosen on the validation window alone
// Below them, the made series the instrument is tried on: the user's own moves with their order destroyed, a random walk,
// a wave planted in noise at a known strength, and a wave that keeps its beat for a while and then lets go.
import { halton } from '../vendor/fifth-number/src/sampling.mjs';
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { uni } from '../vendor/konomi-colony/kernel/dice.mjs';
import { peaks } from './spectrum.mjs';
import { fit, foretold } from './carry.mjs';
import { moves } from './moves.mjs';
import { shuffled, walk } from './nulls.mjs';
import { calm } from './calm.mjs';

const TAU = 2 * Math.PI;
/** spread(count, shift, lo, hi) → count frequencies, evenly over the band, in rising order */
export const spread = calm((count, shift, lo, hi) => halton(count, [2]).map(([h]) => lo + ((h + shift) % 1) * (hi - lo)).sort((a, b) => a - b));

const band = (job) => [job.first.us[0], job.first.us[job.first.us.length - 1]];
/** looks(job, rule) → how many times the instrument evaluated the spectrum to find its periods */
export const looks = calm((job, rule) => job.first.us.length + 2 * rule.climbs * job.found.length);

export const searched = calm((job, rule) => {
  const { xs, ws, bin, du } = job.first, us = spread(looks(job, rule), 0, ...band(job));
  return peaks({ xs, ws, bin, du, us, S: us.map((u) => structureW(xs, ws, u)), levels: new Map() }, { ...rule, climbs: 0 });
});

export const blind = calm((job, rule) => {
  const { x, v } = job.early, h = v.length / 2;
  let best = { score: -Infinity, us: [] };
  for (let s = 0; s !== rule.shifts; s++) {
    const us = spread(job.found.length, uni(rule.seed, s, 0, 6), ...band(job)), score = foretold(x.slice(h), v.slice(h), fit(x.slice(0, h), v.slice(0, h), us, rule.ridge));
    if (score > best.score) best = { score, us };
  }
  return best.us.map((u) => ({ u, period: TAU / u, height: structureW(job.first.xs, job.first.ws, u) }));
});

/** scramble(series, kind, b, rule) → the same series with its order destroyed ('shuffle'), or a random walk with the same
 *  volatility, length and dates ('walk'). Number b of as many as anyone wants */
export const scramble = calm((series, kind, b, rule) => {
  const { v, at } = moves(series.values, series.how), power = v.reduce((s, x) => s + x * x, 0) / v.length;
  const made = kind === 'shuffle' ? shuffled(v, rule.seed + 2, b) : walk(v.length, Math.sqrt(power), rule.seed + 3, b), pick = (list) => (list ? at.map((i) => list[i]) : null);
  return { ...series, how: 'asis', ms: pick(series.ms), values: Array.from(made), volume: pick(series.volume), side: pick(series.side) };
});

/** planted(n, period, share, b, rule) → white noise with a steady wave carrying that share of the variance */
export const planted = calm((n, period, share, b, rule) => {
  const turn = TAU * uni(rule.seed, b, 0, 7), size = Math.sqrt((2 * share) / (1 - share));
  return Array.from(walk(n, 1, rule.seed + 4, b), (x, t) => x + size * Math.cos((TAU * t) / period + turn));
});

/** drifting(n, period, memory, b, rule) → half white noise, half a resonance that keeps its beat for about memory moves
 *  and then lets go: the hardest thing to tell from a real cycle */
export const drifting = calm((n, period, memory, b, rule) => {
  const keep = Math.exp(-1 / memory), a = 2 * keep * Math.cos(TAU / period), lead = 4096, kicks = walk(n + lead, 1, rule.seed + 5, b), white = walk(n, 1, rule.seed + 6, b);
  let y = 0, before = 0;
  const ring = Array.from(kicks, (e) => { const next = a * y - keep * keep * before + e; before = y; y = next; return next; }).slice(lead), size = Math.sqrt(ring.reduce((s, x) => s + x * x, 0) / n);
  return ring.map((x, t) => x / size + white[t]);
});
