// pulse.test.mjs — when it moves: shapes learned before the wall, tried after it, against copies that went through the same layer
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/pulse.mjs';
import { shapes, even, own, spread, apart } from '../src/even.mjs';
import { beat } from '../src/storm.mjs';
import { begin, judge } from '../src/instrument.mjs';
import { kinds, copier, walk } from '../src/nulls.mjs';
import { crowd } from '../src/trial.mjs';
import { hands as find } from '../src/calendar.mjs';
import { GRID } from '../src/rigid.mjs';
import { sig } from '../src/round.mjs';
import { RULES2 } from '../src/rules2.mjs';
import { calmly, near, nearAll, range } from './kit.mjs';

const rule = { ...RULES2, copies: 2, rounds: 2, sigmas: [0.6], peaks: 2, beats: 119, first: 59 }, series = beat(530, 0.25, 1, rule), job = begin(series, rule), n = job.size, p = P.open(series, job, rule), sheets = Object.fromEntries(kinds(n).map((k) => [k, P.sheet(p, k, 0, rule.beats, rule)])), done = P.close(p, sheets, rule);
const all = find(job.at.map((r) => series.ms[r]), 'day', n, rule), was = job.early.v.map(Math.abs), is = job.late.v.map(Math.abs), early = P.cut(all, 0, n), late = P.cut(all, n, 2 * n), mean = (l) => l.reduce((s, x) => s + x, 0) / l.length;

