// receipt2.test.mjs — round two's receipt: nothing in the file that nobody signed, and nothing that nobody looked at
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/receipt2.mjs';
import * as R from '../src/receipt.mjs';
import { strict } from '../src/strict.mjs';
import { read } from '../src/instrument.mjs';
import { open, sheet, close } from '../src/pulse.mjs';
import { beat } from '../src/storm.mjs';
import { kinds } from '../src/nulls.mjs';
import { items, evidence } from '../src/filing.mjs';
import { ML_DSA_44 } from '../vendor/ai-sovereign-identity/mldsa44.mjs';
import { RULES2 } from '../src/rules2.mjs';
import { calmly, range, ACCOUNTS } from './kit.mjs';

const rule = { ...RULES2, copies: 2, rounds: 2, sigmas: [0.6], peaks: 2, draws: 19, beats: 119 }, series = { column: 'close', dates: 'year, month, day', skipped: 0, bar: null, ...beat(530, 0.25, 1, rule) }; series.rows = series.values.length;
const { job, result } = read(series, rule), P = open(series, job, rule), done = close(P, Object.fromEntries(kinds(job.size).map((k) => [k, sheet(P, k, 0, rule.beats, rule)])), rule), file = { name: 'a "b" \\ c.csv', bytes: 9, sha256: 'ab' }, first = R.ofSeries(file, series, job, result, rule);
const key = new Uint8Array(32).fill(7), body = T.second(first, P, done), good = T.sign(R.seal(body), key), text = JSON.stringify(good), touch = (f) => { const r = JSON.parse(text); f(r); return r; }, why = (r) => T.verify(JSON.stringify(r)).why;
const pages = [{ n: 1, state: 'text', lines: ACCOUNTS.map((l) => (typeof l === 'string' ? l : l.join(' ').trim())) }], filing = T.sign(R.seal(T.second(R.ofFiling(file, pages, evidence(items(pages)), rule))), key), CHECKS = ['form', 'written once', 'hashes', 'signature', 'derivation'];
const forge = (f) => { const { derivationHash, receiptHash, signature, ...rest } = touch(f); return why(T.sign(R.seal(rest), new Uint8Array(32).fill(9))); };

