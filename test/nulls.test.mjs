// nulls.test.mjs — the transform and the scrambled copies built on it, each held to exactly what it must keep and destroy
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/fourier.mjs';
import * as N from '../src/nulls.mjs';
import { uni } from '../vendor/konomi-colony/kernel/dice.mjs';
import { calmly, near, nearAll, range } from './kit.mjs';

const TAU = 2 * Math.PI, noise = (n, key = 5) => Array.from(N.walk(n, 1, key, 0)), sorted = (v) => Float64Array.from(v).sort();
const direct = (re, im, s) => range(re.length, (k) => re.reduce((a, x, j) => { const t = (s * TAU * j * k) / re.length; return [a[0] + x * Math.cos(t) - im[j] * Math.sin(t), a[1] + x * Math.sin(t) + im[j] * Math.cos(t)]; }, [0, 0]));
const power = (v) => direct(Array.from(v), Array.from(v, () => 0), -1).map(([a, b]) => Math.hypot(a, b));

test('the transform is the definition, at every kind of length, forward and back', () => {
  for (const n of [1, 2, 3, 5, 8, 12, 15, 24]) {
    const re = noise(n, n), im = noise(n, n + 50), p = F.plan(n);
    for (const s of [-1, 1]) { const f = F.transform(p, re, im, s), d = direct(re, im, s); nearAll(f.re, d.map((x) => x[0]), 1e-9, `n ${n}`); nearAll(f.im, d.map((x) => x[1]), 1e-9, `n ${n}`); }
    const b = F.both(p, re, im), a = direct(re, re.map(() => 0), -1), c = direct(im, im.map(() => 0), -1);
    nearAll(b.ar, a.map((x) => x[0]), 1e-9); nearAll(b.ai, a.map((x) => x[1]), 1e-9); nearAll(b.br, c.map((x) => x[0]), 1e-9); nearAll(b.bi, c.map((x) => x[1]), 1e-9);
    const r = F.back(p, b.ar, b.ai, b.br, b.bi); nearAll(r.a, re, 1e-12); nearAll(r.b, im, 1e-12);
  }
  assert.equal(F.plan(0), null); assert.equal(F.plan(F.MAX_N + 1), null); assert.equal(F.plan(2.5), null);
  assert.equal(F.plan(F.MAX_N).first.length, F.MAX_N); assert.equal(F.plan(12).odd, 3);
  calmly(F);
});

test('segments: an even number of whole segments, or null', () => {
  assert.equal(N.segments(noise(12), 3), null); assert.equal(N.segments(noise(13), 4), null); assert.equal(N.segments([], 4), null);
  const S = N.segments([3, 1, 2, 5, 4, 9], 2);
  assert.deepEqual([S.L, S.M, S.parts.length], [3, 2, 2]); assert.deepEqual(Array.from(S.parts[1].sorted), [4, 5, 9]);
  nearAll(S.parts[0].amp, power([3, 1, 2]), 1e-12);
});

test('phase-randomised: every segment keeps its spectrum to the last digit and loses its phases', () => {
  for (const L of [16, 15]) {
    const v = noise(4 * L).map((x) => x + 0.5), S = N.segments(v, 4), a = N.phased(S, 9, 0), b = N.phased(S, 9, 1);
    for (let s = 0; s !== 4; s++) { const cut = (x) => Array.from(x).slice(s * L, (s + 1) * L); nearAll(power(cut(a)), power(cut(v)), 1e-9, `segment ${s}`); assert.ok(cut(a).some((x, i) => Math.abs(x - cut(v)[i]) > 0.1)); }
    assert.deepEqual(a, N.phased(S, 9, 0)); assert.notDeepEqual(a, b);
  }
  // the turn of every wave is the dice, exactly; the fastest wave of an even segment keeps or flips its sign
  const L = 8, v = noise(2 * L), S = N.segments(v, 2), got = N.phased(S, 3, 4), f = F.both(F.plan(L), v.slice(L), v.slice(L)), g = F.both(F.plan(L), Array.from(got).slice(L), Array.from(got).slice(L));
  for (const k of [1, 2, 3]) { const t = TAU * uni(3, 4, L + k, N.STREAM.phase); near(g.ar[k], f.ar[k] * Math.cos(t) - f.ai[k] * Math.sin(t), 1e-9); near(g.ai[k], f.ar[k] * Math.sin(t) + f.ai[k] * Math.cos(t), 1e-9); }
  near(g.ar[4], f.ar[4] * (uni(3, 4, L, N.STREAM.phase) < 0.5 ? 1 : -1), 1e-9);
  const signs = range(40, (b) => { const w = N.phased(S, 3, b); return Math.sign(F.both(F.plan(L), Array.from(w).slice(0, L), Array.from(w).slice(0, L)).ar[4]); });
  assert.ok(signs.includes(1) && signs.includes(-1));
});

