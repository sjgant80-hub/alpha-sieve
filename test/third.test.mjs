// what the third sealed run stands on: a series long enough whichever way it is taken, a promise measured in each window's own
// usual move, a file of nothing but amounts, and the rule book, every bound of it tried from both sides
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/enough.mjs';
import * as Z from '../src/size.mjs';
import * as O from '../src/open.mjs';
import * as T from '../src/rulings3.mjs';
import { series } from '../src/series.mjs';
import { begin } from '../src/instrument.mjs';
import { guess } from '../src/moves.mjs';
import { arrived } from '../src/carry.mjs';
import { walk } from '../src/nulls.mjs';
import { RULES2 } from '../src/rules2.mjs';
import { calmly, near, range, tone } from './kit.mjs';

const noise = Array.from(walk(600, 1, 5, 0)), of = (values, how = null) => ({ ms: values.map(() => null), values, volume: null, side: null, how });
// noise at first and a level that wanders afterwards: judged to be moves while it is short, and levels when it is long
const turns = range(400, (i) => noise[i] + (i < 128 ? 0 : (i - 127) / 4));

test('a series nobody named is answered only when it is long enough whichever way it is taken', () => {
  assert.equal(guess(turns.slice(0, 128)), 'asis'); assert.equal(guess(turns), 'diff');
  const short = of(turns.slice(0, 128)); assert.equal(begin(short, RULES2).refused, undefined, 'what round two’s sealed run found'); const r = E.start(short, RULES2); assert.deepEqual([r.refused, r.have, r.need], ['TOO SHORT', 127, 128]);
  assert.deepEqual(E.start(of(turns.slice(0, 129)), RULES2), begin(of(turns.slice(0, 129)), RULES2)); assert.equal(E.start(of(turns.slice(0, 129)), RULES2).size, 64);
  for (let n = 1; n !== 129; n++) assert.equal(E.start(of(turns.slice(0, n)), RULES2).refused, 'TOO SHORT', `${n} rows`);
  assert.equal(E.start(of(turns.slice(0, 128), 'asis'), RULES2).size, 64, 'a series its owner calls moves is taken at that'); assert.equal(E.start(of(turns.slice(0, 127), 'asis'), RULES2).refused, 'TOO SHORT');
});
test('sure: a way that is named is left alone, and so is a series long enough for both', () => {
  for (const how of ['log', 'diff', 'asis']) { const s = of(turns.slice(0, 20), how); assert.equal(E.sure(s, RULES2), s, how); }
  const long = of(turns.slice(0, 129)); assert.equal(E.sure(long, RULES2), long); assert.deepEqual(E.sure(of(turns.slice(0, 128)), RULES2), of(turns.slice(0, 128), 'diff'));
  assert.equal(E.sure(of(turns.slice(0, 5), 'returns'), RULES2).how, 'diff'); calmly(E);
});
test('a promise is measured in the usual move of the window it falls in', () => {
  assert.equal(Z.usual([1, -1, 1, -1]), 1); assert.equal(Z.usual([5, 7]), 1, 'about their mean'); assert.equal(Z.usual([0, 0, 3]), 1.33333);
  const job = { early: { v: [2, -2] }, late: { v: [1, -1] } }; assert.deepEqual(Z.promise(job, 0.25), { early: 2, late: 1, arrived: 0.5 }); assert.deepEqual(Z.promise(job, null), { early: 2, late: 1, arrived: null });
  // the same market gone quiet: every move of the later window a third of what it was, the cycle's with the rest
  const loud = range(512, (t) => noise[t] + 1.2 * Math.cos((2 * Math.PI * t) / 16)), quiet = loud.map((x, t) => (t < 256 ? x : x / 3)), read = (v) => { const j = begin(of(v, 'asis'), RULES2); return { j, came: arrived(j.late.x, j.weights, j.late.v, j.waves) }; }, a = read(loud), b = read(quiet);
  near(b.came, a.came / 3, 1e-9); near(Z.promise(b.j, b.came).arrived, Z.promise(a.j, a.came).arrived, 2e-5); near(Z.promise(b.j, b.came).late * 3, Z.promise(a.j, a.came).late, 1e-5); assert.ok(b.came < 1 / 3 && Z.promise(b.j, b.came).arrived > 2 / 3, `${b.came}, ${Z.promise(b.j, b.came).arrived}`);
});
test('the promise goes in the receipt, and follows from what stands beside it', () => {
  const job = { early: { v: [2, -2] }, late: { v: [3, -3] } }, body = { v: 1, forward: { arrived: 0.7 } }, made = Z.sized(body, job); assert.deepEqual(made, { v: 1, forward: { arrived: 0.7 }, size: { early: 2, late: 3, arrived: 0.466667 } }); assert.equal(Z.follows(made), true);
  for (const [k, x] of [['early', 2.1], ['late', 3.1], ['arrived', 0.466668]]) assert.equal(Z.follows({ ...made, size: { ...made.size, [k]: x } }), false, k); assert.equal(Z.follows({ ...made, forward: { arrived: 0.8 } }), false);
  const none = { forward: { arrived: null } }; assert.equal(Z.follows(Z.sized(none, job)), true); assert.equal(Z.sized(none, job).size.arrived, null); assert.equal(Z.follows({ ...none, size: { early: 1, late: 1, arrived: 1 } }), false); assert.equal(Z.follows({ forward: { arrived: 1 } }), true, 'a receipt from before has none');
  const refused = { refused: { word: 'TOO SHORT' } }; assert.equal(Z.sized(refused, job), refused); calmly(Z);
});
test('a file of nothing but amounts is read, and any other file as it was', () => {
  const file = (name) => `date,${name}\n${range(200, (i) => `${new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10)},${100 + i}`).join('\n')}\n`;
  for (const name of ['volume_eur_millions', 'Amount', 'quantity', 'Qty', 'size']) { assert.equal(series(file(name), 'x').ok, false, name); const s = O.open(file(name), 'x'); assert.deepEqual([s.ok, s.name, s.column, s.columns, s.rows, s.values[0], s.values[199], s.volume], [true, 'x', name, [name], 200, 100, 299, null]); }
  assert.equal(O.open(file('amount'), 'x', { how: 'diff' }).how, 'diff'); assert.equal(O.open(file('amount'), 'x', { column: 'amount' }).column, 'amount');
  for (const [text, choice] of [[file('price')], [file('price').replace(/$/gm, ',5').replace(',5', ',volume')], [file('close'), { how: 'log' }], ['date,volume\nx,y\nz,w\n'], ['no table here'], ['name,side\na,buy\nb,sell\n'], ['']]) assert.deepEqual(O.open(text, 'x', choice), series(text, 'x', choice)); calmly(O);
});

