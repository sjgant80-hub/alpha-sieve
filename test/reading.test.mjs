// reading.test.mjs — spectrum, carry, trial: a planted wave is found where it is, carried over the wall, and tried fairly
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/spectrum.mjs';
import * as C from '../src/carry.mjs';
import * as T from '../src/trial.mjs';
import { walk } from '../src/nulls.mjs';
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { RULES } from '../src/rules.mjs';
import { calmly, near, nearAll, range, tone } from './kit.mjs';

const TAU = 2 * Math.PI, noise = (n, key) => Array.from(walk(n, 1, key, 0));
/** a spectrum made by hand: heights S over frequencies us, a flat background of one */
const hand = (heights, more = {}) => { const levels = new Map(); for (let e = -80; e !== 80; e++) levels.set(e, 1); return { xs: [0, 1], ws: [1, 1], us: heights.map((_, i) => 1 + i * 0.01), S: heights, bin: 0.03, du: 0.01, levels, ...more }; };

test('taper: a Gaussian on the window, one half-window at sigma 1', () => {
  const w = S.taper([10, 12, 14, 16, 18], 1);
  nearAll(w, [Math.exp(-0.5), Math.exp(-0.125), 1, Math.exp(-0.125), Math.exp(-0.5)], 1e-12);
  near(S.taper([0, 1, 2], 0.5)[0], Math.exp(-2), 1e-12);
});

test('scan: the engine itself, from four cycles a window up to two moves a cycle', () => {
  const xs = range(200), vs = tone(200, 10), sc = S.scan(xs, vs, 0.6, 1, RULES), bin = TAU / 199;
  near(sc.bin, bin, 1e-15); near(sc.du, bin / 3, 1e-15); near(sc.us[0], 4 * bin, 1e-12); near(sc.us[1] - sc.us[0], bin / 3, 1e-12);
  assert.ok(sc.us[sc.us.length - 1] < Math.PI && sc.us[sc.us.length - 1] + sc.du >= Math.PI);
  assert.equal(sc.S[40], structureW(xs, S.taper(xs, 0.6).map((w, j) => w * vs[j]), sc.us[40]));
  near(TAU / sc.us[sc.S.indexOf(Math.max(...sc.S))], 10, 0.15);
  const white = S.scan(range(800), noise(800, 3), 0.6, 1, RULES);
  near(white.S.reduce((a, b) => a + b, 0) / white.S.length, 1, 0.12, 'white noise averages one');
  assert.equal(S.scan([0, 1e9], [1, 1], 1, 1e-6, RULES), null, 'a scan without end is refused');
});

test('level: the median of the octave around a period, edges included, worked out once', () => {
  const sc = { us: [1, 1.2, 1.4, 1.9, 2.1, 3], S: [9, 1, 5, 7, 100, 200], levels: new Map() };
  assert.equal(S.level(sc, 2 ** 0.5), 7, 'one to two: 1, 5, 7, 9 and the upper middle');
  assert.equal(sc.levels.size, 1); sc.S = [0, 0, 0, 0, 0, 0]; assert.equal(S.level(sc, 2 ** 0.5), 7);
  assert.notEqual(S.level(sc, 1.9), 7);
});

test('climb: finds the top, and on level ground goes to the near end', () => {
  near(S.climb((x) => -((x - 0.3) ** 2), 0, 1, 60), 0.3, 1e-7);
  near(S.climb(() => 1, 0, 1, 40), 0, 1e-6);
  assert.equal(S.climb((x) => x, 0, 1, 0), 0.5); assert.equal(S.climb((x) => x, 0, 1, -1), null);
});

test('peaks: the tall ones, well apart, in order of height, never a shoulder or an edge', () => {
  const rule = { ...RULES, climbs: 0, few: 0, peaks: 3 }, at = (heights, r = rule, more) => S.peaks(hand(heights, more), r).map((p) => Math.round((p.u - 1) * 100));
  near(S.floor(hand(range(90, () => 1))), Math.log2(30), 1e-12);
  const flat = range(120, () => 1), put = (o) => flat.map((x, i) => o[i] ?? x);
  assert.deepEqual(at(put({ 20: 50, 60: 90, 100: 70 })), [60, 100, 20]);
  assert.deepEqual(at(put({ 20: 50, 21: 50 })), [], 'two level points are not a peak');
  assert.deepEqual(at(put({ 0: 99, 119: 99 })), [], 'an edge is not a peak');
  assert.deepEqual(at(put({ 20: 50, 40: 60, 60: 70, 80: 80 })), [80, 60, 40], 'no more than the rule allows');
  assert.deepEqual(at(put({ 50: 50, 58: 40 })), [50], 'closer than the guard');
  assert.deepEqual(at(put({ 50: 50, 62: 40 })), [50, 62]);
  const edge = S.floor(hand(flat));
  assert.deepEqual(at(put({ 50: edge })), [], 'as tall as noise gets is not taller'); assert.deepEqual(at(put({ 50: edge + 0.01 })), [50]);
  assert.deepEqual(at(put({ 30: 2, 60: 3, 90: 1.5 }), { ...rule, few: 2 }), [60, 30], 'the tallest few are always tried');
  // apart by exactly the guard is not apart enough
  assert.deepEqual(S.peaks({ ...hand([1, 5, 1, 1, 1, 9, 1]), us: range(7, (i) => 1 + i / 4), bin: 1 / 3, du: 0.25 }, { ...rule, few: 3 }).map((p) => p.u), [2.25]);
});

