// pulse.mjs — when it moves. The spectrum says which way a series is due to go; this says when it moves most. The earlier
// window teaches each hand of the calendar the shape of the sizes round it, with the busy and quiet spells weighed out by
// the rebuilt layer (even.mjs); the shapes are carried over the wall, unchanged; and they are tried in the later window
// against the same strong copies the peaks face, by the same judge.
//   lay(shapes, hands)              → each hand's shape laid along the moves, about its mean and at unit length
//   meet(rows, a)                   → how far the sizes a move with each row: a correlation, 1 all the way, 0 not at all
//   crossed(a, hands, pin)          → how well each half of the earlier window foretells the other, hand by hand
//   choose(a, hands, pins)          → { pin, none, tried }: every setting of the pin tried on the earlier window alone
//   pick(none, tried, half)         → the pin that table picks: a setting that costs any hand more than one standard error
//                                     of what it carries with no pin is out; of the rest the evenest clock wins; if none is
//                                     left there is no pin
//   rival(a, hands)                 → the running average whose halves foretell each other best
//   open(series, job, rule, fixed)  → the pulse of a job, ready for its trial, or null when there is no calendar to try.
//                                     fixed holds the layer at one setting of the pin or of its rival, or at null. own is
//                                     how the market's own clock ticks in the two windows, clocks how the evened one does
//   sheet(P, name, from, to, rule)  → copies from..to-1 of one kind, met by every hand
//   foretells(living)               → how much of the later sizes' variance those hands foretell between them
//   close(P, sheets, rule)          → { hands: [{ name, shape, later, carried, trial, alive }], crowds, alive, share }
//   quick(P, rule)                  → which hands live, found with fewer copies: a hand that rule.hint of the first
//                                     rule.first copies of any kind reach is dead there and then
import { GRID } from './rigid.mjs';
import { hands as find } from './calendar.mjs';
import { shapes, even, own, spread, apart } from './even.mjs';
import { kinds, copier } from './nulls.mjs';
import { draw, crowd, against } from './trial.mjs';
import { judge } from './instrument.mjs';
import { sig } from './round.mjs';
import { calm } from './calm.mjs';

export const WIDTHS = Object.freeze([1, 2, 3, 5, 10, 20, 50]);
const mean = (l) => l.reduce((s, x) => s + x, 0) / l.length;
export const cut = calm((hands, from, to) => hands.map((h) => ({ ...h, at: h.at.slice(from, to) })));

export const lay = calm((shape, hands) => hands.map((h, k) => {
  const row = h.at.map((b) => shape[k][b]), m = mean(row), long = Math.sqrt(row.reduce((s, x) => s + (x - m) ** 2, 0));
  return row.every((x) => x === row[0]) ? new Float64Array(row.length) : Float64Array.from(row, (x) => (x - m) / long);
}));

export const meet = calm((rows, a) => {
  const n = a.length;
  if (a.every((x) => x === a[0])) return rows.map(() => 0);                    // sizes that never differ move with nothing
  let sum = 0, square = 0;
  for (let j = 0; j !== n; j++) { sum += a[j]; square += a[j] * a[j]; }
  const long = Math.sqrt(square - (sum * sum) / n);
  return rows.map((row) => { let s = 0; for (let j = 0; j !== n; j++) s += row[j] * a[j]; return s / long; });
});

export const crossed = calm((a, hands, pin) => {
  const h = a.length / 2, half = [0, h].map((from) => { const own = cut(hands, from, from + h); return { own, ...even(a.slice(from, from + h), own, pin) }; });
  const way = (from, to) => meet(lay(shapes(from.a, from.own), to.own), to.a), there = way(half[0], half[1]), back = way(half[1], half[0]);
  return there.map((r, k) => sig((r + back[k]) / 2));
});

export const pick = calm((none, tried, half) => {
  const keeps = (t) => t.halves.every((r, k) => Math.max(0, r) >= Math.max(0, none[k]) - 1 / Math.sqrt(half));
  const best = tried.filter(keeps).reduce((top, t) => (top === null || t.spread < top.spread ? t : top), null);
  return best === null ? null : { W: best.W, gamma: best.gamma };
});

const fits = (reach, half) => 4 * reach + 2 < half;                            // twice the engine's own need, in half a window
export const choose = calm((a, hands, pins) => {
  const half = a.length / 2, none = crossed(a, hands, null), tried = pins.filter((pin) => fits(pin.W, half)).map((pin) => ({ ...pin, halves: crossed(a, hands, pin), spread: sig(spread(even(a, hands, pin).clock)) }));
  return { pin: pick(none, tried, half), none, tried };
});

export const rival = calm((a, hands) => {
  const worth = (wide) => crossed(a, hands, { wide }).reduce((s, r) => s + Math.max(0, r) ** 2, 0);
  return WIDTHS.filter((wide) => fits(wide, a.length / 2)).map((wide) => ({ wide, worth: worth(wide) })).reduce((top, t) => (t.worth > top.worth ? t : top)).wide;
});

const beside = (one, other) => (one === null ? null : { early: spread(one), late: spread(other), apart: apart(one, other) });
export const open = calm((series, job, rule, fixed) => {
  const n = job.size, all = find(job.at.map((row) => series.ms[row]), job.unit, n, rule);
  if (all.length === 0) return null;
  const early = cut(all, 0, n), late = cut(all, n, 2 * n), was = job.early.v.map(Math.abs), is = job.late.v.map(Math.abs);
  const chosen = fixed === undefined ? choose(was, early, GRID) : { pin: fixed, none: [], tried: [] }, A = even(was, early, chosen.pin), B = even(is, late, chosen.pin), learned = shapes(A.a, early), arrived = shapes(B.a, late), rows = lay(learned, late);
  return {
    hands: all.map((h, k) => ({ name: h.name, shape: learned[k], later: arrived[k] })), chosen, parts: job.parts, size: n, act: is, late, rows, carried: meet(rows, B.a).map(sig),
    own: beside(own(was, early), own(is, late)), clocks: beside(A.clock, B.clock),
  };
});

export const sheet = calm((P, name, from, to, rule) => {
  const m = mean(P.act), copy = copier(P.act.map((x) => x - m), P.parts, rule.seed + 2, rule.rounds);
  const through = (b) => even(Array.from(copy(name, b), (x) => Math.max(0, x + m)), P.late, P.chosen.pin).a;   // a copy goes through the layer as the data did: what the layer leaves behind in noise is in both
  return draw((a) => meet(P.rows, a), through, from, to);
});

export const foretells = calm((living) => sig(living.reduce((s, h) => s + h.carried ** 2, 0)));
export const close = calm((P, sheets, rule) => {
  const crowds = Object.fromEntries(kinds(P.size).map((name) => [name, crowd(sheets[name])])), hands = judge(P.hands.map((h, k) => ({ ...h, carried: P.carried[k] })), crowds, rule.alpha), living = hands.filter((h) => h.alive);
  return { hands, crowds, alive: living.length, share: foretells(living) };
});

export const quick = calm((P, rule) => {
  let standing = P.hands.map(() => true);
  for (const draws of [rule.first, rule.beats]) {
    for (const name of kinds(P.size).reverse()) {
      if (!standing.includes(true)) return standing;
      const t = against(P.carried, crowd(sheet(P, name, 0, draws, rule)), rule.alpha);
      standing = standing.map((up, k) => up && (draws === rule.beats ? t[k].p <= rule.alpha : t[k].reached < rule.hint));
    }
  }
  return standing;
});
