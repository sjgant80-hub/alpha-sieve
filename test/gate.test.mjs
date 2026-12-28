// gate.test.mjs — the refusal and the three readers: a contradiction is a zero product and nothing else is, and every
// reader says only what was known at that bar
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/gate.mjs';
import * as R from '../src/readers.mjs';
import * as cd from '../vendor/fifth-number/src/cd.mjs';
import { zeroProducts } from '../vendor/fifth-number/src/zerodiv.mjs';
import { RULES } from '../src/rules.mjs';
import { calmly, near, range, tone } from './kit.mjs';

const up = (k = 3) => [k, 0], down = (k = 3) => [0, k], open = [1, 1], none = [0, 0];

test('a reader sits on two units of the sixteen', () => {
  assert.deepEqual(G.vector('macro', [5, 2]), [0, 7, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0]);
  assert.deepEqual(G.vector('flow', [0, 2]), [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -2]);
  assert.deepEqual(G.vector('risk', [1, 1]).map((x, i) => (x ? [i, x] : null)).filter(Boolean), [[6, 2]]);
  assert.ok(Object.isFrozen(G.SEATS) && Object.values(G.SEATS).every(Object.isFrozen) && Object.isFrozen(G.PAIRS));
});

test('opposed one-sided readings multiply to zero for every pair, and no other two readings do', () => {
  const says = [none, open, [2, 1], [1, 2], up(1), up(5), up(8), down(1), down(4), down(8)];
  let zero = 0, heard = 0;
  for (const [a, b] of G.PAIRS) for (const x of says) for (const y of says) {
    const p = G.vector(a, x), q = G.vector(b, y), opposed = (x[1] === 0 && y[0] === 0) || (x[0] === 0 && y[1] === 0), empty = x[0] + x[1] === 0 || y[0] + y[1] === 0;
    assert.equal(G.silent(p, q), opposed || empty, `${a} ${x} · ${b} ${y}`); assert.equal(G.refuses(p, q), G.silent(p, q), 'the projector and the product agree'); if (G.silent(p, q)) zero++; else heard++;
    assert.deepEqual(G.product(p, q), cd.mul(p, q));
  }
  assert.deepEqual([zero, heard], [3 * (19 + 18), 3 * (81 - 18)]);
  const table = zeroProducts(16); assert.equal(table.length, 336); assert.deepEqual(table[0], { a: [[1, 1], [10, 1]], b: [[4, 1], [15, -1]] }, 'the first in the engine\'s own table is a rise from the first reader against a fall from the second');
  const s = G.space(G.vector('macro', up())); assert.equal(s.length, 4); for (const v of s) assert.ok(cd.isZero(cd.mul(G.vector('macro', up()), v.map(Number))));
});

test('decide: what the three say together, which pair cancelled, and why', () => {
  const d = (macro, flow, risk) => G.decide({ macro, flow, risk });
  assert.equal(d(up(), up(), open).verdict, 'RISING'); assert.equal(d(down(), open, down(8)).verdict, 'FALLING'); assert.equal(d(open, open, open).verdict, 'OPEN');
  const fight = d(up(), down(), open); assert.equal(fight.verdict, 'NO READ');
  assert.deepEqual(fight.pairs.map((p) => [p.who.join('+'), p.silent, p.why]), [['macro+flow', true, 'opposed'], ['macro+risk', false, null], ['flow+risk', false, null]]);
  assert.deepEqual(d(none, up(), up()).pairs.map((p) => p.why), ['empty', 'empty', null]); assert.deepEqual(d(up(), up(), none).pairs.map((p) => p.why), [null, 'empty', 'empty']);
  assert.ok(cd.isZero(fight.pairs[0].product)); assert.deepEqual(fight.vectors.macro, G.vector('macro', up()));
  // the engine's voter alone would have said the same: it answers if and only if both sides are not excluded
  for (const m of [none, up(), down(), open]) for (const f of [none, up(), down(), open]) for (const k of [none, up(), down(), open]) {
    const got = d(m, f, k), rise = m[0] * f[0] * k[0] > 0, fall = m[1] * f[1] * k[1] > 0;
    assert.equal(got.verdict, rise && fall ? 'OPEN' : rise ? 'RISING' : fall ? 'FALLING' : 'NO READ');
  }
});

test('along: the verdict at every bar is the verdict at that bar', () => {
  const evidence = { macro: [up(), up(), down(), open], flow: [up(), down(), down(), open], risk: [open, open, open, none] };
  assert.deepEqual(G.along(evidence), ['RISING', 'NO READ', 'FALLING', 'NO READ']);
  assert.deepEqual(G.along({ macro: [], flow: [], risk: [] }), []);
  calmly(G);
});

test('lean: one side past its own limit, both sides between them, stronger the further out', () => {
  assert.deepEqual(R.lean(2, -1, 1, 8, 8), [2, 0]); assert.deepEqual(R.lean(-2, -1, 1, 8, 8), [0, 2]);
  assert.deepEqual(R.lean(1, -1, 1, 8, 8), open, 'on the limit is inside it'); assert.deepEqual(R.lean(-1, -1, 1, 8, 8), open);
  assert.deepEqual(R.lean(8, -1, 1, 8, 8), [8, 0]); assert.deepEqual(R.lean(80, -1, 1, 8, 8), [8, 0]);
  assert.equal(R.quantile([5, 1, 3], 0.5), 3); assert.equal(R.quantile([4, 3, 2, 1], 0.5), 2);
});

