// instrument.test.mjs — the whole reading, and the receipt it leaves behind
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../src/instrument.mjs';
import * as R from '../src/receipt.mjs';
import { kinds, copier, walk } from '../src/nulls.mjs';
import { crowd } from '../src/trial.mjs';
import { moves } from '../src/moves.mjs';
import { peaks } from '../src/spectrum.mjs';
import { decide } from '../src/gate.mjs';
import { items, evidence } from '../src/filing.mjs';
import { RULES } from '../src/rules.mjs';
import { calmly, near, nearAll, range, tone } from './kit.mjs';

const rule = { ...RULES, copies: 4, draws: 119, first: 59, rounds: 2, sigmas: [0.6, 1.2], peaks: 5 }, noise = (n, key) => Array.from(walk(n, 1, key, 0)), H = 3600000;
const made = (v, more = {}) => ({ column: 'close', dates: 'year, month, day', rows: v.length, skipped: 0, bar: null, ms: v.map((_, i) => Date.UTC(2024, 0, 1) + i * H), values: v, volume: v.map((_, i) => 1 + (i % 3)), side: null, how: 'asis', ...more });
const wave = made(tone(300, 11, 2).map((x, i) => 5 + x + noise(300, 3)[i])), { job, result } = I.read(wave, rule), hiss = I.read(made(noise(300, 3)), rule);

