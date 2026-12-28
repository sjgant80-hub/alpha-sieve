// rulings.test.mjs — the rule book: every bound tried from both sides, on records made by hand
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rulings.mjs';
import { calmly, near, range } from './kit.mjs';

const arm = (alive, arrived, foretold) => ({ alive, arrived, foretold });
const one = (ok = true, more = {}) => ({ id: 's', peaks: [{ phase: ok ? 0.001 : 0.5, iaaft: ok ? 0.01 : 0.02, block: ok ? 0.004 : 0.011 }], arms: { instrument: ok ? arm(2, 0.9, 0.2) : arm(0, null, 0), searched: ok ? arm(1, 0.5, 0.05) : arm(0, null, 0), blind: arm(0, null, 0) }, rigid: { overall: 'PARTIAL' }, ...more });
const quiet = (id = 's') => ({ id, shuffle: { first: 0, alarms: 1, runs: 40 }, walk: { first: 0, alarms: 0, runs: 40 } });
const record = (more = {}) => ({ alpha: 0.01, series: [...range(3, () => one()), ...range(9, () => one(false))], noise: range(12, () => quiet()), gate: { pairs: 300, silent: 100, heard: 200, mismatches: 0 }, repeat: { same: 24, of: 24 }, contradiction: { refused: 500, of: 500 }, digits: { rejected: 9000, of: 9000 }, short: { refused: 60, of: 60, answered: 12 }, ...more });
const verdicts = (r) => R.rulings(r).map((x) => x.verdict), only = (id, r) => R.rulings(record(r))[id - 1];

test('atLeast: the smallest count that luck reaches less often than the bound', () => {
  const choose = (n, k) => range(k).reduce((c, i) => (c * (n - i)) / (i + 1), 1), tail = (n, p, m) => range(n + 1).filter((k) => k >= m).reduce((s, k) => s + choose(n, k) * p ** k * (1 - p) ** (n - k), 0);
  for (const [n, p, c] of [[12, 0.01, 0.001], [8, 0.01, 0.001], [40, 0.05, 0.01], [480, 0.01, 0.001], [5, 0.5, 0.05]]) { const m = R.atLeast(n, p, c); assert.ok(tail(n, p, m) < c && tail(n, p, m - 1) >= c, `${n} at ${p}: ${m}`); }
  assert.equal(R.atLeast(12, 0.01, 0.001), 3); assert.equal(R.atLeast(480, 0.01, 0.001) - 1, 13);
  assert.equal(R.atLeast(3, 0.9, 1e-9), 4, 'no count is unlikely enough'); assert.equal(R.atLeast(1, 0.5, 0.5), 2, 'as often as the bound is not less often');
});

test('thirteen rulings, in order, each with what was predicted before the run', () => {
  const rows = R.rulings(record()); assert.deepEqual(rows.map((r) => r.id), range(13, (i) => i + 1)); assert.ok(rows.every((r) => r.says.length > 10));
  assert.deepEqual(rows.map((r) => r.predicted), ['MEASURED', 'MEASURED', 'MEASURED', 'MET', 'MET', 'MEASURED', null, 'MET', 'MET', 'MET', 'MET', 'VOID', 'MET']);
  assert.deepEqual(rows.map((r) => r.verdict), ['MEASURED', 'MEASURED', 'MEASURED', 'MET', 'MET', 'MEASURED', 'WINS', 'MET', 'MET', 'MET', 'MET', 'VOID', 'MET']);
  assert.deepEqual(rows.slice(0, 3).map((r) => [r.count, r.of, r.need]), [[3, 12, 3], [3, 12, 3], [3, 12, 3]]);
});

test('one to three: a count of series luck cannot reach, null by null, and a peak on the bar counts', () => {
  assert.deepEqual(verdicts(record({ series: [one(), one(), ...range(10, () => one(false))] })).slice(0, 3), ['VOID', 'VOID', 'VOID']);
  const but = (kind) => verdicts(record({ series: range(12, () => { const s = one(); s.peaks = [{ ...s.peaks[0], [kind]: 0.010001 }]; return s; }) })).slice(0, 3);
  assert.deepEqual(but('phase'), ['VOID', 'MEASURED', 'MEASURED']); assert.deepEqual(but('iaaft'), ['MEASURED', 'VOID', 'MEASURED']); assert.deepEqual(but('block'), ['MEASURED', 'MEASURED', 'VOID']);
});

test('four and five: not one sealed copy with a surviving peak, and no more false alarms after it than luck allows', () => {
  assert.equal(only(4, {}).detail.limit, 13);
  const noise = (kind, i, set) => range(12, (j) => (i === j ? { ...quiet(), [kind]: { ...quiet()[kind], ...set } } : quiet()));
  for (const [id, kind] of [[4, 'shuffle'], [5, 'walk']]) {
    assert.equal(only(id, { noise: noise(kind, 3, { first: 1 }) }).verdict, 'NOT MET'); assert.equal(only(id, { noise: noise(kind, 3, { first: 1 }) }).count, 11);
    const already = kind === 'shuffle' ? 11 : 0; assert.equal(only(id, { noise: noise(kind, 3, { alarms: 13 - already }) }).verdict, 'MET'); assert.equal(only(id, { noise: noise(kind, 3, { alarms: 14 - already }) }).verdict, 'NOT MET');
    assert.equal(only(id === 4 ? 5 : 4, { noise: noise(kind, 3, { first: 1 }) }).verdict, 'MET');
  }
  assert.equal(only(4, { noise: [] }).verdict, 'NOT MET', 'nothing run is nothing met');
});

