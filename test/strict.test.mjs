// strict.mjs: nothing in a receipt goes unread, the gap the sealed run found is closed, and the sealed verifier still decides first
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { strict } from '../src/strict.mjs';
import { verify, seal, sign, signer, ofFiling } from '../src/receipt.mjs';
import { sign as sign2, verify as verify2 } from '../src/receipt2.mjs';
import { items, evidence } from '../src/filing.mjs';
import { reopen } from '../src/export.mjs';
import { RULES } from '../src/rules.mjs';
import { calmly, ACCOUNTS } from './kit.mjs';

const pages = [{ n: 1, state: 'text', lines: ACCOUNTS.map((l) => (typeof l === 'string' ? l : l.join(' ').trim())) }];
const good = sign(seal(ofFiling({ name: 'a "quoted" \\ name.docx', bytes: 9, sha256: 'ab' }, pages, evidence(items(pages)), RULES)), new Uint8Array(32).fill(7)), text = JSON.stringify(good);
const touch = (f) => { const r = JSON.parse(text); f(r); return JSON.stringify(r); };

test('strict: a good receipt is taken however it is spaced, and every check is named', () => {
  for (const t of [text, JSON.stringify(good, null, 1) + '\n', JSON.stringify(good, null, '\t'), `  ${text}\r\n`]) {
    const v = strict(t); assert.deepEqual([v.valid, v.why, v.signer], [true, null, signer(good)]); assert.deepEqual(v.receipt, JSON.parse(text));
    assert.deepEqual(v.checks.map((c) => [c.name, c.ok, c.why]), ['form', 'derivation hash', 'receipt hash', 'signature', 'derivation', 'signature label', 'written once'].map((n) => [n, true, null]));
  }
  assert.equal(strict(text, { signer: signer(good) }).valid, true); assert.match(strict(text, { signer: '0000000000000000' }).why, /^signer: /);
});

test('strict: the gap the sealed run found is closed, digit by digit and note by note', () => {
  const at = [...text.matchAll(/\d/g)].map((m) => m.index).filter((i) => i > text.indexOf('ML-DSA-') && i < text.indexOf('"key"')); assert.equal(at.length, 2);
  for (const i of at) for (let d = 0; d < 10; d++) { if (String(d) === text[i]) continue; const t = text.slice(0, i) + d + text.slice(i + 1); assert.equal(verify(JSON.parse(t)).valid, true, 'the sealed verifier lets it through'); assert.match(strict(t).why, /^signature label: /); }
  assert.match(strict(touch((r) => { r.signature.note = 'approved'; })).why, /^signature label: /); assert.match(strict(touch((r) => { delete r.signature.by; })).why, /^signature label: /); assert.match(strict(touch((r) => { r.signature = { ...r.signature, by: 'RSA' }; })).why, /^signature label: /);
});

test('strict: a file says each thing once, and one way', () => {
  const twice = text.replace('"readers":', '"readers":{"macro":[9,0]},"readers":'), spelled = text.replace('"count":1', '"count":1.0'), escaped = text.replace('"kind"', '"\\u006bind"');
  for (const t of [twice, spelled, escaped]) { assert.notEqual(t, text); assert.equal(verify(JSON.parse(t)).valid, true, 'the sealed verifier sees the last of the two'); const v = strict(t); assert.equal(v.valid, false); assert.match(v.why, /^written once: /); assert.equal(v.checks.at(-1).ok, false); }
  assert.match(strict(text.replace('quoted', 'quo  ted')).why, /hash/, 'white space inside a name is part of the name');
});

test('strict: what the sealed verifier refuses is refused for the same reason, before anything else is asked', () => {
  for (const f of [(r) => { r.lines[0].now += 1; }, (r) => { r.gate.last.verdict = 'OPEN'; }, (r) => { r.signature.value = `00${r.signature.value.slice(2)}`; }, (r) => { r.v = 'x'; }, (r) => { delete r.signature; }, (r) => { r.lines[0].now += 1; r.signature.by = 'x'; }]) {
    const t = touch(f), v = strict(t), sealed = verify(JSON.parse(t)); assert.equal(sealed.valid, false); assert.deepEqual([v.valid, v.why, v.signer, v.checks], [false, sealed.why, sealed.signer, sealed.checks]);
  }
  for (const t of ['', 'x', '{}', '[]', 'null', '5', undefined, null, {}, 7]) { const v = strict(t); assert.equal(v.valid, false); assert.equal(v.why, 'form: this is not an alpha-sieve receipt'); assert.equal(v.signer, null); }
  calmly({ strict }, [text]);
});

test('strict: round two’s receipt goes to round two’s verifier, and then its size must follow from its own two usual moves', () => {
  const key = new Uint8Array(32).fill(7), body = { v: 'alpha-sieve/2', kind: 'series', refused: { word: 'TOO SHORT' }, forward: { arrived: 0.5 } }, paper = (more) => JSON.stringify(sign2(seal({ ...body, ...more }), key)), names = (v) => v.checks.map((c) => c.name);
  for (const more of [{}, { size: { early: 2, late: 1, arrived: 1 } }]) { const v = strict(paper(more)); assert.deepEqual([v.valid, v.why, v.signer, names(v)], [true, null, signer(good), ['form', 'written once', 'hashes', 'signature', 'derivation', 'size']]); }
  const off = paper({ size: { early: 2, late: 1, arrived: 1.1 } }), v = strict(off); assert.equal(verify2(off).valid, true, 'signed by its own maker, and still wrong'); assert.deepEqual([v.valid, v.why, v.checks.at(-1)], [false, 'size: how much arrived is not what the two usual moves make it', { name: 'size', ok: false, why: 'how much arrived is not what the two usual moves make it' }]);
  const cut = paper({}).replace('0.5', '0.6'), w = strict(cut); assert.match(w.why, /^hashes: /); assert.deepEqual(names(w), ['form', 'written once', 'hashes'], 'what the sealed verifier refuses is asked nothing more');
});

test('strict: the replay asks it too, and the reading this page shipped with passes', { skip: !existsSync('data/example/gb-power.sieve') }, () => {
  const r = reopen(new Uint8Array(readFileSync('data/example/gb-power.sieve'))).receipt; assert.equal(strict(JSON.stringify(r)).valid, true);
});