test('peaks: a real wave between two grid frequencies is pinned to its own period', () => {
  const xs = range(400), vs = tone(400, 17.3).map((x, i) => x + 0.5 * noise(400, 4)[i]), [p] = S.peaks(S.scan(xs, vs, 0.6, 1, RULES), RULES);
  near(p.period, 17.3, 0.05); near(p.u, TAU / p.period, 1e-12); assert.ok(p.height > 50);
  calmly(S, ['climb']);
});

const xs = range(60), late = range(60, (i) => i + 60), us = [TAU / 12, TAU / 7], made = xs.concat(late).map((t) => 2 * Math.cos((TAU * t) / 12 + 0.4) + Math.sin((TAU * t) / 7));
test('carry: the engine fits the waves in one window and they run on into the next', () => {
  const waves = C.fit(xs, made.slice(0, 60), us, 1e-9);
  assert.deepEqual(waves.map((w) => w.u), us);
  late.forEach((t, j) => near(C.sumOf(waves, t), made[60 + j], 1e-5));
  near(C.wave(waves[1], 3), Math.sin((TAU * 3) / 7), 1e-5);
  const w = range(60, () => 1), rows = C.carriers(late, w, waves), whole = C.arrive(rows, w, made.slice(60), [1, 1]);
  near(Math.max(...rows[0]), 1, 0.01, 'unit size');
  const energy = made.slice(60).reduce((s, x) => s + x * x, 0), c = rows[0].reduce((s, x, j) => s + x * made[60 + j], 0);
  near(whole[0], (c * c) / energy, 1e-9); nearAll(C.arrive(rows, w, made.slice(60), [2, 4]), [whole[0] / 2, whole[1] / 4], 1e-9);
  assert.ok(C.arrive(rows, w, made.slice(60).map((x) => -x), [1, 1]).every((x, k) => Math.abs(x + whole[k]) < 1e-9), 'upside down is below zero');
  near(C.arrived(late, w, made.slice(60), waves), 1, 1e-5); near(C.arrived(late, w, made.slice(60).map((x) => x / 2), waves), 0.5, 1e-5);
  assert.equal(C.arrived(late, w, made.slice(60), []), 0);
  near(C.foretold(late, made.slice(60), waves), 1, 1e-9); near(C.foretold(late, made.slice(60).map((x) => -x), waves), -1, 1e-9);
  assert.equal(C.foretold(late, made.slice(60), []), 0);
  assert.deepEqual(C.fit(xs, made.slice(0, 60), [NaN], 1e-9), []);
  calmly(C);
});

test('trial: each period against its own copies, then against the tallest score any period reaches', () => {
  const sheet = T.draw((x) => [x, 10 * x], (b) => b - 2, 0, 5);
  assert.deepEqual(sheet, [[-2, -20], [-1, -10], [0, 0], [1, 10], [2, 20]]); assert.deepEqual(T.draw((x) => x, (b) => b, 3, 5), [3, 4]);
  const c = T.crowd([[1, 30], [-3, 10], [2, -20]]);
  assert.deepEqual(c, { usual: [2, 20], tallest: [1.5, 1, 0.5] });
  const crowd = { usual: [2, 20], tallest: range(199, (i) => 199 - i) };
  const [a, b, d] = T.against([396, 3960, 2 * 198.5], { ...crowd, usual: [2, 20, 2] }, 0.01);
  assert.deepEqual(a, { reached: 2, p: 0.015, bar: 396 }, 'as tall as a copy does not beat it'); assert.deepEqual(b, { reached: 2, p: 0.015, bar: 3960 });
  assert.deepEqual(d, { reached: 1, p: 0.01, bar: 396 }, 'just over the bar lives');
  assert.deepEqual(T.against([5], { usual: [1], tallest: [9, 4] }, 0.01), [{ reached: 1, p: 0.666667, bar: 9 }], 'too few copies to live by');
  assert.equal(T.draw((x) => x, (b2) => b2, 0, 1e9), null); calmly(T);
});
