// readers.mjs — the three readers. Each looks at a different thing, only at what was known at that bar, and says one of:
// only a rise is supported, only a fall is supported, both sides are open, or nothing is. Its limits are read off the
// validation window and never moved. Evidence is a whole number from 1 to rule.strength.
//   macro   the waves that survived every null: which way are they due next? No surviving wave, no support at all
//   flow    signed volume over the last moves (the file's own sides, else the tick rule; no volume, each move counts once)
//   risk    its limits. Inside them, both sides are open. Too deep a fall and it cannot sign a rise; too steep a climb and
//           it cannot sign a fall; past both, or too wild, and it signs nothing
//   lean(r, lo, hi, most, strength)              → [rise, fall]
//   readers(bars, waves, rule)                   → { macro: [[rise, fall] …], flow: …, risk: … }, one pair per test bar
//     bars: { t, v, volume, side, step, wall }   the moves of both windows in order; the test window starts at index wall
import { sumOf } from './carry.mjs';
import { calm } from './calm.mjs';

export const quantile = calm((values, q) => { const s = Float64Array.from(values).sort(); return s[Math.floor(q * (s.length - 1))]; });

export const lean = calm((r, lo, hi, most, strength) => {
  const k = 1 + Math.floor((strength - 1) * Math.min(1, Math.abs(r) / most));
  return r > hi ? [k, 0] : r < lo ? [0, k] : [1, 1];
});

/** split(readings, wall, rule) → each test reading as evidence, against the thirds of the validation readings */
function split(readings, wall, rule) {
  const seen = readings.slice(0, wall), lo = quantile(seen, rule.middle), hi = quantile(seen, 1 - rule.middle), most = quantile(seen.map(Math.abs), rule.limit) || 1;
  return readings.slice(wall).map((r) => lean(r, lo, hi, most, rule.strength));
}

export const macro = calm((bars, waves, rule) => {
  if (waves.length === 0) return bars.t.slice(bars.wall).map(() => [0, 0]);
  return split(bars.t.map((t) => sumOf(waves, t + bars.step)), bars.wall, rule);
});

const last = (list, j, many) => list.slice(Math.max(0, j + 1 - many), j + 1);
const sum = (list) => list.reduce((s, x) => s + x, 0);

export const flow = calm((bars, rule) => {
  const signed = bars.v.map((v, j) => (bars.side ? bars.side[j] : Math.sign(v)) * (bars.volume ? bars.volume[j] : 1)), size = signed.map(Math.abs);
  return split(signed.map((_, j) => sum(last(signed, j, rule.flow)) / (sum(last(size, j, rule.flow)) || 1)), bars.wall, rule);
});

export const risk = calm((bars, rule) => {
  let at = 0;
  const level = bars.v.map((v) => (at += v)), wide = 8 * rule.flow;
  const now = level.map((x, j) => {
    const seen = last(level, j, wide), near = last(bars.v, j, rule.flow);
    return { wild: Math.sqrt(sum(near.map((v) => v * v)) / near.length), fall: Math.max(...seen) - x, climb: x - Math.min(...seen) };
  });
  const cap = Object.fromEntries(['wild', 'fall', 'climb'].map((k) => [k, quantile(now.slice(0, bars.wall).map((r) => r[k]), rule.limit)]));
  return now.slice(bars.wall).map((r) => {
    const steep = r.climb > cap.climb, deep = r.fall > cap.fall;
    if (r.wild > cap.wild || (steep && deep)) return [0, 0];
    return lean(steep ? r.climb / cap.climb - 1 : deep ? 1 - r.fall / cap.fall : 0, 0, 0, 1, rule.strength);
  });
});

export const readers = calm((bars, waves, rule) => ({ macro: macro(bars, waves, rule), flow: flow(bars, rule), risk: risk(bars, rule) }));