test('cut, lay and meet: a shape laid along the moves, and how far the sizes go with it', () => {
  assert.deepEqual(P.cut([{ name: 'h', bins: 3, at: [0, 1, 2, 0] }], 1, 3), [{ name: 'h', bins: 3, at: [1, 2] }]);
  const [row, flat] = P.lay([[1, 3], [2, 2]], [{ at: [0, 1, 0, 1] }, { at: [0, 1, 1, 0] }]); nearAll(row, [-0.5, 0.5, -0.5, 0.5], 1e-12); assert.deepEqual(Array.from(flat), [0, 0, 0, 0], 'a flat shape says nothing');
  assert.deepEqual(P.meet([row, flat], [5, 5, 5, 5]), [0, 0], 'and neither do sizes that never differ'); nearAll(P.meet([row, flat], [1, 9, 1, 9]), [1, 0], 1e-12); nearAll(P.meet([row], [9, 1, 9, 1]), [-1], 1e-12);
  const a = [1, 4, 2, 3], m = mean(a); nearAll(P.meet([row], a), [a.reduce((s, x, j) => s + (x - m) * row[j], 0) / Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0))], 1e-12);
});
test('crossed: each half of the earlier window tries the shape the other half taught', () => {
  const h = n / 2, half = [0, h].map((f) => ({ own: P.cut(early, f, f + h), a: even(was.slice(f, f + h), P.cut(early, f, f + h), GRID[1]).a })), way = (x, y) => P.meet(P.lay(shapes(x.a, x.own), y.own), y.a);
  assert.deepEqual(P.crossed(was, early, GRID[1]), way(half[0], half[1]).map((r, k) => sig((r + way(half[1], half[0])[k]) / 2))); assert.notDeepEqual(P.crossed(was, early, GRID[1]), P.crossed(was, early, null));
});
test('pick: the evenest clock among the settings that keep the calendar, and none when none does', () => {
  const t = (W, halves, spread) => ({ W, gamma: 1, halves, spread });
  assert.deepEqual(P.pick([1], [t(3, [0.5], 2), t(5, [0.9], 3)], 4), { W: 3, gamma: 1 }, 'one standard error less is still kept'); assert.deepEqual(P.pick([1], [t(3, [0.4999], 2), t(5, [0.9], 3)], 4), { W: 5, gamma: 1 });
  assert.equal(P.pick([1], [t(3, [0.4], 2)], 4), null); assert.deepEqual(P.pick([0.2, -0.9], [t(3, [-0.7, -0.9], 2)], 4), { W: 3, gamma: 1 }, 'below nought is nought'); assert.equal(P.pick([0.9, 0], [t(3, [0, 0.9], 2)], 4), null, 'every hand, not the best of them');
  assert.deepEqual(P.pick([0], [t(3, [0], 2), t(5, [0], 2), t(10, [0], 1), t(20, [0], 1)], 4), { W: 10, gamma: 1 }, 'level: the first'); assert.equal(P.pick([0], [], 4), null);
});
test('choose and rival: every setting the window has room for, tried on the earlier window alone', () => {
  const c = P.choose(was, early, GRID); assert.deepEqual(p.chosen, c); assert.deepEqual(c.none, P.crossed(was, early, null)); assert.deepEqual(c.tried.map((t) => [t.W, t.gamma]), GRID.filter((g) => 4 * g.W + 2 < n / 2).map((g) => [g.W, g.gamma]));
  assert.deepEqual(c.tried[2].halves, P.crossed(was, early, GRID[2])); assert.equal(c.tried[2].spread, sig(spread(even(was, early, GRID[2]).clock))); assert.deepEqual(c.pin, P.pick(c.none, c.tried, n / 2));
  const few = (k) => P.choose(was.slice(0, k), P.cut(early, 0, k), GRID).tried.map((t) => t.W); assert.deepEqual([few(44), few(46), few(28), few(30)], [[3, 3], [3, 3, 5, 5], [], [3, 3]], 'the window must be more than twice what the pin needs');
  const worth = (wide) => P.crossed(was, early, { wide }).reduce((s, r) => s + Math.max(0, r) ** 2, 0), room = P.WIDTHS.filter((w) => 4 * w + 2 < n / 2); assert.equal(P.rival(was, early), room.reduce((b, w) => (worth(w) > worth(b) ? w : b))); assert.ok(room.length > 3);
  const one = [{ name: 'x', bins: 1, at: range(60, () => 0) }]; assert.equal(P.rival(range(60, (j) => 1 + (j % 3)), one), 1, 'level: the narrowest');
});
test('open: learned before the wall, tried after it', () => {
  assert.deepEqual(p.hands.map((h) => h.name), ['weekday', 'monthday']); const pin = p.chosen.pin, A = even(was, early, pin), B = even(is, late, pin); assert.ok(pin);
  assert.deepEqual(p.hands.map((h) => h.shape), shapes(A.a, early)); assert.deepEqual(p.hands.map((h) => h.later), shapes(B.a, late)); assert.deepEqual(p.carried, P.meet(P.lay(shapes(A.a, early), late), B.a).map(sig));
  assert.deepEqual(p.clocks, { early: spread(A.clock), late: spread(B.clock), apart: apart(A.clock, B.clock) }); assert.deepEqual([p.size, p.parts, p.act], [n, job.parts, is]);
  const [first, second] = [own(was, early), own(is, late)]; assert.deepEqual(p.own, { early: spread(first), late: spread(second), apart: apart(first, second) }); assert.ok(p.own.late > 5 * p.clocks.late);
  const bare = P.open(series, job, rule, null); assert.deepEqual([bare.clocks, bare.own, bare.chosen], [null, p.own, { pin: null, none: [], tried: [] }]); assert.deepEqual(bare.carried, P.meet(P.lay(shapes(was, early), late), is).map(sig));
  const flat = P.open(series, job, rule, { wide: 3 }); assert.equal(flat.clocks, null); assert.deepEqual(flat.hands[0].shape, shapes(even(was, early, { wide: 3 }).a, early)[0]);
  const undated = { ...series, ms: series.ms.map(() => null) }; assert.equal(P.open(undated, begin(undated, rule), rule), null, 'no dates, no calendar'); assert.equal(P.open(null, null, null), null);
});
test('sheet: a copy goes through the layer as the data did, and the pieces of a sheet are the sheet', () => {
  const whole = P.sheet(p, 'iaaft', 0, 8, rule); assert.deepEqual([...P.sheet(p, 'iaaft', 0, 3, rule), ...P.sheet(p, 'iaaft', 3, 8, rule)], whole); assert.deepEqual(whole, sheets.iaaft.slice(0, 8));
  const m = mean(is), raw = Array.from(copier(is.map((x) => x - m), job.parts, rule.seed + 2, rule.rounds)('phase', 5), (x) => Math.max(0, x + m)); assert.deepEqual(sheets.phase[5], P.meet(p.rows, even(raw, late, p.chosen.pin).a)); assert.notDeepEqual(sheets.phase[5], P.meet(p.rows, raw));
});
test('close and quick: a planted weekday lives, the day of the month does not, and the short way round agrees', () => {
  const [week, month] = done.hands; assert.deepEqual([week.name, week.alive, month.name, month.alive], ['weekday', true, 'monthday', false]); assert.equal(done.alive, 1); assert.equal(done.share, sig(week.carried ** 2)); assert.ok(week.carried > 0.3 && week.carried < 0.7);
  assert.deepEqual(done.crowds, Object.fromEntries(kinds(n).map((k) => [k, crowd(sheets[k])]))); assert.deepEqual(done.hands, judge(p.hands.map((h, k) => ({ ...h, carried: p.carried[k] })), done.crowds, rule.alpha));
  assert.equal(P.foretells([{ carried: 0.3 }, { carried: -0.4 }]), 0.25); assert.equal(P.foretells([]), 0); assert.deepEqual(P.quick(p, rule), [true, false]);
  const bar = { ...rule, beats: 99, first: 9 }, tie = P.quick(p, bar); assert.equal(tie[0], true, 'one in a hundred is on the bar, and lives'); assert.deepEqual(P.quick(p, { ...rule, hint: 0 }), [false, false], 'as many as the hint is already too many');
  assert.deepEqual(P.quick(p, { ...rule, first: 119, hint: 1 }), [true, false]); assert.deepEqual(P.quick({ ...p, carried: [0, 0] }, rule), [false, false]);
  const none = { ...p, rows: p.rows, carried: [9, 9] }; assert.deepEqual(P.quick(none, rule), [true, true]);
  calmly(P);
});
