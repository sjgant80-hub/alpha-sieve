// rulings2.test.mjs — round two's rule book: every bound tried from both sides, on records made by hand
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/rulings2.mjs';
import { rulings, BOUNDS } from '../src/rulings.mjs';
import { RULES } from '../src/rules.mjs';
import { RULES2 } from '../src/rules2.mjs';
import { calmly, near, range } from './kit.mjs';

const arm = (alive, arrived, foretold) => ({ alive, arrived, foretold }), hand = (carried, alive = carried > 0.1) => ({ name: 'h', carried, alive }), side = (list, clocks = null, own = { early: 40, late: 50, apart: 0.05 }) => ({ hands: list.map((h) => (typeof h === 'number' ? hand(h) : h)), clocks, own }), even = { early: 1, late: 1, apart: 0.05 };
const good = () => ({ pinned: side([0.4, 0.01], even), bare: side([0.3, 0.01]), average: side([0.35, 0.01]) }), dead = () => ({ pinned: side([0.01], even), bare: side([0.01]), average: side([0.01]) });
const one = (pulse, ok = false) => ({ id: 's', moves: 400, peaks: [{ phase: ok ? 0.001 : 0.5, iaaft: ok ? 0.001 : 0.5, block: ok ? 0.001 : 0.5 }], arms: { instrument: ok ? arm(2, 0.9, 0.2) : arm(0, null, 0), searched: arm(0, null, 0), blind: arm(0, null, 0) }, rigid: { overall: 'PARTIAL' }, pulse: { moves: 400, ...pulse } });
const calm = (more = {}) => ({ id: 's', shuffle: { first: 0, alarms: 1, runs: 40 }, walk: { first: 0, alarms: 0, runs: 40 }, beats: { shuffle: { alarms: 0, runs: 40 }, walk: { alarms: 1, runs: 40 }, storm: { alarms: 0, runs: 40 }, ...more } });
const tape = { trades: 9000, counted: 9000, right: 700, bars: 700, same: 2, of: 2 };
const record = (more = {}) => ({ alpha: 0.01, series: [...range(4, () => one(good(), true)), ...range(8, () => one(dead()))], noise: range(12, () => calm()), gate: { pairs: 300, silent: 100, heard: 200, mismatches: 0 }, repeat: { same: 24, of: 24 }, contradiction: { refused: 500, of: 500 }, digits: { rejected: 9000, of: 9000 }, short: { refused: 60, of: 60, answered: 12 }, tape, ...more });
const only = (id, more) => T.rulings2(record(more))[id - 1], swap = (n, pulse) => range(12, (i) => one(i < n ? pulse() : dead()));