const rule = { ...RULES, flow: 3, middle: 0.25, limit: 0.75 };
test('macro: the way its waves are due next, against its own validation thirds; no wave, no support', () => {
  const bars = { t: range(40), v: range(40), step: 1, wall: 20 }, w = [{ u: (2 * Math.PI) / 8, a: 1, b: 0 }];
  assert.deepEqual(R.macro(bars, [], rule), range(20, () => none));
  const got = R.macro(bars, w, rule), next = range(20, (i) => Math.cos((2 * Math.PI * (i + 21)) / 8));
  next.forEach((x, i) => { if (x > 0.8) assert.ok(got[i][1] === 0 && got[i][0] >= 6, `bar ${i}`); if (x < -0.8) assert.ok(got[i][0] === 0 && got[i][1] >= 6, `bar ${i}`); });
  assert.ok(got.some(([r, f]) => r === 1 && f === 1), 'a wave near its middle leaves both sides open');
  // the strength is the share of the largest swing the validation window saw, whatever the wave's own size
  const tall = [{ u: (2 * Math.PI) / 13, a: 3, b: 1 }], swing = range(40, (i) => 3 * Math.cos((2 * Math.PI * (i + 1)) / 13) + Math.sin((2 * Math.PI * (i + 1)) / 13)), seen = swing.slice(0, 20), most = R.quantile(seen.map(Math.abs), 0.75);
  assert.ok(most > 2); assert.deepEqual(R.macro(bars, tall, rule), swing.slice(20).map((x) => R.lean(x, R.quantile(seen, 0.25), R.quantile(seen, 0.75), most, 8))); assert.ok(R.macro(bars, tall, rule).some(([a]) => a > 1 && a < 8));
});
test('flow: signed volume over the last moves, the file\'s own sides where it has them', () => {
  const v = [1, -1, 1, 1, 1, 1, -1, -1, -1, -1, -1, 1], volume = v.map((_, i) => i + 1), bars = { t: range(12), v, volume, side: null, step: 1, wall: 6 };
  const signed = v.map((x, i) => x * volume[i]), ratio = range(12, (j) => { const w = signed.slice(Math.max(0, j - 2), j + 1); return w.reduce((s, x) => s + x, 0) / w.reduce((s, x) => s + Math.abs(x), 0); });
  const seen = ratio.slice(0, 6), lo = R.quantile(seen, 0.25), hi = R.quantile(seen, 0.75), most = R.quantile(seen.map(Math.abs), 0.75);
  assert.deepEqual(R.flow(bars, rule), ratio.slice(6).map((r) => R.lean(r, lo, hi, most, 8)));
  const own = R.flow({ ...bars, side: v.map(() => -1) }, rule); assert.ok(own.every(([r]) => r <= 1), 'sides that all sell never sign a rise');
  assert.deepEqual(R.flow({ ...bars, volume: null }, rule), R.flow({ ...bars, volume: v.map(() => 1) }, rule));
  const quiet = R.flow({ ...bars, volume: v.map(() => 0) }, rule); assert.deepEqual(quiet, range(6, () => open), 'no volume at all, nothing said');
});
test('risk: inside its limits both sides are open; past them it will not sign that side; too wild, it signs nothing', () => {
  const calm = range(60, (i) => (i % 2 ? 1 : -1)), run = (tail) => R.risk({ t: range(60 + tail.length), v: calm.concat(tail), step: 1, wall: 60 }, rule);
  assert.deepEqual(run([-1, 1, -1, 1]), range(4, () => open));
  const sink = run([-1, -1, -1, -1]); assert.deepEqual(sink[3][0], 0, 'too deep a fall cannot sign a rise'); assert.ok(sink[3][1] >= 1);
  const climb = run([1, 1, 1, 1]); assert.deepEqual(climb[3][1], 0, 'too steep a climb cannot sign a fall'); assert.ok(climb[3][0] >= 1);
  assert.deepEqual(run([9, 1, 1, 1])[1], none, 'too wild to sign anything');
  assert.deepEqual(run([1, 1, 1, 1, -1, -1, -1])[6], none, 'past both limits it can sign neither side');
  assert.deepEqual(sink.map(([, k]) => k), [1, 8, 8, 8], 'a fall twice its limit is as far as it counts'); assert.deepEqual(climb.map(([k]) => k), [8, 8, 8, 8]);
  // one limit just met, the other passed: only the one that was passed is lost
  const sway = range(60, (i) => [1, -1, -1, 1][i % 4]), after = (tail) => R.risk({ t: range(60 + tail.length), v: sway.concat(tail), step: 1, wall: 60 }, rule).pop();
  assert.deepEqual(after([-1, -1, 1]), [0, 8]); assert.deepEqual(after([1, 1, -1]), [8, 0]); assert.deepEqual(after([1, -1]), open);
  // the further past its limit, the stronger
  const wide = (tail) => R.risk({ t: range(60 + tail.length), v: calm.map((x) => 4 * x).concat(tail), step: 1, wall: 60 }, rule);
  assert.deepEqual(wide([1, 1, 1, 1]), [[2, 0], [4, 0], [6, 0], [8, 0]]); assert.deepEqual(wide([-1, -1, -1, -1, -1, -1]), [open, open, open, open, [0, 2], [0, 4]]);
  const all = R.readers({ t: range(60), v: calm, volume: null, side: null, step: 1, wall: 30 }, [], rule);
  assert.deepEqual(Object.keys(all), ['macro', 'flow', 'risk']); assert.ok(Object.values(all).every((list) => list.length === 30));
  calmly(R);
});
