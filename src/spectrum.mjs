// spectrum.mjs — the reading. The engine's own structure factor (fifth-number, primecut.structureW) is a tapered
// spectrum when the points are the series' own time stamps and the weights are its moves under a Gaussian window: one
// dial, sigma, sets the window's width. Weekends, holidays and irregular ticks need no filling in, because the points
// are where the data really is. White noise averages 1.
//   taper(xs, sigma)                    → the window's weights
//   scan(xs, vs, sigma, step, rule)     → the engine's spectrum over every period the window can hold
//   level(scan, u)                      → the background at u: the median of the octave around it
//   floor(scan)                         → the height above background that pure noise of this length shows about once
//   peaks(scan, rule)                   → the peaks taller than that (never fewer than rule.few, never more than
//                                         rule.peaks), each pinned to its exact period
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { calm, whole } from './calm.mjs';

const TAU = 2 * Math.PI;

export const taper = calm((xs, sigma) => {
  const a = xs[0], z = xs[xs.length - 1], mid = (a + z) / 2, reach = (sigma * (z - a)) / 2;
  return xs.map((x) => Math.exp(-0.5 * ((x - mid) / reach) ** 2));
});

export const scan = calm((xs, vs, sigma, step, rule) => {
  const ws = taper(xs, sigma).map((w, j) => w * vs[j]), bin = TAU / (xs[xs.length - 1] - xs[0]), du = bin / rule.over, lo = bin * rule.cycles;
  const us = Array.from({ length: whole(Math.max(0, Math.ceil((Math.PI / step - lo) / du)), 64 * xs.length) }, (_, i) => lo + i * du);
  return { xs, ws, us, S: us.map((u) => structureW(xs, ws, u)), bin, du, levels: new Map() };
});

export const level = calm((sc, u) => {
  const eighth = Math.round(8 * Math.log2(u));                                  // one background per eighth of an octave
  if (!sc.levels.has(eighth)) {
    const v = Float64Array.from(sc.S.filter((_, i) => Math.abs(8 * Math.log2(sc.us[i]) - eighth) <= 4)).sort();
    sc.levels.set(eighth, v[v.length >> 1]);
  }
  return sc.levels.get(eighth);
});

/** climb(f, lo, hi, rounds) → where f peaks between lo and hi, found by thirds */
export const climb = calm((f, lo, hi, rounds) => {
  for (let r = whole(rounds, 1000); r !== 0; r--) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (f(a) < f(b)) lo = a; else hi = b; }
  return (lo + hi) / 2;
});

/** Noise heights fall off as 2^-(height over the median), and the scan holds (its width / bin) independent periods */
export const floor = calm((sc) => Math.log2((sc.us.length * sc.du) / sc.bin));

export const peaks = calm((sc, rule) => {
  const { us, S, xs, ws, bin, du } = sc, out = [], noise = floor(sc);
  const tops = us.map((u, i) => ({ u, i })).filter(({ i }) => S[i] > S[i - 1] && S[i] > S[i + 1]).map(({ u, i }) => ({ u, height: S[i] / level(sc, u) }));
  tops.sort((a, b) => b.height - a.height);
  for (const t of tops) if ((t.height > noise || out.length < rule.few) && out.length < rule.peaks && out.every((q) => Math.abs(q.u - t.u) > rule.guard * bin)) out.push(t);
  return out.map((t) => {
    const u = climb((q) => structureW(xs, ws, q), t.u - du, t.u + du, rule.climbs);
    return { u, period: TAU / u, height: structureW(xs, ws, u) / level(sc, t.u) };
  });
});