test('six: every surviving wave arrives between a third of its size and three times it, in three series at least', () => {
  const with_ = (list) => only(6, { series: [...list.map((a) => one(true, { arms: { ...one().arms, instrument: arm(1, a, 0.1) } })), ...range(6, () => one(false))] });
  for (const [list, verdict, count] of [[[1 / 3, 3, 1], 'MEASURED', 3], [[0.333, 3, 1], 'VOID', 2], [[1 / 3, 3.001, 1], 'VOID', 2], [[1, 1], 'VOID', 2], [[1, 1, 1, -0.5], 'VOID', 3]]) { const r = with_(list); assert.equal(r.verdict, verdict, list.join()); assert.equal(r.count, count); assert.equal(r.of, list.length); assert.equal(r.detail.unpaired, 6); }
});

test('seven: beside the stronger low-discrepancy control, reported as it falls', () => {
  const s = (a, b, c, alive = 1) => ({ arms: { instrument: arm(alive, 1, a), searched: arm(alive, 1, b), blind: arm(alive, 1, c) } });
  assert.deepEqual(R.against(s(0.2, 0.1, 0.05)), { rival: 'searched', gap: 0.1, word: 'WINS' }); assert.equal(R.against(s(0.2, 0.1, 0.3)).rival, 'blind'); assert.equal(R.against(s(0.2, 0.1, 0.3)).word, 'LOSES'); assert.equal(R.against(s(0.2, 0.2, 0.2)).rival, 'searched');
  assert.equal(R.against(s(0, 0, 0, 0)), null); assert.equal(R.against({ arms: { ...s(0, 0, 0, 0).arms, blind: arm(1, 1, 0.5) } }).word, 'LOSES'); assert.equal(R.against({ arms: { ...s(0, 0, 0, 0).arms, instrument: arm(1, 1, 0.5) } }).word, 'WINS');
  assert.equal(R.against(s(0.01, 0, 0)).word, 'TIES'); assert.equal(R.against(s(0, 0.01, 0)).word, 'TIES'); assert.equal(R.against(s(0.0101, 0, 0)).word, 'WINS'); assert.equal(R.against(s(0, 0.0101, 0)).word, 'LOSES');
  const run = (...gaps) => only(7, { series: [...gaps.map((g) => ({ ...one(), arms: s(g > 0 ? g : 0, g < 0 ? -g : 0, 0).arms })), one(false)] });
  const r = run(0.5, -0.1, 0.005); assert.deepEqual([r.verdict, r.count, r.of, r.predicted, r.detail.wins, r.detail.ties, r.detail.losses, r.detail.unpaired], ['WINS', 1, 3, null, 1, 1, 1, 1]); near(r.detail.mean, 0.135, 1e-12);
  assert.equal(run(-0.5, 0.1).verdict, 'LOSES'); assert.equal(run(0.01, 0.01).verdict, 'TIES'); assert.equal(run(-0.01).verdict, 'TIES'); assert.equal(only(7, { series: range(3, () => one(false)) }).verdict, 'TIES'); assert.equal(only(7, { series: range(3, () => one(false)) }).of, 0);
});

test('eight to thirteen: all of them, or it is not met; the rigidity layer on more than half', () => {
  const g = record().gate; assert.equal(only(8, { gate: { ...g, mismatches: 1 } }).verdict, 'NOT MET'); assert.equal(only(8, { gate: { ...g, mismatches: 1 } }).count, 299); assert.equal(only(8, { gate: { ...g, silent: 0 } }).verdict, 'NOT MET'); assert.equal(only(8, { gate: { ...g, heard: 0 } }).verdict, 'NOT MET'); assert.equal(only(8, { gate: { pairs: 2, silent: 1, heard: 1, mismatches: 0 } }).verdict, 'MET');
  for (const [id, k, a] of [[9, 'repeat', 'same'], [10, 'contradiction', 'refused'], [11, 'digits', 'rejected']]) { assert.equal(only(id, { [k]: { [a]: 9, of: 10 } }).verdict, 'NOT MET'); assert.equal(only(id, { [k]: { [a]: 1, of: 1 } }).verdict, 'MET'); assert.equal(only(id, { [k]: { [a]: 0, of: 0 } }).verdict, 'NOT MET'); }
  const rigid = (n, of = 12) => only(12, { series: range(of, (i) => ({ ...one(false), rigid: { overall: i < n ? 'HOLDS' : 'RED' } })) }); assert.equal(rigid(6).verdict, 'VOID'); assert.equal(rigid(7).verdict, 'MEASURED'); assert.equal(rigid(6).need, 7); assert.equal(rigid(3, 5).need, 3);
  assert.equal(only(13, { short: { refused: 60, of: 60, answered: 11 } }).verdict, 'NOT MET'); assert.equal(only(13, { short: { refused: 59, of: 60, answered: 12 } }).verdict, 'NOT MET');
  calmly(R);
});