test('the body: everything round one’s held, and the pulse', () => {
  assert.equal(body.v, 'alpha-sieve/2'); const { pulse, v, ...rest } = body, { v: old, ...was } = first; assert.deepEqual(rest, was); assert.notEqual(old, v); assert.deepEqual(Object.keys(pulse), ['pin', 'none', 'tried', 'own', 'clocks', 'hands', 'nulls', 'alive', 'share']);
  assert.deepEqual([pulse.pin, pulse.alive, pulse.share, pulse.hands.map((h) => h.alive)], [P.chosen.pin, 1, done.share, [true, false]]); assert.ok([pulse.clocks, pulse.own].every((c) => Object.keys(c).join() === 'early,late,apart' && Object.values(c).every((x) => x > 0 && Number(x.toPrecision(6)) === x))); assert.equal(pulse.hands[0].shape.length, 7); assert.equal('pulse' in T.second(first, null, null), false);
  const bare = open(series, job, rule, null); assert.equal(T.second(first, bare, close(bare, Object.fromEntries(kinds(job.size).map((k) => [k, sheet(bare, k, 0, 9, rule)])), rule)).pulse.clocks, null);
});
test('a receipt verifies however it is spaced, says whose it is, and is the same receipt every time', () => {
  for (const [r, t] of [[good, text], [good, JSON.stringify(good, null, 1) + '\n'], [good, JSON.stringify(good, null, '\t')], [filing, JSON.stringify(filing)]]) for (const [v, all] of [[T.verify(t), CHECKS], [strict(t), [...CHECKS, 'size']]]) assert.deepEqual([v.valid, v.why, v.signer, v.checks], [true, null, R.signer(r), all.map((name) => ({ name, ok: true, why: null }))]);
  assert.deepEqual(T.sign(R.seal(body), key), good); assert.deepEqual(T.verify(text, { signer: R.signer(good) }).checks.map((c) => c.name), ['form', 'written once', 'hashes', 'signature', 'signer', 'derivation']); assert.equal(strict(text, { signer: '0000000000000000' }).why, `signer: signed by ${R.signer(good)}, not by 0000000000000000`);
  assert.equal(T.bare(' { "a b" : [ 1 , "\\" x" ] }\n'), '{"a b":[1,"\\" x"]}');
});
test('the gap round one’s sealed run found is not there: the label and the key are signed too', () => {
  const at = [...text.matchAll(/\d/g)].map((m) => m.index).filter((i) => i > text.indexOf('ML-DSA-') && i < text.indexOf('"key"')); assert.equal(at.length, 2);
  for (const i of at) for (const d of range(10)) if (String(d) !== text[i]) assert.match(T.verify(text.slice(0, i) + d + text.slice(i + 1)).why, /^signature: /);
  const made = ML_DSA_44.keygen(key), sign = (words, context) => Array.from(ML_DSA_44.sign(new TextEncoder().encode(words), made.secretKey, { context: new TextEncoder().encode(context), extraEntropy: false }), (b) => b.toString(16).padStart(2, '0')).join(''), over = (by, words, context = 'alpha-sieve/2') => why(touch((r) => { r.signature.by = by; r.signature.value = sign(words, context); }));
  const all = (by) => `receipt ${good.receiptHash} signed ${by} by ${good.signature.key}`; assert.equal(over('ML-DSA-44', all('ML-DSA-44')), null); assert.match(over('RSA', all('RSA')), /^signature: /, 'a label it does not know, truly signed, is refused'); assert.match(over('ML-DSA-44', all('RSA')), /^signature: /); assert.match(over('ML-DSA-44', good.receiptHash), /^signature: /); assert.match(over('ML-DSA-44', all('ML-DSA-44'), 'alpha-sieve/1'), /^signature: /);
  for (const f of [(r) => { r.signature.note = 'approved'; }, (r) => { delete r.signature.by; }, (r) => { r.signature.key = r.signature.key.toUpperCase(); }, (r) => { r.signature.value = r.signature.value.toUpperCase(); }, (r) => { r.signature.value += 'z'; }, (r) => { r.signature.value = `00${r.signature.value.slice(2)}`; }]) assert.match(why(touch(f)), /^signature: /);
  const { signature, ...unsigned } = good; assert.equal(why(unsigned), 'signature: it cannot be read');
});
test('what is changed, written twice, or not round two’s, is refused, and the first reason is the one given', () => {
  assert.match(why(touch((r) => { r.pulse.hands[0].carried += 1e-4; })), /^hashes: something in the receipt/); assert.match(why(touch((r) => { r.pulse.tried[0].spread += 1; })), /^hashes: /); assert.match(why(touch((r) => { r.derivationHash = `0${r.derivationHash.slice(1)}x`; })), /^hashes: /); assert.match(why(touch((r) => { r.receiptHash = 'x'; })), /^hashes: /);
  for (const t of [text.replace('"pulse":', '"pulse":{},"pulse":'), text.replace('"alive":1', '"alive":1.0'), text.replace('"kind"', '"\\u006bind"')]) { assert.notEqual(t, text); const v = T.verify(t); assert.match(v.why, /^written once: /); assert.deepEqual(v.checks.map((c) => c.ok), [true, false]); assert.equal(v.signer, R.signer(good)); }
  for (const t of [JSON.stringify(R.sign(R.seal(first), key)), JSON.stringify({ ...good, kind: 'x' }), '', 'x', '{}', '[]', 'null', '5', undefined, null, {}, 7]) { const v = T.verify(t); assert.deepEqual([v.valid, v.signer, v.checks.length], [false, null, 1]); assert.equal(v.why, 'form: this is not a receipt from round two of Alpha Sieve'); }
  assert.equal(strict(JSON.stringify(R.sign(R.seal(first), key))).valid, true, 'round one’s receipt still has round one’s verifier');
});
test('one altered character anywhere is refused', () => {
  const t = JSON.stringify(filing); for (const i of range(t.length).filter((i) => i % 97 === 0)) assert.equal(T.verify(t.slice(0, i) + (t[i] === '7' ? '1' : '7') + t.slice(i + 1)).valid, false, t.slice(i - 20, i + 20));
});
test('the forger who seals and signs it again still has to make the arithmetic of the pulse follow', () => {
  assert.deepEqual(T.derive(JSON.parse(text)), []); assert.deepEqual(T.derive(JSON.parse(JSON.stringify(filing))), []);
  const cases = [
    [(r) => { r.pulse.hands[1].shape.pop(); }, 'a hand of the calendar has the wrong number of places'], [(r) => { r.pulse.hands[0].later.push(1); }, 'a hand of the calendar has the wrong number of places'], [(r) => { r.pulse.nulls.phase.tallest.pop(); }, 'the calendar was tried against the wrong number of copies'],
    [(r) => { r.pulse.pin.W = 5; }, 'the pin is not the one its own table picks'], [(r) => { r.pulse.pin = null; }, 'the pin is not the one its own table picks'], [(r) => { r.pulse.tried[2].spread = 0; }, 'the pin is not the one its own table picks'],
    [(r) => { r.pulse.hands[1].alive = true; }, 'a hand of the calendar does not get this trial from these copies'], [(r) => { r.pulse.nulls.iaaft.tallest.fill(1e9); }, 'a hand of the calendar does not get this trial from these copies'],
    [(r) => { r.pulse.alive = 2; }, 'what the calendar foretells is not what its living hands add up to'], [(r) => { r.pulse.share *= 2; }, 'what the calendar foretells is not what its living hands add up to'], [(r) => { r.forward.alive += 1; }, 'the count of surviving peaks is wrong'],
  ];
  for (const [f, words] of cases) { assert.ok(T.derive(touch(f)).includes(words), words); assert.match(forge(f), /^derivation: /, words); }
  calmly(T, ['sign']); assert.equal(T.sign(null, null), null);
});