test('begin: two windows, the later one strictly after the wall, each about its own middle', () => {
  assert.deepEqual([job.size, job.parts, job.unit, job.step, job.how, job.x.length], [148, 4, 'hour', 1, 'asis', 296]);
  assert.equal(job.at[0], 4); assert.ok(job.early.x.every((x) => x < 0) && job.late.x[0] === 0 && job.late.x[147] === 147, 'the wall is where time is nought');
  for (const w of [job.early, job.late]) near(w.v.reduce((s, x) => s + x, 0), 0, 1e-9); near(job.v[0], wave.values[4], 1e-12);
  assert.deepEqual(job.volume, range(296, (i) => 1 + ((i + 4) % 3))); assert.equal(job.side, null); assert.deepEqual(I.begin({ ...wave, volume: null, side: wave.values.map(Math.sign) }, rule).side, range(296, (i) => Math.sign(wave.values[i + 4])));
  assert.ok(rule.sigmas.includes(job.dial.sigma)); near(job.found[0].period, 11, 0.1); assert.deepEqual(job.found, peaks(job.first, rule)); assert.equal(job.carried.length, job.found.length); assert.ok(job.later[0] > 20 && job.carried[0] > 20);
});
test('begin: too short, or nothing moving, is refused with what it has and what it needs', () => {
  assert.deepEqual(I.begin(made(noise(127, 1)), rule), { refused: 'TOO SHORT', why: 'the dial needs a window to choose in and a later one to report in, of at least 64 moves each', have: 127, need: 128 });
  assert.equal(I.begin(made(noise(128, 1)), rule).refused, undefined);
  for (const v of [range(300, () => 5), range(300, () => 0.1), range(300, (i) => (i < 152 ? 5 : noise(300, 1)[i])), range(300, (i) => (i < 152 ? noise(300, 1)[i] : 5))]) assert.deepEqual([I.begin(made(v), rule).refused, I.begin(made(v), rule).have], ['FLAT', 300]);
  assert.deepEqual(I.read(made([1, 2]), rule), { job: I.begin(made([1, 2]), rule), result: null });
});
test('the trial: a real wave lives, noise does not, and the hardest version of a null is the one that counts', () => {
  const [top] = result.peaks; assert.equal(top.alive, true); assert.ok(result.alive >= 1 && result.alive === result.peaks.filter((p) => p.alive).length); assert.equal(hiss.result.alive, 0); assert.equal(hiss.result.arrived, null); assert.equal(hiss.result.foretold, 0);
  assert.deepEqual(Object.keys(result.crowds), kinds(148)); assert.ok(result.arrived > 0.7 && result.arrived < 1.3 && result.foretold > 0.4);
  const p = { u: 1, period: 6, early: 9, later: 9, carried: 10 }, c = (tall) => ({ usual: [1], tallest: range(199, (i) => (i < tall ? 11 : 1)) });
  const [j] = I.judge([p], { phase: c(0), iaaft: c(0), 'block 3': c(5), 'block 9': c(1) }, 0.01); assert.equal(j.trial.block.name, 'block 3'); assert.equal(j.trial.phase.p, 0.005); assert.equal(j.alive, false);
  assert.equal(I.judge([p], { phase: c(1), iaaft: c(1), 'block 3': c(1), 'block 9': c(1) }, 0.01)[0].alive, true, 'level with the bar lives'); assert.equal(I.judge([p], { phase: c(1), iaaft: c(1), 'block 3': c(1), 'block 9': c(1) }, 0.01)[0].trial.block.name, 'block 3', 'a tie names the first');
  for (const bad of ['phase', 'iaaft', 'block 3']) assert.equal(I.judge([p], { phase: c(0), iaaft: c(0), 'block 3': c(0), [bad]: c(5) }, 0.01)[0].alive, false);
});
test('sheets can be made in pieces, by anyone, and give the one answer', () => {
  const cut = (name) => I.sheet(job, name, 0, 50, rule).concat(I.sheet(job, name, 50, 119, rule)), sheets = Object.fromEntries(kinds(148).map((name) => [name, cut(name)]));
  assert.deepEqual(I.end(job, sheets, rule), result); const copy = copier(job.late.v, 4, rule.seed, rule.rounds)('phase', 7);
  nearAll(I.sheet(job, 'phase', 7, 8, rule)[0], I.carryOver(job.early, { x: job.late.x, v: copy }, 1, job.dial.sigma, job.found.map((p) => p.u), rule).carried.map((c, k) => (c * I.carryOver(job.early, { x: job.late.x, v: copy }, 1, job.dial.sigma, job.found.map((p) => p.u), rule).levels[k]) / job.levels[k]), 1e-9);
  const quick = I.quick(job, { ...rule, hint: 1 }); assert.deepEqual(quick, result.peaks.map((p) => p.alive)); assert.deepEqual(I.quick(hiss.job, rule), hiss.job.found.map(() => false));
  assert.equal(I.quick(job, { ...rule, draws: 99, hint: 1 })[0], true, 'one in a hundred is on the bar, and lives'); assert.deepEqual(I.quick(job, { ...rule, hint: 0 }), job.found.map(() => false), 'as many as the hint is already too many');
  assert.deepEqual(I.trials(job, result.crowds, rule), result.peaks); assert.equal(result.strip.length, 148); assert.deepEqual(result.strip[9], decide(Object.fromEntries(Object.entries(result.evidence).map(([k, v]) => [k, v[9]]))).verdict);
  const other = I.aim(job, 0.6, job.found.slice(0, 1), rule); assert.equal(other.carried.length, 1); assert.equal(other.found.length, 1);
  calmly(I);
});

