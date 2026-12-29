// the verifier as a stranger runs it: one file, in a folder of its own, against receipts it should take and receipts it should not
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { reading, whole, sha } from '../scripts/reading.mjs';
import { series } from '../src/series.mjs';
import { begin } from '../src/instrument.mjs';
import { scramble } from '../src/control.mjs';
import { ofSeries, ofFiling, seal, sign, signer } from '../src/receipt.mjs';
import { items, evidence, html } from '../src/filing.mjs';
import * as accounts from '../src/accounts.mjs';
import { second, sign as sign2 } from '../src/receipt2.mjs';
import { filing } from '../page/reading.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';
import { reopen } from '../src/export.mjs';
import { RULES } from '../src/rules.mjs';
import { excel, word } from '../src/drop.mjs';
import { sound, taken } from '../src/printed.mjs';
import { open as laid } from '../src/apart.mjs';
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
test('it repeats a filing with the line reader it was made with', () => {
  const web = '<h1>Balance Sheet</h1><table><tr><td></td><td>5.4.26</td><td>5.4.25</td></tr><tr><td>Net liabilities</td><td><p>(</p><p>70</p><p>)</p></td><td>( 90 )</td></tr></table>', raw = new TextEncoder().encode(web), about = { name: 'uk.html', bytes: raw.length, sha256: sha(raw) }; writeFileSync(at('uk.html'), raw);
  const made = (r, rows, file) => sign(seal(ofFiling(file, [{ n: 1, state: 'text', lines: rows(web) }], r.evidence(r.items([{ n: 1, lines: rows(web) }])), rule)), seed), now = made(accounts, accounts.rows, { ...about, lineReader: 2 }), was = made({ items, evidence }, html, about);
  assert.deepEqual([now.lines.map((l) => [l.label, l.now, l.before]), was.lines], [[['Net liabilities', -70, -90]], []]);
  for (const r of [now, was]) { put('uk.json', r); const c = run('uk.json', 'uk.html'); assert.equal(c.code, 0, c.out); assert.match(c.out, /same hash/); }
  put('uk.json', made(accounts, accounts.rows, about)); assert.equal(run('uk.json', 'uk.html').code, 1, 'and not with the other');
});
test('it repeats a PDF with the line reader it was made with, and a page that runs off the paper is named in the receipt', () => {
  const raw = KIT.pdf([['Balance Sheet', '2026 2025', 'Total assets less current liabilities 900 800', 'Creditors: amounts falling due after more than one (500) (400)', 'year', 'Net assets 400 300'], ['Total liabilities 570,062 473,96', 'Stocks 38,751 36,02']]), about = { name: 'print.pdf', bytes: raw.length, sha256: sha(raw) }, pages = extract(raw).pages; writeFileSync(at('print.pdf'), raw);
  const now = filing({ kind: 'pdf', bytes: raw, file: about, rule, seed }).receipt, was = sign2(seal(second(ofFiling({ ...about, lineReader: 2 }, pages, accounts.evidence(accounts.items(pages)), rule))), seed), third = sign2(seal(second(ofFiling({ ...about, lineReader: 3 }, sound(pages), taken(pages), rule))), seed), read = (r) => r.lines.map((l) => [l.label, l.now, l.before]);
  assert.deepEqual([now.file.lineReader, read(now), now.pages.unread], [5, [['Creditors: amounts falling due after more than one year', -500, -400], ['Net assets', 400, 300]], [{ page: 2, state: 'cut off' }]]); assert.deepEqual(read(third), read(now)); assert.deepEqual([read(was), was.pages.unread], [[['Net assets', 400, 300]], []]);
  for (const r of [now, third, was]) { put('print.json', r); const c = run('print.json', 'print.pdf'); assert.equal(c.code, 0, c.out); assert.match(c.out, /same hash/); }
  for (const lineReader of [3, 5]) { put('print.json', sign2(seal(second(ofFiling({ ...about, lineReader }, pages, accounts.evidence(accounts.items(pages)), rule))), seed)); assert.equal(run('print.json', 'print.pdf').code, 1, 'and not with the other'); }
});
test('it repeats a set of accounts whose year was broken in two, and says so', () => {
  const page = (length) => `<h1>Income Statement</h1><table><tr><td></td><td>${length}</td><td>Year ended</td></tr><tr><td></td><td>2026</td><td>2025</td></tr><tr><td>Total revenues</td><td>70</td><td>60</td></tr><tr><td>Net income</td><td>7</td><td>6</td></tr></table><h1>Balance Sheet</h1><table><tr><td></td><td>2026</td><td>2025</td></tr><tr><td>Total liabilities</td><td>50</td><td>45</td></tr><tr><td>Net assets</td><td>40</td><td>35</td></tr></table>`;
  const read = (web) => { const raw = new TextEncoder().encode(web); writeFileSync(at('year.html'), raw); const { receipt } = filing({ kind: 'web', text: web, file: { name: 'year.html', bytes: raw.length, sha256: sha(raw) }, rule, seed }); put('year.json', receipt); const r = run('year.json', 'year.html'); assert.equal(r.code, 0, r.out); return receipt; };
  const half = read(page('Six months ended')), whole = read(page('Year ended')), of = (r) => [r.file.lineReader, r.file.broken, r.lines.map((l) => l.what)]; assert.deepEqual(of(half), [4, [6, 12], ['what is owed', 'what is owned outright']]); assert.deepEqual(of(whole), [4, undefined, ['what came in', 'what was left', 'what is owed', 'what is owned outright']]);
  const { broken: _, ...file } = half.file; put('year.json', sign2(seal({ ...half, file }), seed)); assert.equal(run('year.json', 'year.html').code, 1, 'a receipt that leaves it out is not this reading');
});
test('it repeats a reading of one series out of many, and the archive it came in will do', () => {
  const day = (i) => new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10), text = ['date,country,rate', ...['Austria', 'Belgium'].flatMap((c, k) => Array.from({ length: 200 }, (_, i) => `${day(i)},${c},${(50 + 4 * Math.sin((2 * Math.PI * i) / (16 + k)) + Math.sin(i * i)).toFixed(3)}`))].join('\n'), raw = new TextEncoder().encode(text);
  mkdirSync(at('many')); writeFileSync(at('many/rates.csv'), raw); writeFileSync(at('rates.zip'), KIT.zip({ 'in/rates.csv': text, 'about.txt': 'monthly rates of two countries', '__MACOSX/._rates.csv': 'x' })); writeFileSync(at('two.zip'), KIT.zip({ 'rates.csv': text, 'years.csv': 'year,v\n2001,1\n2002,5\n2003,7\n2004,9\n' })); writeFileSync(at('torn.zip'), readFileSync(at('rates.zip')).subarray(0, 900));
  const s = laid(text, 'rates.csv', { column: 'Belgium' }); assert.deepEqual([s.column, s.values.length, s.laid.way], ['Belgium', 200, 'apart']);
  const r = run('--read', 'many', 'rates.zip', '--column', 'Belgium', '--key', 'many.key', '--out', 'out-many'), receipts = readdirSync(at('out-many/receipts')).map((f) => JSON.parse(readFileSync(at(`out-many/receipts/${f}`), 'utf8'))); assert.equal(r.code, 0, r.out); assert.match(r.out, /2 of 2 read/); assert.match(r.out, /rates\.zip, rates\.csv: /);
  for (const x of receipts) assert.deepEqual([x.file.name, x.file.sha256, x.file.tableReader, x.series.column, x.series.rows], ['rates.csv', sha(raw), 2, 'Belgium', 200]); assert.equal(receipts[0].receiptHash, receipts[1].receiptHash, 'out of the archive or not');
  for (const data of ['many/rates.csv', 'rates.zip', 'two.zip']) { const c = run('out-many/receipts/1-rates.receipt.json', data); assert.equal(c.code, 0, `${data}: ${c.out}`); assert.match(c.out, /same hash/); } assert.equal(run('out-many/receipts/1-rates.receipt.json', 'torn.zip').code, 1);
  const { tableReader: _, ...file } = receipts[0].file; put('as-it-stood.json', sign2(seal({ ...receipts[0], file }), seed)); assert.equal(run('as-it-stood.json', 'many/rates.csv').code, 1, 'read as it stands it is another series');
  const all = run('--read', 'two.zip', 'torn.zip', '--key', 'many.key', '--out', 'out-two'); assert.equal(all.code, 1, all.out); assert.match(all.out, /2 of 3 read/); assert.match(all.out, /torn\.zip: not read, /);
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
test('it reads a folder as the page does: the sealed run’s own receipt, one table of every file, and nothing written over', () => {
  mkdirSync(at('in/deep'), { recursive: true }); copyFileSync('data/series/pnc-deposits.csv', at('in/pnc-deposits.csv')); copyFileSync('data/filings/fdic-2024.pdf', at('in/deep/fdic-2024.pdf')); put('in/junk.txt', 'hello'); put('in/.hidden', 'x'); put('in/short.csv', 'date,price\n2024-01-01,5\n2024-01-02,6\n');
  put('in/small.html', '<html><body><p>Balance sheet as at 31 March 2026</p><table><tr><td></td><td>2026</td><td>2025</td></tr><tr><td>Total liabilities</td><td>( 1,200 )</td><td>( 1,000 )</td></tr><tr><td>Net assets</td><td>5,000</td><td>4,000</td></tr></table>');
  const r = run('--read', 'in', '--out', 'got', '--key', 'my.key'), key = readFileSync(at('my.key'), 'utf8').trim(), receipt = (f) => JSON.parse(readFileSync(at(`got/receipts/${f}.receipt.json`), 'utf8')), rows = readFileSync(at('got/summary.csv'), 'utf8').trim().split('\n');
  assert.equal(r.code, 1, r.out); assert.match(r.out, /4 of 5 read/); assert.match(key, /^[0-9a-f]{64}$/); assert.equal(r.out.includes(key), false, 'the key is never shown');
  assert.deepEqual(rows.slice(1).map((l) => l.split(',').slice(0, 2).join()), ['"fdic-2024.pdf",RISING', '"junk.txt",NOT READ', '"pnc-deposits.csv",NO READ', '"short.csv",TOO SHORT', `"small.html",${receipt('5-small').gate.last.verdict}`]);
  assert.equal(receipt('3-pnc-deposits').receiptHash, JSON.parse(readFileSync('data/run-3.json', 'utf8')).series.find((s) => s.id === 'pnc-deposits').receiptHash, 'digit for digit what the third sealed run signed');
  assert.deepEqual(receipt('5-small').lines.map((l) => [l.what, l.now, l.before]), [['what is owed', -1200, -1000], ['what is owned outright', 5000, 4000]]);
  for (const f of readdirSync(at('got/receipts'))) assert.equal(run(`got/receipts/${f}`, '--signer', signer(receipt('4-short'))).code, 0, f);
  const again = run('--read', 'in/small.html', '--key', 'my.key'); assert.equal(again.code, 0, again.out); assert.deepEqual(readdirSync(at('readings/receipts')), ['1-small.receipt.json']); assert.equal(readFileSync(at('readings/receipts/1-small.receipt.json'), 'utf8'), readFileSync(at('got/receipts/5-small.receipt.json'), 'utf8'), 'the same key, the same receipt');
  assert.equal(run('--read', 'in/small.html', '--key', 'my.key').code, 0); assert.deepEqual(readdirSync(at('readings-2/receipts')), ['1-small.receipt.json'], 'a folder that is there already is left alone');
  for (const bad of [['--read'], ['--read', 'nothing.csv'], ['--read', 'in', '--out', 'got'], ['--read', 'in', '--moves', 'up'], ['--read', 'in/small.html', '--key', 'in/junk.txt']]) assert.equal(run(...bad).code, 2, bad.join(' '));
});
test('it reads the column and the kind of moves it is told to', () => {
  put('two.csv', `date,a,b\n${Array.from({ length: 200 }, (_, i) => `2020-01-${i},${100 + Math.sin(i) * 5},${3 + Math.cos(i / 3)}`).join('\n')}\n`);
  const r = run('--read', 'two.csv', '--column', 'b', '--moves', 'diff', '--key', 'my.key', '--out', 'told'); assert.equal(r.code, 0, r.out);
  const made = JSON.parse(readFileSync(at('told/receipts/1-two.receipt.json'), 'utf8')); assert.equal(made.file.moves, 'diff'); assert.equal(run('told/receipts/1-two.receipt.json', 'two.csv').code, 0);
});
