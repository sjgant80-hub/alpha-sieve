// ground.test.mjs — calm, round, moves, clock, wall: the ground everything else stands on
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/calm.mjs';
import * as M from '../src/moves.mjs';
import * as K from '../src/clock.mjs';
import * as W from '../src/wall.mjs';
import * as R from '../src/round.mjs';
import { RULES } from '../src/rules.mjs';
import { calmly, nearAll, range } from './kit.mjs';

test('calm: a throw becomes null and an answer stays an answer', () => {
  assert.equal(C.calm((a, b) => a + b)(2, 3), 5);
  assert.equal(C.calm(() => { throw new Error('x'); })(), null);
  for (const n of [0, 7]) assert.equal(C.whole(n, 7), n);
  for (const n of [-1, 8, 1.5, NaN, '3', null]) assert.throws(() => C.whole(n, 7), RangeError);
  assert.equal(C.size([1, 2]), 2); assert.equal(C.size({ length: C.MOST }), C.MOST);
  for (const x of [5, {}, new Map(), { length: C.MOST + 1 }]) assert.throws(() => C.size(x), RangeError);
});

test('round: six significant digits, large and small', () => {
  assert.deepEqual([1234567.89, 0.000123456789, -2, 0, 1e-300].map(R.sig), [1234570, 0.000123457, -2, 0, 1e-300]);
  assert.equal(R.DIGITS, 6);
});

test('moves: a price becomes log returns, a rate that can cross zero becomes differences, returns stay', () => {
  assert.equal(M.guess([1, 2, 3]), 'log');
  assert.equal(M.guess(range(10)), 'diff', 'zero is not above zero');
  assert.equal(M.guess([-3, -2, -1, 1, 2, 3]), 'diff');
  assert.equal(M.guess([1, -1, 1, -1]), 'asis');
  assert.equal(M.guess([-1, -1, -1, 1, 1, 1]), 'asis', 'remembering exactly half is not remembering more than half');
  const m = M.moves([1, Math.E, Math.E ** 3]);
  assert.equal(m.how, 'log'); nearAll(m.v, [1, 2]); assert.deepEqual(m.at, [1, 2]);
  assert.deepEqual(M.moves([5, 7, 4], 'diff'), { how: 'diff', v: [2, -3], at: [1, 2] });
  const own = [3, 1, 2], as = M.moves(own, 'asis');
  assert.deepEqual(as, { how: 'asis', v: [3, 1, 2], at: [0, 1, 2] }); assert.notEqual(as.v, own);
  assert.equal(M.moves([1, 2, 4], 'nonsense').how, 'log', 'an unknown way is guessed instead');
  calmly(M);
});

const DAY = 86400000, from = Date.UTC(2020, 0, 1);
test('clock: every spacing is read in its own unit, and named months count as months', () => {
  const at = (n, f) => K.clock(range(n, f));
  const cases = [['year', (i) => Date.UTC(2000 + i, 0, 1)], ['quarter', (i) => Date.UTC(2000, 3 * i, 1)], ['month', (i) => Date.UTC(2000, i, 1)], ['week', (i) => from + 7 * i * DAY], ['day', (i) => from + i * DAY], ['hour', (i) => from + (i * DAY) / 24], ['minute', (i) => from + i * 60000], ['second', (i) => from + i * 1000]];
  for (const [unit, f] of cases) { const c = at(9, f); assert.equal(c.unit, unit); nearAll(c.x.map((x) => x - c.x[0]), range(9), 1e-6, unit); assert.ok(Math.abs(c.step - 1) < 1e-9, unit); }
  // the spacing that starts each unit belongs to it
  for (const [ms, unit] of [[360 * DAY, 'year'], [85 * DAY, 'quarter'], [27 * DAY, 'month'], [6 * DAY, 'week'], [DAY / 2, 'day'], [DAY / 96, 'hour'], [15000, 'minute']]) { assert.equal(at(9, (i) => i * ms).unit, unit); assert.notEqual(at(9, (i) => i * (ms - 1)).unit, unit); }
  assert.equal(at(4, (i) => [0, 1, 2, 4][i] * DAY).step, 1, 'the usual gap, not the mean one');
});
test('clock: rows are counted when dates are missing or their gaps would swamp the clock', () => {
  const rows = { unit: 'row', step: 1, x: [0, 1, 2, 3] };
  assert.deepEqual(K.clock([null, null, null, null]), rows);
  assert.deepEqual(K.clock([0, DAY, null, 3 * DAY]), rows);
  assert.equal(K.clock([0, DAY, 2 * DAY, 64 * DAY]).unit, 'day', 'sixteen spacings a row is the widest allowed');
  assert.deepEqual(K.clock([0, DAY, 2 * DAY, 65 * DAY]), rows);
  calmly(K);
});

test('wall: two equal windows that end at the last move, whole segments, and a refusal below the least', () => {
  const w = (n) => W.wall(n, RULES);
  assert.deepEqual(w(128), { size: 64, parts: 4, validation: [0, 64], test: [64, 128] });
  assert.equal(w(127), null);
  assert.deepEqual(w(511), { size: 252, parts: 4, validation: [7, 259], test: [259, 511] });
  assert.deepEqual(w(512), { size: 256, parts: 8, validation: [0, 256], test: [256, 512] });
  assert.equal(w(1120).size, 560, 'seventy is still a quick length');
  assert.equal(w(1136).size, 512, 'seventy-one is cut to a length the transform is quick at');
  assert.deepEqual(w(100000), { size: 2048, parts: 8, validation: [95904, 97952], test: [97952, 100000] });
  calmly(W);
});