const one = (more = {}) => ({ id: 's', arms: { instrument: { alive: 0, arrived: null } }, size: { early: 1, late: 1, arrived: null }, peaks: [{ phase: 0.5, iaaft: 0.5, block: 0.5 }], pulse: { pinned: { hands: [{ alive: false }] } }, short: { of: 384, refused: 384, ways: 3, answered: 3, before: 1 }, ...more }), lives = (x, raw = x) => one({ arms: { instrument: { alive: 1, arrived: raw } }, size: { early: 1, late: 1, arrived: x }, peaks: [{ phase: 0.5, iaaft: 0.5, block: 0.5 }, { phase: 0.01, iaaft: 0.01, block: 0.01 }], pulse: { pinned: { hands: [{ alive: false }, { alive: true }] } } });
const book = (series_) => T.rulings3({ alpha: 0.01, series: series_ }), only = (id, list) => book(list).find((r) => r.id === id);
test('the third rule book: six rulings, under the numbers they already have, and all predicted', () => {
  const rows = book([lives(1), lives(0.5, 0.2), lives(2), ...range(9, () => one())]); assert.deepEqual(rows.map((r) => [r.id, r.predicted, r.verdict, r.count, r.of, r.need]), [[6, 'MEASURED', 'MEASURED', 3, 3, 3], [13, 'MET', 'MET', 4608, 4608, 4608], [1, 'MEASURED', 'MEASURED', 3, 12, 3], [2, 'MEASURED', 'MEASURED', 3, 12, 3], [3, 'MEASURED', 'MEASURED', 3, 12, 3], [14, 'MEASURED', 'MEASURED', 3, 12, 3]]);
  assert.ok(rows.every((r) => r.says.length > 10)); assert.deepEqual(rows[0].detail, { unpaired: 9, least: 0.5, most: 2, before: 2 }); assert.deepEqual(rows[1].detail, { of: 4608, refused: 4608, ways: 36, answered: 36, before: 12 }); assert.deepEqual(rows[2].detail, {});
});
test('six again: every series where a cycle lives, three at least, a third to three times', () => {
  const six = (...x) => only(6, [...x.map((v) => lives(v)), ...range(12 - x.length, () => one())]).verdict; assert.equal(six(1 / 3, 1, 3), 'MEASURED'); assert.equal(six(0.333, 1, 3), 'VOID'); assert.equal(six(1 / 3, 1, 3.001), 'VOID'); assert.equal(six(1, 1), 'VOID', 'two are too few'); assert.equal(six(1, 1, 1, 1, 0.2), 'VOID'); assert.equal(only(6, [lives(1), lives(1), lives(1), lives(-1)]).count, 3);
});
test('thirteen again: every length refused every way, and every way answered one move later', () => {
  const thirteen = (short) => only(13, [one({ short }), ...range(3, () => one())]).verdict; assert.equal(thirteen({ of: 384, refused: 384, ways: 3, answered: 3 }), 'MET'); assert.equal(thirteen({ of: 384, refused: 383, ways: 3, answered: 3 }), 'NOT MET'); assert.equal(thirteen({ of: 384, refused: 384, ways: 3, answered: 2 }), 'NOT MET'); assert.equal(only(13, []).verdict, 'NOT MET', 'nothing tried is nothing met');
  assert.equal(only(13, [one({ short: { of: 1, refused: 1, ways: 1, answered: 1 } })]).verdict, 'MET');
});
test('one, two, three and fourteen again: three of twelve, each kind of copy on its own', () => {
  const p = (phase, iaaft, block) => one({ peaks: [{ phase, iaaft, block }] }), list = [p(0.01, 0.5, 0.5), p(0.01, 0.01, 0.5), p(0.01, 0.01, 0.0101), p(0.5, 0.01, 0.01), ...range(8, () => one())]; assert.deepEqual(book(list).map((r) => [r.id, r.count, r.verdict]), [[6, 0, 'VOID'], [13, 4608, 'MET'], [1, 3, 'MEASURED'], [2, 3, 'MEASURED'], [3, 1, 'VOID'], [14, 0, 'VOID']]);
  calmly(T);
});
