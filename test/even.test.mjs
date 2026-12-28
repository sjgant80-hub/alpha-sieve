// even.test.mjs — the hands of the calendar, and the rebuilt layer that weighs a market's spells and never moves its moves
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/calendar.mjs';
import * as E from '../src/even.mjs';
import { events } from '../src/rigid.mjs';
import { walk } from '../src/nulls.mjs';
import { pinCounting } from '../vendor/fifth-number/src/pin.mjs';
import { numberVariance } from '../vendor/fifth-number/src/numvar.mjs';
import { RULES } from '../src/rules.mjs';
import { calmly, near, nearAll, range } from './kit.mjs';

const HOUR = 3600000, DAY = 24 * HOUR, YEAR = 365.25 * DAY, mean = (l) => l.reduce((s, x) => s + x, 0) / l.length, noise = (n, key) => Array.from(walk(n, 1, key, 0), Math.abs);
const busy = noise(400, 5).map((x, j) => x * (j % 160 < 80 ? 3 : 0.5)), pin = { W: 3, gamma: 1 }, two = [{ name: 'two', bins: 2, at: range(400, (j) => j % 2) }];

test('every hand reads its own place off the date', () => {
  const of = (ms) => Object.fromEntries(C.HANDS.map((h) => [h.name, h.of(ms)]));
  assert.deepEqual(of(Date.UTC(2024, 1, 29, 23, 59)), { minute: 59, hour: 23, weekday: 3, monthday: 28, month: 1, quarter: 0 });          // a Thursday
  assert.deepEqual(of(Date.UTC(2026, 11, 31)), { minute: 0, hour: 0, weekday: 3, monthday: 30, month: 11, quarter: 3 });
  assert.deepEqual([28, 27, 26].map((d) => of(Date.UTC(2026, 11, d)).weekday), [0, 6, 5], 'Monday first, Sunday last'); assert.deepEqual(range(12, (m) => of(Date.UTC(2026, m, 1)).quarter), [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  for (const h of C.HANDS) { const seen = new Set(range(9000, (k) => h.of(Date.UTC(2020, 0, 1) + k * 5 * HOUR + k * 60000))); assert.ok([...seen].every((b) => Number.isInteger(b) && b >= 0 && b < h.bins)); assert.equal(seen.size, h.bins, h.name); }
});
test('hands: the ones a spacing can show, once the earlier window has seen them go round often enough', () => {
  const step = { second: 1000, minute: 60000, hour: HOUR, day: DAY, week: 7 * DAY, month: YEAR / 12, quarter: YEAR / 4, year: YEAR, row: DAY }, long = (unit, n) => C.hands(range(n, (k) => k * step[unit]), unit, n, RULES);
  const names = Object.fromEntries(Object.keys(step).map((u) => [u, long(u, { second: 400000, minute: 45000 }[u] || 2000).map((h) => h.name).join()]));
  assert.deepEqual(names, { second: 'minute,hour', minute: 'minute,hour,weekday', hour: 'hour,weekday', day: 'weekday,monthday,month', week: 'month', month: 'month', quarter: 'quarter', year: '', row: '' });
  const at = (seen) => C.hands([0, seen, 9 * DAY], 'hour', 2, RULES).map((h) => h.name); assert.deepEqual(at(4 * DAY), ['hour'], 'four times round is enough'); assert.deepEqual(at(4 * DAY - 1), []); assert.deepEqual(at(28 * DAY), ['hour', 'weekday']);
  const [h] = C.hands([0, 4 * DAY, 4 * DAY + 5 * HOUR], 'hour', 2, RULES); assert.deepEqual([h.bins, h.at], [24, [0, 0, 5]], 'the later window has its places too');
  assert.equal(C.hands([null, null], 'hour', 2, RULES).length, 0); calmly(C);
});
test('shapes and lift: each hand on what the hands before it left, and nothing said of a place seen once', () => {
  assert.deepEqual(E.shapes([1, 3, 1, 3], [{ bins: 2, at: [0, 1, 0, 1] }]), [[0.5, 1.5]]); assert.deepEqual(E.shapes([2, 2, 8], [{ bins: 3, at: [0, 0, 1] }]), [[0.5, 1, 1]]);
  const a = [1, 3, 2, 6], hands = [{ bins: 2, at: [0, 1, 0, 1] }, { bins: 2, at: [0, 0, 1, 1] }], [one, other] = E.shapes(a, hands); nearAll(one, [0.5, 1.5], 1e-12); nearAll(other, [2 / 3, 4 / 3], 1e-12); nearAll(E.lift(a, hands), [3, 3, 3, 3], 1e-12);
  nearAll(E.lift([6, 6, 6, 6], hands, a), [18, 6, 9, 3], 1e-12, 'with the shapes of another'); nearAll(E.lift([1, 1, 99, 99], [{ bins: 2, at: [0, 0, 1, 1] }]), [5, 5, 99 / 1.98, 99 / 1.98], 1e-9, 'no place is taken to be quieter than a fifth of usual');
  const deep = E.shapes([1, 1, 99, 99], [{ bins: 2, at: [0, 0, 1, 1] }, { bins: 1, at: [0, 0, 0, 0] }]); assert.equal(deep[1][0], 1); assert.deepEqual(E.lift([1, 2], []), [1, 2]);
});
test('pace: the pin’s own stretch, laid back on the moves, and a clock settled to ten digits', () => {
  const p = E.pace(busy, pin), bars = range(400), ticks = events(bars, busy, 1), clock = pinCounting(ticks, pin); nearAll(p.clock, Array.from(clock), 1e-6); assert.ok(p.clock.every((t) => String(Number(t.toPrecision(10))) === String(t)) && p.clock.some((t, i) => t !== clock[i]));
  const stretch = range(ticks.length - 1, (i) => (ticks[i + 1] - ticks[i]) / (clock[i + 1] - clock[i])), middle = range(ticks.length - 1, (i) => (ticks[i + 1] + ticks[i]) / 2);
  const by = bars.map((j) => { const t = j - 0.5; if (t <= middle[0]) return stretch[0]; if (t >= middle.at(-1)) return stretch.at(-1); const i = middle.findIndex((m, k) => m <= t && t <= middle[k + 1]); return stretch[i] + ((t - middle[i]) / (middle[i + 1] - middle[i])) * (stretch[i + 1] - stretch[i]); });
  nearAll(p.pace, by, 1e-9); const loud = mean(p.pace.slice(10, 70)), quiet = mean(p.pace.slice(90, 150)); assert.ok(loud < 1 && quiet > 1 && quiet / loud > 3, `a busy spell is weighed down, a quiet one up: ${loud} ${quiet}`);
  assert.equal(E.pace([1, 1], pin), null, 'two moves have no pace');
});
test('own: the market’s own clock, with nothing taken out of it but the calendar’s shape', () => {
  const beat = busy.map((x, j) => x * (j % 2 ? 1.6 : 0.4)), got = E.own(beat, two), by = events(range(400), E.lift(beat, two), 1); nearAll(got, by, 1e-6); assert.ok(got.every((t) => String(Number(t.toPrecision(10))) === String(t))); assert.ok(got.length === 400 && E.spread(got) > 20 * E.spread(E.even(beat, two, pin).clock), 'and it ticks far less evenly than the evened one');
});
test('average: each move beside the mean of its neighbours on both sides, and a dead stretch is left alone', () => {
  const by = (wide) => busy.map((_, j) => mean(busy) / mean(busy.slice(Math.max(0, j - wide), j + wide + 1)));
  for (const wide of [1, 3, 20]) { const got = E.average(busy, wide); nearAll(got.pace, by(wide), 1e-9); assert.equal(got.clock, null); }
  assert.deepEqual(E.average([0, 0, 0, 0, 5], 1).pace.slice(0, 3), [1, 1, 1]);
});
test('even: the spells go and the calendar stays, and with no pin nothing changes', () => {
  assert.deepEqual(E.even(busy, two, null), { a: busy, clock: null, pace: null });
  const beat = busy.map((x, j) => x * (j % 2 ? 1.6 : 0.4)), got = E.even(beat, two, pin), first = E.pace(E.lift(beat, two), pin), again = E.pace(E.lift(beat, two, beat.map((x, j) => x * first.pace[j])), pin);
  assert.deepEqual(got.clock, again.clock); assert.deepEqual(got.pace, again.pace); assert.deepEqual(got.a, beat.map((x, j) => x * again.pace[j])); assert.notDeepEqual(again.pace, first.pace);
  const part = (a, on) => mean(a.filter((_, j) => (j % 160 < 80) === on)); assert.ok(part(beat, true) / part(beat, false) > 4 && part(got.a, true) / part(got.a, false) < 1.4, 'the busy spells are weighed down'); const [s] = E.shapes(got.a, two); assert.ok(s[0] < 0.5 && s[1] > 1.5, `the beat is all there: ${s}`);
  const w = E.even(beat, two, { wide: 5 }); assert.equal(w.clock, null); assert.deepEqual(w.pace, E.average(E.lift(beat, two, beat.map((x, j) => x * E.average(E.lift(beat, two), 5).pace[j])), 5).pace);
});
test('spread and apart: how unevenly a clock ticks, and how far two clocks’ spacings are from each other', () => {
  const metronome = range(400), dice = events(range(400), noise(400, 9).map((x) => x ** 3), 1); assert.ok(E.spread(metronome) < 0.3 && E.spread(dice) > 3); assert.equal(E.spread(dice), numberVariance(dice, 20, 300));
  assert.equal(E.apart(dice, dice), 0, 'a clock is no way from itself'); assert.equal(E.apart(metronome, range(10, (k) => 7 * k)), 0, 'and a slower one that ticks the same is no way either');
  assert.equal(E.apart([0, 1, 2, 3], [0, 0.5, 3]), 0.5); near(E.apart([0, 1, 2, 4], [0, 1, 3, 4]), 0, 1e-12);
  const law = (c) => { const g = range(c.length - 1, (i) => c[i + 1] - c[i]), m = mean(g); return g.map((x) => x / m); }, ks = (a, b) => { const A = law(a), B = law(b); return Math.max(...[...A, ...B].map((x) => Math.abs(A.filter((y) => y <= x).length / A.length - B.filter((y) => y <= x).length / B.length))); };
  const other = events(range(300), noise(300, 12), 1); near(E.apart(dice, other), ks(dice, other), 1e-12); near(E.apart(other, dice), ks(dice, other), 1e-12); near(E.apart([0, 1, 2, 3, 9], [0, 1, 2, 9]), ks([0, 1, 2, 3, 9], [0, 1, 2, 9]), 1e-12);
  calmly(E);
});