const key = new Uint8Array(32).fill(7), file = { name: 'x.csv', bytes: 9, sha256: 'ab' }, body = R.ofSeries(file, wave, job, result, rule), sealed = R.seal(body), signed = R.sign(sealed, key);
const pages = [{ n: 1, state: 'text', lines: ['STATEMENTS OF OPERATIONS', '2024 2023', 'Total revenues 5 4', 'STATEMENTS OF CASH FLOWS', '2024 2023', 'Net cash provided by operating activities 3 4'] }, { n: 2, state: 'scan', lines: [] }], filing = R.sign(R.seal(R.ofFiling(file, pages, evidence(items(pages)), rule)), key);
test('letters and stamps: a bar\'s evidence in one character, a time without needless noughts', () => {
  for (const e of [[0, 0], [1, 1], ...range(8, (i) => [i + 1, 0]), ...range(8, (i) => [0, i + 1])]) assert.deepEqual(R.unletter(R.letter(e)), e);
  assert.deepEqual(['A', 'H', 'a', 'h', '.', '=', '?'].map(R.unletter), [[1, 0], [8, 0], [0, 1], [0, 8], [0, 0], [1, 1], null]);
  assert.deepEqual([null, Date.UTC(2024, 0, 2), Date.UTC(2024, 0, 2, 3, 4, 5), Date.UTC(2024, 0, 2, 3, 4, 5, 60)].map(R.stamp), [null, '2024-01-02', '2024-01-02T03:04:05Z', '2024-01-02T03:04:05.060Z']);
});
test('the body: the dial, both windows, every peak, every copy, every reader, the gate', () => {
  assert.deepEqual(body.windows, { moves: 148, segments: 4, validation: ['2024-01-01T04:00:00Z', '2024-01-07T07:00:00Z'], test: ['2024-01-07T08:00:00Z', '2024-01-13T11:00:00Z'] });
  assert.equal(body.peaks.length, result.peaks.length); assert.equal(body.gate.strip.length, 148); assert.equal(Object.values(body.gate.counts).reduce((s, x) => s + x, 0), 148); assert.deepEqual(Object.keys(body.gate.counts), ['RISING', 'FALLING', 'OPEN', 'NO READ']);
  assert.equal(body.nulls.phase.tallest.length, 119); assert.equal(body.forward.alive, result.alive); assert.deepEqual(R.ofSeries(file, wave, hiss.job, hiss.result, rule).forward, { alive: 0, foretold: 0, arrived: null });
  const undated = R.ofSeries(file, { ...wave, ms: wave.ms.map(() => null) }, job, result, rule); assert.deepEqual(undated.windows.test, [153, 300]);
  const short = made([1, 2]), no = R.sign(R.seal(R.ofSeries(file, short, I.read(short, rule).job, null, rule)), key); assert.deepEqual(no.refused, { word: 'TOO SHORT', why: 'the dial needs a window to choose in and a later one to report in, of at least 64 moves each', have: 2, need: 128 }); assert.equal(R.verify(no).valid, true);
});
test('told: a pair that cancelled says what space the first of it destroys', () => {
  const t = R.told({ macro: [3, 0], flow: [0, 2], risk: [0, 0] }); assert.equal(t.verdict, 'NO READ'); assert.deepEqual(t.pairs.map((p) => [p.why, p.space ? p.space.length : 0]), [['opposed', 4], ['empty', 0], ['empty', 0]]);
});
test('a receipt verifies, says whose it is, and is the same receipt every time', () => {
  const v = R.verify(signed, { signer: R.signer(signed) }); assert.deepEqual(v, { valid: true, why: null, signer: R.signer(signed), checks: ['form', 'derivation hash', 'receipt hash', 'signature', 'signer', 'derivation'].map((name) => ({ name, ok: true, why: null })) });
  assert.match(R.signer(signed), /^[0-9a-f]{16}$/); assert.equal(R.signer(sealed), null); assert.deepEqual(R.sign(R.seal(R.ofSeries(file, wave, ...Object.values(I.read(wave, rule)), rule)), key), signed);
  assert.equal(R.verify(signed, { signer: '0000000000000000' }).why, `signer: signed by ${R.signer(signed)}, not by 0000000000000000`);
  const w = R.verify(filing); assert.equal(w.valid, true); assert.deepEqual([filing.pages, filing.readers, filing.gate.last.verdict], [{ count: 2, unread: [{ page: 2, state: 'scan' }] }, { macro: [1, 0], flow: [0, 1], risk: [0, 0] }, 'NO READ']);
  const b = R.bar(signed, 9); assert.deepEqual(b.evidence, Object.fromEntries(Object.entries(result.evidence).map(([k, e]) => [k, R.unletter(R.letter(e[9]))]))); assert.equal(b.hash, R.bar(signed, 9).hash); assert.notEqual(b.hash, R.bar(signed, 10).hash);
});
test('a receipt whose numbers were touched is refused, and so is one touched and sealed again', () => {
  const plain = (r) => JSON.parse(JSON.stringify(r)), touch = (f, r = signed) => { const c = plain(r); f(c); return c; }, why = (r) => R.verify(r).why;
  assert.match(why(touch((r) => { r.dial.rows[0].auc += 1e-6; })), /^derivation hash: something the reading/); assert.match(why(touch((r) => { r.peaks[0].carried += 1e-4; })), /^receipt hash: /); assert.match(why(touch((r) => { r.signature.value = '00' + r.signature.value.slice(2); })), /^signature: /);
  assert.match(why(touch((r) => { r.signature.value += 'z'; })), /^signature: /); assert.match(why(touch((r) => { r.signature.key = r.signature.key.toUpperCase(); })), /^signature: /); assert.match(why(sealed), /^signature: it cannot be read/);
  // the forger who seals it again, with a key of their own, still has to make the arithmetic follow
  const forge = (f, r = signed) => { const { derivationHash, receiptHash, signature, ...rest } = touch(f, r); return why(R.sign(R.seal(rest), new Uint8Array(32).fill(9))); };
  const cases = [
    [(r) => { r.dial.sigma = r.dial.sigma === 0.6 ? 1.2 : 0.6; }, 'the dial is not the setting its own table picks'], [(r) => { r.peaks[0].period += 1; }, 'a period does not match its frequency'],
    [(r) => { r.nulls.phase.tallest.pop(); }, 'a null has the wrong number of copies'], [(r) => { r.nulls.iaaft.tallest.fill(1e9); }, 'a peak does not get this trial from these copies'], [(r) => { r.peaks[0].alive = !r.peaks[0].alive; }, 'a peak does not get this trial from these copies'],
    [(r) => { r.forward.alive += 1; }, 'the count of surviving peaks is wrong'], [(r) => { for (const k of Object.keys(r.readers)) r.readers[k] += '='; }, 'a reader is missing bars'], [(r) => { r.gate.strip = r.gate.strip.replace('N', 'R'); }, 'the verdicts do not follow from the readers'],
    [(r) => { r.gate.counts.RISING += 1; }, 'the verdicts do not follow from the readers'], [(r) => { r.gate.last.verdict = 'RISING?'; }, 'the last bar does not follow from the readers'],
  ];
  assert.ok(signed.gate.strip.includes('N')); assert.deepEqual(R.derive(plain(signed)), []);
  for (const [f, text] of cases) { assert.ok(R.derive(touch(f)).includes(text), text); assert.match(forge(f), /^derivation: /, text); }
  assert.equal(forge((r) => { r.readers.flow = [1, 0]; }, filing), 'derivation: the flow reader does not count what its lines say'); assert.equal(forge((r) => { r.lines[0].way = -1; }, filing), 'derivation: the macro reader does not count what its lines say'); assert.equal(forge((r) => { r.gate.last.verdict = 'RISING'; }, filing), 'derivation: the gate does not follow from the readers');
  assert.match(why({ ...signed, v: 'x' }), /^form: /); assert.match(why({ ...signed, kind: 'x' }), /^form: /);
  for (const bad of [null, undefined, 5, 'x', [], {}]) { const v = R.verify(bad); assert.equal(v.valid, false); assert.equal(v.signer, null); assert.equal(v.why, 'form: this is not an alpha-sieve receipt'); }
  calmly(R, ['sign']); assert.equal(R.sign(null, null), null);
});
test('one altered digit anywhere is refused', () => {
  const text = JSON.stringify(filing), at = range(text.length).filter((i) => /\d/.test(text[i])).filter((_, i) => i % 71 === 0);
  for (const i of at) assert.equal(R.verify(JSON.parse(text.slice(0, i) + ((Number(text[i]) + 1) % 10 || 1) + text.slice(i + 1))).valid, false, text.slice(i - 20, i + 20));
  assert.ok(at.length > 60); assert.equal(moves(wave.values, 'asis').v.length, 300); assert.deepEqual(crowd([[1]]), { usual: [1], tallest: [1] });
});
