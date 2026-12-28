// the verifier as a stranger runs it: one file, in a folder of its own, against receipts it should take and receipts it should not
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { reading, whole, sha } from '../scripts/reading.mjs';
import { series } from '../src/series.mjs';
import { begin } from '../src/instrument.mjs';
import { scramble } from '../src/control.mjs';
import { ofSeries, ofFiling, seal, sign, signer } from '../src/receipt.mjs';
import { items, evidence, html } from '../src/filing.mjs';
import { reopen } from '../src/export.mjs';
import { RULES } from '../src/rules.mjs';
import { excel, word } from '../src/drop.mjs';
import * as KIT from './kit.mjs';

const dir = mkdtempSync(join(tmpdir(), 'sieve-')), seed = new Uint8Array(32).fill(7), rule = { ...RULES, cap: 128, draws: 199 }, at = (f) => join(dir, f);
copyFileSync('verify.mjs', at('verify.mjs'));
const put = (f, r) => writeFileSync(at(f), typeof r === 'string' ? r : JSON.stringify(r)), run = (...args) => { const r = spawnSync(process.execPath, ['verify.mjs', ...args], { cwd: dir, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
const file = 'data/series/us-payrolls.csv', bytes = new Uint8Array(readFileSync(file)), made = reading(bytes, 'us-payrolls', rule), good = sign(made.receipt, seed);
copyFileSync(file, at('data.csv')); put('good.json', good);
test.after(() => rmSync(dir, { recursive: true, force: true }));

test('it takes a good receipt, and repeats the whole reading from the data', () => {
  const alone = run('good.json'), both = run('good.json', 'data.csv');
  assert.equal(alone.code, 0, alone.out); assert.match(alone.out, /VALID\. The verdict is/); assert.equal(both.code, 0, both.out); assert.match(both.out, /made again from the data, has the same hash: [0-9a-f]{16}/);
});
test('it rejects a digit changed anywhere, another file, and another signer', () => {
  const text = JSON.stringify(good), digit = (i) => text.slice(0, i) + ((Number(text[i]) + 1) % 10) + text.slice(i + 1);
  for (const key of ['"sigma":0', '"carried":', '"tallest":[', '"moves":', '"receiptHash":"', '"value":"']) { const from = text.indexOf(key) + key.length, i = from + text.slice(from).search(/\d/); put('bad.json', digit(i)); const r = run('bad.json'); assert.equal(r.code, 1, `${key}: ${r.out}`); assert.match(r.out, /REJECTED/); }
  writeFileSync(at('other.csv'), Buffer.concat([readFileSync(file), Buffer.from('\n')])); assert.equal(run('good.json', 'other.csv').code, 1);
  assert.equal(run('good.json', '--signer', signer(good)).code, 0); assert.equal(run('good.json', '--signer', '0123456789abcdef').code, 1);
  put('junk.json', 'not json'); assert.equal(run('junk.json').code, 1); put('junk.json', '{}'); assert.equal(run('junk.json').code, 1); put('junk.json', 'null'); assert.equal(run('junk.json').code, 1); assert.equal(run().code, 2);
});
test('it repeats a shuffled reading, a refusal and a filing', () => {
  const s = series(new TextDecoder().decode(bytes), 'us-payrolls'), noisy = { ...s, ...scramble(s, 'shuffle', 3, rule) }, job = begin(noisy, rule), about = { name: 'us-payrolls.csv', bytes: bytes.length, sha256: sha(bytes) };
  put('noise.json', sign(seal(ofSeries({ ...about, moves: 'log', shuffled: 3 }, noisy, job, whole(job, rule), rule)), seed)); const a = run('noise.json', 'data.csv'); assert.equal(a.code, 0, a.out);
  const few = new TextEncoder().encode(new TextDecoder().decode(bytes).split('\n').slice(0, 60).join('\n')), little = series(new TextDecoder().decode(few), 'few'), no = begin(little, rule); writeFileSync(at('few.csv'), few);
  put('few.json', sign(seal(ofSeries({ name: 'few.csv', bytes: few.length, sha256: sha(few) }, little, no, null, rule)), seed)); const b = run('few.json', 'few.csv'); assert.equal(b.code, 0, b.out); assert.match(b.out, /refused: TOO SHORT/);
  const web = '<p>Statements of Income</p><p>2025 2024</p><p>Total revenue 120 100</p><p>Net income 30 20</p><p>Statements of Cash Flows</p><p>2025 2024</p><p>Net cash provided by operating activities 50 40</p><p>Balance Sheets</p><p>2025 2024</p><p>Total liabilities 70 90</p>', raw = new TextEncoder().encode(web), doc = [{ n: 1, state: 'text', lines: html(web) }]; writeFileSync(at('f.html'), raw);
  put('filing.json', sign(seal(ofFiling({ name: 'f.html', bytes: raw.length, sha256: sha(raw) }, doc, evidence(items(doc)), rule)), seed)); const c = run('filing.json', 'f.html'); assert.equal(c.code, 0, c.out); assert.match(c.out, /VALID\. The verdict is RISING/);
});
test('it repeats a reading made from an Excel sheet and one made from a Word filing', async () => {
  const day = (i) => 45292 + i, wave = Array.from({ length: 200 }, (_, i) => [day(i), (50 + 4 * Math.sin((2 * Math.PI * i) / 16) + Math.sin(i * i)).toFixed(3)]), xl = new Uint8Array(KIT.excel(wave)), table = series((await excel(xl)).text, 'x.xlsx'), job = begin(table, rule);
  writeFileSync(at('x.xlsx'), xl); put('x.json', sign(seal(ofSeries({ name: 'x.xlsx', bytes: xl.length, sha256: sha(xl) }, table, job, whole(job, rule), rule)), seed)); const a = run('x.json', 'x.xlsx'); assert.equal(a.code, 0, a.out); assert.match(a.out, /same hash/);
  const doc = new Uint8Array(KIT.word(KIT.ACCOUNTS)), lines = (await word(doc)).pages; writeFileSync(at('w.docx'), doc);
  put('w.json', sign(seal(ofFiling({ name: 'w.docx', bytes: doc.length, sha256: sha(doc) }, lines, evidence(items(lines)), rule)), seed)); const b = run('w.json', 'w.docx'); assert.equal(b.code, 0, b.out); assert.match(b.out, /same hash/); assert.match(b.out, /VALID\. The verdict is RISING/);
});
test('it takes the reading this page shipped with', () => {
  put('ship.json', reopen(new Uint8Array(readFileSync('data/example/gb-power.sieve'))).receipt); const r = run('ship.json'); assert.equal(r.code, 0, r.out); assert.match(r.out, /gb-power\.csv/);
});
