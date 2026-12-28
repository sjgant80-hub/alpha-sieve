// storm.test.mjs — noise as spelled as a market and with no calendar in it, and a planted beat to be found under spells
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/storm.mjs';
import { even } from '../src/even.mjs';
import { hands as find } from '../src/calendar.mjs';
import { begin } from '../src/instrument.mjs';
import { moves } from '../src/moves.mjs';
import { GRID } from '../src/rigid.mjs';
import { shuffled, walk } from '../src/nulls.mjs';
import { uni } from '../vendor/konomi-colony/kernel/dice.mjs';
import { RULES2 } from '../src/rules2.mjs';
import { calmly, near, nearAll, range } from './kit.mjs';

const rule = { ...RULES2, copies: 2, rounds: 2, sigmas: [0.6], peaks: 2 }, mean = (l) => l.reduce((s, x) => s + x, 0) / l.length, sd = (l) => { const m = mean(l); return Math.sqrt(mean(l.map((x) => (x - m) ** 2))); };

test('memory: how much of a spell is still there one place on, and nothing at all of what never moves', () => {
  const l = [3, 1, 4, 1, 5, 9, 2, 6, 5], m = mean(l), d = l.map((x) => x - m), c = (k) => range(9 - k, (j) => d[j] * d[j + k]).reduce((s, x) => s + x, 0); near(S.memory(l), Math.max(0, (c(1) + c(2) + c(3)) / (c(0) + c(1) + c(2))), 1e-12);
  const slow = range(400, (j) => Math.sin(j / 60)); near(S.memory(slow), 0.98, 0.02); assert.equal(S.memory(range(9, (j) => (j % 2 ? 1 : -1))), 0); assert.equal(S.memory([5, 5, 5, 5]), 0); assert.ok(S.memory(range(9000, (j) => j)) <= 0.999);
  const long = S.spells(range(4096, () => 1), 1, 0.9, 5, 0).map(Math.log); near(S.memory(long), 0.9, 0.04); const wide = range(20, (j) => Math.sin(j / 3)), g = wide.map((x) => x - mean(wide)), k5 = range(6, (k) => range(20 - k, (j) => g[j] * g[j + k]).reduce((s, x) => s + x, 0));
  near(S.memory(wide.map((x) => x + 3)), Math.max(0, k5.slice(1, 6).reduce((s, x) => s + x, 0) / k5.slice(0, 5).reduce((s, x) => s + x, 0)), 1e-9);
});
test('spells: laid down by dice, as deep and as long as they are told to be, on moves that keep their sign', () => {
  const dice = walk(4, 1, 3, 2), kick = Math.sqrt(1 - 0.25), at = [dice[0]]; for (const j of [1, 2, 3]) at.push(0.5 * at[j - 1] + kick * dice[j]); nearAll(S.spells([1, -2, 3, 0], 0.7, 0.5, 3, 2), [1, -2, 3, 0].map((x, j) => x * Math.exp(0.7 * at[j])), 1e-12);
  const l = S.spells(range(20000, () => 1), 0.4, 0.5, 1, 1).map(Math.log); near(sd(l), 0.4, 0.02); near(mean(l), 0, 0.03);
});
test('storm: the series’ own moves dealt out whole, under spells like its own, over both windows', () => {
  const raw = Array.from(walk(400, 1, 9, 0)), series = { column: 'x', ms: raw.map((_, j) => Date.UTC(2020, 0, 1) + j * 86400000), values: raw.map((x, j) => x * (j % 100 < 50 ? 3 : 0.4)), volume: null, side: null, how: 'asis' }, job = begin(series, rule), s = S.storm(series, job, 4, rule);
  assert.deepEqual([s.how, s.column, s.volume, s.side, s.values.length], ['asis', 'x', null, null, 2 * job.size]); assert.deepEqual(s.ms, job.at.map((r) => series.ms[r])); assert.deepEqual(s, S.storm(series, job, 4, rule)); assert.notDeepEqual(s.values, S.storm(series, job, 5, rule).values);
  const own = even(job.v.map(Math.abs), find(s.ms, 'day', job.size, rule), GRID[1]), depth = own.pace.map(Math.log), dealt = shuffled(job.v.map((x, j) => Math.sign(x) * own.a[j]), rule.seed + 7, 4); nearAll(s.values, S.spells(dealt, sd(depth), S.memory(depth), rule.seed + 8, 4), 1e-9);
  assert.ok(sd(depth) > 0.4 && S.memory(depth) > 0.8, 'its spells are deep and long'); assert.equal(moves(s.values, s.how).v.length, 2 * job.size);
});
test('beat: the weekday alone accounts for the share it was given', () => {
  const b = S.beat(63000, 0.08, 1, rule); assert.deepEqual([b.how, b.volume, b.side, b.ms[0], b.ms[1] - b.ms[0]], ['asis', null, null, Date.UTC(2001, 0, 1), 86400000]); const spelled = S.spells(b.values.map(() => 1), 0.4, 0.95, rule.seed + 10, 1), a = b.values.map((x, j) => Math.abs(x / spelled[j])), m = mean(a);
  const day = range(7, (d) => mean(a.filter((_, j) => j % 7 === d))); near(mean(day.map((x) => (x - m) ** 2)) / mean(a.map((x) => (x - m) ** 2)), 0.08, 0.008);
  const m2 = 2 / Math.PI, factor = (0.08 * (1 - m2)) / (m2 - 0.08), turn = 2 * Math.PI * uni(rule.seed, 1, 0, 8), w = walk(9, 1, rule.seed + 9, 1); near(b.values[8] / spelled[8], w[8] * (1 + Math.sqrt(2 * factor) * Math.cos((2 * Math.PI * 8) / 7 + turn)), 1e-9);
  assert.equal(S.beat(9, 0, 1, rule).values.length, 9); calmly(S);
});