test('round two’s rules are round one’s and one more, and its bounds round one’s and four more', () => {
  assert.deepEqual(RULES2, { ...RULES, beats: 999 }); assert.deepEqual(T.BOUNDS2, { ...BOUNDS, rigid: 2, even: 2, alike: 0.1, luck: 1.63 }); assert.ok(Object.isFrozen(RULES2) && Object.isFrozen(T.BOUNDS2));
});
test('eighteen rulings, in order: thirteen asked again by round one’s own code, and what was predicted before the run', () => {
  const rows = T.rulings2(record()), old = rulings(record()); assert.deepEqual(rows.map((r) => r.id), range(18, (i) => i + 1)); assert.ok(rows.every((r) => r.says.length > 10));
  assert.deepEqual(rows.map((r) => r.predicted), ['MEASURED', 'MEASURED', 'MEASURED', 'MET', 'MET', 'MEASURED', null, 'MET', 'MET', 'MET', 'MET', 'MEASURED', 'MET', 'MEASURED', 'MET', 'MEASURED', null, 'MET']);
  assert.deepEqual(rows.map((r) => r.verdict), ['MEASURED', 'MEASURED', 'MEASURED', 'MET', 'MET', 'MEASURED', 'WINS', 'MET', 'MET', 'MET', 'MET', 'MEASURED', 'MET', 'MEASURED', 'MET', 'MEASURED', 'WINS', 'MET']);
  assert.deepEqual([...rows.slice(0, 10), rows[12]], [...old.slice(0, 10), old[12]]); assert.deepEqual({ ...rows[10], says: old[10].says }, old[10]); assert.equal(only(11, { digits: { rejected: 8999, of: 9000 } }).verdict, 'NOT MET');
});
test('the layer’s five rules, each on its own bound', () => {
  const L = (pinned, bare = pinned, moves = 400) => T.layer({ moves, pinned, bare }), c = (early, late, apart = 0.05) => side([0.4, 0.05], { early, late, apart });
  assert.deepEqual(L(c(2, 2)), { rigid: true, even: true, alike: true, kept: true, carried: true, holds: true }); assert.deepEqual(L(c(2, 2.0001)), { rigid: false, even: true, alike: true, kept: true, carried: true, holds: false }, 'a tenth of chance, and no more');
  for (const [e, l, ok] of [[0.5, 1, true], [0.5, 1.001, false], [2, 1, true], [2, 0.999, false]]) { const r = L(c(e, l)); assert.equal(r.even, ok, `${e} ${l}`); assert.equal(r.holds, ok); }
  assert.equal(L(c(2, 2, 0.1), undefined, 1e6).alike, true); assert.equal(L(c(2, 2, 0.1001), undefined, 1e6).alike, false); assert.equal(L(c(2, 2, 1.63 * Math.sqrt(2 / 400))).alike, true, 'a short window gets what luck alone reaches'); assert.equal(L(c(2, 2, 1.63 * Math.sqrt(2 / 400) + 1e-9)).alike, false);
  const with_ = (a, b) => L(side(a, even), side(b)); assert.equal(with_([hand(0.4, false)], [hand(0.4, true)]).kept, false); assert.equal(with_([hand(0.4, true)], [hand(0.4, true)]).kept, true); assert.equal(with_([hand(0.4, false)], [hand(0.4, false)]).kept, true); assert.equal(with_([hand(0.4, true)], [hand(0.4, false)]).kept, true);
  assert.equal(with_([0.25], [0.3]).carried, true, 'one standard error less'); assert.equal(with_([0.2499], [0.3]).carried, false); assert.equal(with_([-0.9], [-0.1]).carried, true, 'below nought is nought'); assert.equal(with_([0.9, 0], [0, 0.9]).carried, false, 'every hand');
  assert.deepEqual(L(side([0.4]), side([0.4])), { rigid: false, even: false, alike: false, kept: true, carried: true, holds: false }, 'no clock, no layer');
});
test('twelve: on more than half of all, and more than half of those with a rhythm, three of those at least', () => {
  const red = () => ({ ...good(), pinned: side([0.4, 0.01], { ...even, late: 9 }) }), r = only(12, {}); assert.deepEqual([r.verdict, r.count, r.of, r.need], ['MEASURED', 12, 12, 7]); assert.deepEqual(r.detail, { rigid: 12, even: 12, alike: 12, kept: 12, carried: 12, living: 4, livingHeld: 4, nothing: 0, engine: 0 });
  const idle = (late) => only(12, { series: range(12, () => one({ ...good(), bare: side([0.3, 0.01], null, { early: 2, late, apart: 0.05 }) })) }).detail.nothing; assert.equal(idle(2), 12, 'a layer that does nothing is held to the same five rules'); assert.equal(idle(2.1), 0);
  const mix = (a, b, c, e = 0) => only(12, { series: [...range(a, () => one(good())), ...range(b, () => one(red())), ...range(c, () => one(dead())), ...range(e, () => one({ ...dead(), pinned: side([0.01], { ...even, late: 9 }) }))] });
  assert.equal(mix(3, 0, 9).verdict, 'MEASURED'); assert.equal(mix(2, 0, 10).verdict, 'VOID', 'too few with a rhythm'); assert.equal(mix(3, 3, 6).verdict, 'VOID', 'half of the living is not more than half'); assert.equal(mix(4, 3, 5).verdict, 'MEASURED'); assert.equal(mix(4, 0, 2, 6).verdict, 'VOID', 'half of all is not more than half'); assert.equal(mix(4, 0, 3, 5).verdict, 'MEASURED');
  assert.equal(mix(4, 3, 5).detail.even, 9); assert.equal(only(12, { series: range(12, () => ({ ...one(good()), rigid: { overall: 'HOLDS' } })) }).detail.engine, 12);
});
test('fourteen and fifteen: more living rhythms than luck makes, and no more false ones than it does', () => {
  assert.deepEqual([only(14, {}).count, only(14, {}).need], [4, 3]); assert.equal(only(14, { series: swap(3, good) }).verdict, 'MEASURED'); assert.equal(only(14, { series: swap(2, good) }).verdict, 'VOID');
  const loud = (kind, alarms) => only(15, { noise: range(12, (i) => (i === 3 ? calm({ [kind]: { alarms, runs: 40 } }) : calm({ walk: { alarms: 0, runs: 40 } }))) });
  for (const kind of ['shuffle', 'walk', 'storm']) { assert.equal(loud(kind, 13).verdict, 'MET', kind); assert.equal(loud(kind, 14).verdict, 'NOT MET', kind); }
  const r = only(15, {}); assert.deepEqual([r.count, r.of, r.need, r.detail.walk], [1428, 1440, 1401, { runs: 480, alarms: 12, limit: 13 }]); assert.equal(only(15, { noise: [] }).verdict, 'NOT MET', 'nothing run is nothing met'); assert.equal(only(15, { noise: [calm({ storm: { alarms: 0, runs: 0 } })] }).verdict, 'NOT MET'); assert.equal(only(15, { noise: [calm({ shuffle: { alarms: 0, runs: 1 }, walk: { alarms: 0, runs: 1 }, storm: { alarms: 0, runs: 1 } })] }).verdict, 'MET');
});
test('sixteen and seventeen: the pin beside no pin, and beside a running average, over the hands that live in either', () => {
  const b = (x, y) => T.beside(side(x), side(y)); assert.equal(b([0.05], [0.05]), null); assert.equal(b([0.4, 0.05], [0.2, 0.08]).word, 'WINS'); near(b([0.4, 0.05], [0.2, 0.08]).gap, 0.12, 1e-12, 'a hand dead in both is not counted'); near(b([0.4, 0.05], [0.2, 0.3]).gap, 0.16 + 0.0025 - 0.04 - 0.09, 1e-12); near(b([-0.4, 0.2], [0.2, -0.3]).gap, 0, 1e-12, 'below nought is nought');
  const s = (x) => hand(Math.sqrt(x), true); for (const [g, word] of [[0.0101, 'WINS'], [0.0099, 'TIES'], [-0.0099, 'TIES'], [-0.0101, 'LOSES']]) assert.equal(T.beside(side([s(0.5 + g)]), side([s(0.5)])).word, word, g); assert.equal(T.beside(side([hand(0.1, true)]), side([hand(0, false)])).word, 0.1 * 0.1 > 0.01 ? 'WINS' : 'TIES'); const x = 0.5 * 0.5 + 0; assert.equal(x, 0.25);
  const run = (id, which, gaps) => only(id, { series: [...gaps.map((g) => one({ ...good(), pinned: side([s(0.3 + g)], even), [which]: side([s(0.3)]) })), one(dead())] }); let r = run(16, 'bare', [0.1, 0.1, -0.05]); assert.deepEqual([r.verdict, r.count, r.of, r.need, r.detail.wins, r.detail.losses, r.detail.unpaired], ['MEASURED', 2, 3, 2, 2, 1, 1]); near(r.detail.mean, 0.05, 1e-12);
  assert.equal(run(16, 'bare', [0.1, 0.1]).verdict, 'VOID', 'three pairs at least'); assert.equal(run(16, 'bare', [0.1, 0.1, 0, 0]).verdict, 'VOID', 'half is not more than half'); assert.equal(run(16, 'bare', [0.011, 0.011, -0.011]).verdict, 'VOID', 'and the mean must be worth something'); assert.equal(run(16, 'bare', [0.1, 0.1, 0.1]).detail.ties, 0); assert.equal(only(16, { series: [one(dead())] }).detail.mean, 0);
  const by = ([x, y]) => one({ ...good(), pinned: side([hand(x, true)], even), bare: side([hand(y, true)]) }), exact = only(16, { series: [[0.15, 0], [0.14, 0], [0, 0.11]].map(by) }); assert.deepEqual([exact.detail.mean, exact.count, exact.verdict], [0.01, 2, 'VOID'], 'a hundredth on average exactly is not more than a tie');
  for (const [gaps, word] of [[[0.1, -0.01], 'WINS'], [[0.005, 0.005], 'TIES'], [[-0.1, 0.05], 'LOSES'], [[-0.005], 'TIES']]) assert.equal(run(17, 'average', gaps).verdict, word, gaps.join()); assert.equal(run(17, 'average', [0.1]).need, null);
  const edge = [hand(0.06, true), hand(0.08, true)], none = [hand(0, true), hand(0, true)], one17 = (a, b) => only(17, { series: [one({ ...good(), pinned: side(a, even), average: side(b) })] }).verdict; assert.equal(T.beside(side(edge), side(none)).gap, 0.01); assert.deepEqual([T.beside(side(edge), side(none)).word, T.beside(side(none), side(edge)).word, one17(edge, none), one17(none, edge)], ['TIES', 'TIES', 'TIES', 'TIES'], 'a hundredth exactly is still a tie');
});
test('eighteen: every trade once, in its own bar, and one answer everywhere', () => {
  assert.deepEqual([only(18, {}).verdict, only(18, {}).count, only(18, {}).of], ['MET', 9000, 9000]); for (const t of [{ counted: 8999 }, { right: 699 }, { same: 1 }, { trades: 0, counted: 0 }, { same: 0, of: 0 }]) assert.equal(only(18, { tape: { ...tape, ...t } }).verdict, 'NOT MET', JSON.stringify(t));
  assert.equal(only(18, { tape: { trades: 1, counted: 1, right: 1, bars: 1, same: 1, of: 1 } }).verdict, 'MET'); calmly(T);
});
