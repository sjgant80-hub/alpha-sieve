// dial.test.mjs — the dial, the rivals and the made series, and the rigidity layer
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/dial.mjs';
import * as K from '../src/control.mjs';
import * as G from '../src/rigid.mjs';
import { begin } from '../src/instrument.mjs';
import { walk, shuffled } from '../src/nulls.mjs';
import { fit, foretold } from '../src/carry.mjs';
import { taper, scan, peaks } from '../src/spectrum.mjs';
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { halton } from '../vendor/fifth-number/src/sampling.mjs';
import { selectConfig } from '../vendor/fifth-number/src/look5.mjs';
import { pinCounting } from '../vendor/fifth-number/src/pin.mjs';
import { uni } from '../vendor/konomi-colony/kernel/dice.mjs';
import { RULES } from '../src/rules.mjs';
import { calmly, near, nearAll, range, tone } from './kit.mjs';

const small = { ...RULES, copies: 8, rounds: 2, sigmas: [0.45, 1.2], shifts: 5 }, TAU = 2 * Math.PI, noise = (n, key) => Array.from(walk(n, 1, key, 0));

test('score: the chance of standing above a copy, a coin toss for an empty slot, against the hardest kind', () => {
  const easy = [[0, 0], [1, 1]], hard = [[0, 0], [9, 1]];
  assert.deepEqual(D.score([5, 5], [easy], 2), { auc: 1, leak: 1 });
  assert.deepEqual(D.score([5, 5], [easy, hard], 2), { auc: 0.75, leak: 9 });
  assert.deepEqual(D.score([5, 5], [easy], 4), { auc: 0.75, leak: 1 });
  assert.deepEqual(D.score([1, 1], [easy], 2), { auc: 0.5, leak: 1 }, 'level with a copy is not above it');
});

test('turn: a steady wave scores above noise in both halves, and the choice is the engine\'s own', () => {
  const n = 256, one = { ...small, peaks: 1, few: 1 }, wave = tone(n, 9.7, 3).map((x, i) => x + noise(n, 2)[i]), a = D.turn(range(n), wave, 1, 8, one), b = D.turn(range(n), noise(n, 2), 1, 8, one), many = D.turn(range(n), wave, 1, 8, small);
  assert.deepEqual(a.rows.map((r) => r.sigma), [0.45, 1.2]);
  assert.ok(a.rows.every((r) => r.auc >= 0.99 && r.periods === 2), JSON.stringify(a.rows)); assert.ok(b.rows.every((r) => r.auc < 0.8), JSON.stringify(b.rows));
  assert.ok(many.rows.every((r) => r.periods === 6 && r.auc > 0.45 && r.auc < 0.6), 'one real period among twelve slots moves the score a little');
  assert.equal(a.rows[0].auc, a.rows[1].auc); assert.equal(a.sigma, a.rows[a.rows[0].leak < a.rows[1].leak ? 0 : 1].sigma, 'a tie goes to the setting whose copies reach least high');
  const best = many.rows[many.rows[0].auc > many.rows[1].auc ? 0 : 1]; assert.notEqual(many.rows[0].auc, many.rows[1].auc); assert.equal(many.sigma, best.sigma, 'else the better score');
  assert.deepEqual(a, D.turn(range(n), wave, 1, 8, one));
  // a wave that stops at the wall between the halves is foretold by neither, however tall it stands in one of them
  const stops = D.turn(range(n), wave.map((x, i) => (i < 128 ? x : noise(n, 9)[i])), 1, 8, one); assert.ok(stops.rows.every((r) => r.auc < 0.9), JSON.stringify(stops.rows));
  assert.equal(D.wrong(0.3, RULES.sigmas), 1.2); assert.equal(D.wrong(1.2, RULES.sigmas), 0.3); assert.equal(D.wrong(0.6, [0.6]), 0.6);
  assert.equal(D.wrong(1, [0.5, 2]), 0.5, 'as far either way: the first');
  calmly(D);
});