test('ranking: the smallest place gets the smallest value, ties fill left to right, a flat shape too', () => {
  assert.deepEqual(Array.from(N.rankOnto([30, -10, 20], [1, 2, 3])), [3, 1, 2]);
  assert.deepEqual(Array.from(N.rankOnto([5, 5, 5, 1], [1, 2, 3, 4])), [2, 3, 4, 1]);
  assert.deepEqual(Array.from(N.rankOnto([7, 7, 7], [1, 2, 3])), [1, 2, 3]);
});

test('IAAFT: every segment keeps its own values exactly and its own spectrum closely', () => {
  const L = 32, v = range(2 * L, (t) => Math.cos((TAU * t) / 8) + 0.3 * noise(2 * L)[t]), S = N.segments(v, 2), a = N.iaaft(S, 9, 0, 60);
  for (let s = 0; s !== 2; s++) {
    const cut = (x) => Array.from(x).slice(s * L, (s + 1) * L), want = power(cut(v)), got = power(cut(a));
    assert.deepEqual(sorted(cut(a)), sorted(cut(v)));
    assert.ok(Math.sqrt(want.reduce((e, x, k) => e + (x - got[k]) ** 2, 0) / want.reduce((e, x) => e + x * x, 0)) < 0.09, 'the spectrum');
  }
  assert.deepEqual(a, N.iaaft(S, 9, 0, 60)); assert.notDeepEqual(a, N.iaaft(S, 9, 1, 60));
  assert.equal(N.iaaft(S, 9, 0, -1), null, 'a number of rounds that never ends is refused');
  // no rounds at all: the values in the dice's own order
  const plainest = N.iaaft(S, 9, 2, 0), dice = range(L, (i) => uni(9, 2, L + i, N.STREAM.start)), order = range(L).sort((p, q) => dice[p] - dice[q]), second = sorted(v.slice(L));
  order.forEach((place, r) => assert.equal(plainest[L + place], second[r]));
  const still = N.iaaft(N.segments([0, 0, 0, 0, 1, 2, 3, 4], 2), 1, 0, 3);
  assert.deepEqual(Array.from(still).slice(0, 4), [0, 0, 0, 0], 'a segment with nothing in it stays so');
});

test('block bootstrap: real moves in unbroken runs, round the end and back', () => {
  const v = range(10), got = Array.from(N.blocks(v, 4, 2, 3));
  got.forEach((x, j) => assert.equal(x, (Math.floor(10 * uni(2, 3, Math.floor(j / 4), N.STREAM.block + 4)) + (j % 4)) % 10));
  assert.deepEqual(N.lengths(1000), [10, 32, 125]); assert.deepEqual(N.lengths(1001), [11, 32, 126]); assert.deepEqual(N.lengths(1024), [11, 32, 128]);
});

test('kinds and copier: each name makes its own copy', () => {
  const v = noise(64), S = N.segments(v, 4), copy = N.copier(v, 4, 7, 3);
  assert.deepEqual(N.kinds(64), ['phase', 'iaaft', 'block 4', 'block 8']. concat('block 8'));
  assert.deepEqual(copy('phase', 2), N.phased(S, 7, 2)); assert.deepEqual(copy('iaaft', 2), N.iaaft(S, 7, 2, 3)); assert.deepEqual(copy('block 8', 2), N.blocks(v, 8, 7, 2));
});

test('shuffle and walk are the dice, step for step', () => {
  const v = range(9), x = v.slice();
  for (let i = 8; i !== 0; i--) { const j = Math.floor((i + 1) * uni(4, 6, i, N.STREAM.shuffle)); [x[i], x[j]] = [x[j], x[i]]; }
  assert.deepEqual(Array.from(N.shuffled(v, 4, 6)), x);
  assert.notDeepEqual(range(30, (b) => N.shuffled([1, 2], 4, b)[0]).filter((q) => q === 2), [], 'the first two change places too');
  const w = N.walk(4000, 2, 8, 0), mean = w.reduce((s, y) => s + y, 0) / 4000;
  near(mean, 0, 0.1); near(Math.sqrt(w.reduce((s, y) => s + (y - mean) ** 2, 0) / 4000), 2, 0.08);
  near(w[17], 2 * Math.sqrt(-2 * Math.log(1 - uni(8, 0, 17, N.STREAM.radius))) * Math.cos(TAU * uni(8, 0, 17, N.STREAM.angle)), 1e-12);
  calmly(N);
});