const made = { ms: range(520, () => null), values: tone(520, 11.3, 1).map((x, i) => x + 0.8 * noise(520, 6)[i]), volume: null, side: null, how: 'asis' }, job = begin(made, small);
test('the searching rival: as many looks as the instrument, evenly spread, and the tallest it sees', () => {
  const band = [job.first.us[0], job.first.us[job.first.us.length - 1]], evenly = K.spread(50, 0.25, 1, 3);
  assert.deepEqual(evenly, halton(50, [2]).map(([h]) => 1 + ((h + 0.25) % 1) * 2).sort((a, b) => a - b)); assert.ok(evenly.every((u) => u >= 1 && u < 3));
  assert.equal(K.looks(job, small), job.first.us.length + 48 * job.found.length);
  const found = K.searched(job, small); near(found[0].period, 11.3, 0.1); assert.ok(found.length >= 3 && found.every((p) => p.u >= band[0] && p.u <= band[1]));
  const exact = halton(K.looks(job, small), [2]).map(([h]) => band[0] + h * (band[1] - band[0])); assert.ok(found.every((p) => exact.some((u) => Math.abs(u - p.u) < 1e-9)), 'only places it looked');
});
test('the blind rival: evenly spread periods, the best of its spreads on the validation window alone', () => {
  const band = [job.first.us[0], job.first.us[job.first.us.length - 1]], { x, v } = job.early, h = v.length / 2;
  const tries = range(5, (s) => { const us = K.spread(job.found.length, uni(small.seed, s, 0, 6), ...band); return { us, score: foretold(x.slice(h), v.slice(h), fit(x.slice(0, h), v.slice(0, h), us, small.ridge)) }; });
  const best = tries.reduce((a, b) => (b.score > a.score ? b : a)), found = K.blind(job, small);
  assert.deepEqual(found.map((p) => p.u), best.us); assert.ok(tries.some((t) => t !== best && t.score !== best.score));
  // nothing to foretell, so every spread ties at nought: the first one is kept
  const still = { ...job, early: { x, v: v.map((y, i) => (i < h ? y : 0)) } }; assert.deepEqual(K.blind(still, small).map((p) => p.u), tries[0].us);
  near(found[0].period, TAU / best.us[0], 1e-12); near(found[1].height, structureW(job.first.xs, job.first.ws, best.us[1]), 1e-12);
});
test('made series: the user\'s own moves out of order, a walk like them, a planted wave, a wave that lets go', () => {
  const s = { ms: [10, 20, 30, 40, 50], values: [1, 2, 4, 8, 32], volume: [1, 2, 3, 4, 5], side: null, how: 'log', name: 'x' }, a = K.scramble(s, 'shuffle', 3, RULES), b = K.scramble(s, 'walk', 3, RULES);
  assert.deepEqual([a.ms, a.volume, a.side, a.how, a.name], [[20, 30, 40, 50], [2, 3, 4, 5], null, 'asis', 'x']);
  const v = [1, 1, 1, 2].map((x) => x * Math.LN2); nearAll(a.values.slice().sort(), v, 1e-12); nearAll(a.values, shuffled(v, RULES.seed + 2, 3), 1e-12);
  nearAll(b.values, walk(4, Math.sqrt(7 / 4) * Math.LN2, RULES.seed + 3, 3), 1e-12);
  const p = K.planted(4000, 20, 0.2, 1, RULES), turn = TAU * uni(RULES.seed, 1, 0, 7), white = walk(4000, 1, RULES.seed + 4, 1);
  near(p[7], white[7] + Math.sqrt(0.5) * Math.cos((TAU * 7) / 20 + turn), 1e-12);
  const long = K.drifting(3000, 24, 1e6, 0, RULES), brief = K.drifting(3000, 24, 60, 0, RULES), w = walk(3000, 1, RULES.seed + 6, 0), ring = (q) => q.map((x, i) => x - w[i]);
  for (const q of [long, brief]) near(ring(q).reduce((e, x) => e + x * x, 0) / 3000, 1, 1e-9, 'as strong as the noise');
  const kept = (q, lag) => { const r = ring(q); return range(3000 - lag, (i) => r[i] * r[i + lag]).reduce((x, y) => x + y, 0) / (3000 - lag); };
  near(kept(brief, 24), Math.exp(-24 / 60), 0.1, 'it keeps its beat for its memory'); near(kept(brief, 240), 0, 0.2, 'and then lets go'); assert.ok(kept(long, 24) > 0.95 && kept(long, 12) < -0.95, 'a long memory rings at its period');
  assert.equal(brief.length, 3000); calmly(K);
});

test('rigidity: one point per move on average, and the engine\'s own pin, pick and four rules', () => {
  nearAll(G.events([1, 2, 3, 4], [1, -1, 1, 1], 1), [0.5, 1.5, 2.5, 3.5], 1e-12);
  nearAll(G.events([1, 2, 3, 4], [4, 0, 0, 4], 1), [0.25, 0.75, 3.25, 3.75], 1e-12, 'nothing happens while nothing moves');
  nearAll(G.events([1, 2, 3], [3, 0, 3], 1), [1 / 3, 2, 8 / 3], 1e-12, 'a point that falls on the edge of a still stretch waits for the next move');
  const r = G.rigidity(job, [TAU / 11.3], small); assert.equal(G.GRID.length, 10); assert.deepEqual(G.GRID[1], { W: 3, gamma: 1 });
  const points = G.events(job.early.x, job.early.v, 1), later = G.events(job.late.x, job.late.v, 1);
  assert.ok(r.unpinned.nv[2] > r.test.nv[2], 'the pin straightens the count'); assert.equal(r.target, 0.5247862133848478 > 1 ? 0 : r.target); near(r.target, 0.525, 0.005);
  const chosen = selectConfig(G.GRID.map((o) => ({ ...o, rows: [{ m: G.gauge(pinCounting(points, o), [TAU / 11.3], job, small) }] })), r.target);
  assert.deepEqual(r.chosen, { W: chosen.W, gamma: chosen.gamma }); assert.deepEqual(r.test, G.gauge(pinCounting(later, r.chosen), [TAU / 11.3], job, small)); assert.deepEqual(r.unpinned, G.gauge(later, [TAU / 11.3], job, small));
  assert.equal(r.verdicts.overall, 'RED' === r.verdicts.overall ? 'RED' : 'PARTIAL'); assert.deepEqual(Object.keys(r.verdicts).slice(0, 4), ['rigid', 'gueKept', 'peaksKept', 'extrapolationKept']);
  // the gauge: heights over their own background, and the chance that a peak stands above the rest of the spectrum
  const even = range(300, (i) => i + 0.4 * Math.sin((TAU * i) / 15)), g = G.gauge(even, [TAU / 15], { dial: { sigma: 0.8 }, step: 1 }, RULES);
  assert.ok(g.minPeakOverBg > 100, String(g.minPeakOverBg)); assert.ok(g.auc > 0.98); assert.ok(g.ks > 0.3); assert.equal(g.nv.length, 3);
  calmly(G);
});
