// export.test.mjs — what leaves the page: the spectrum, the path, and the replay that opens only when it is whole
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as X from '../src/export.mjs';
import * as I from '../src/instrument.mjs';
import * as R from '../src/receipt.mjs';
import { RULES } from '../src/rules.mjs';
import { series } from '../src/series.mjs';
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { level } from '../src/spectrum.mjs';
import { pack as vault, unpack } from '../vendor/light/vault.mjs';
import { entries, read as open } from '../vendor/seed-laptop/zip.mjs';
import { calmly, near, range } from './kit.mjs';

const te = new TextEncoder();

test('nothing here throws, whatever it is handed', () => calmly(X));

const rule = { ...RULES, cap: 256, draws: 199, copies: 8, peaks: 4 }, day = (i) => new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10);
const file = `date,close\n${range(520, (i) => `${day(i)},${(100 + 5 * Math.sin((2 * Math.PI * i) / 16) + 2 * Math.sin(i * i)).toFixed(4)}`).join('\n')}`;
const own = series(file, 'own'), { job, result } = I.read(own, rule), signed = R.sign(R.seal(R.ofSeries({ name: 'own.csv', bytes: file.length, sha256: '0'.repeat(64) }, own, job, result, rule)), new Uint8Array(32).fill(7));

test('export: the spectrum that is saved is the spectrum that was read, and comes back from its file', () => {
  const c = X.curve(job), i = 40, u = job.first.us[i]; assert.equal(c.length, job.first.us.length); assert.equal(c.every((r) => r.length === 3 && r.every(Number.isFinite)), true);
  near(c[i][0], (2 * Math.PI) / u, 1e-4); near(c[i][1], job.first.S[i] / level(job.first, u), 1e-4); near(c[i][2], structureW(job.late.x, job.sc.ws, u) / level(job.sc, u), 1e-4);
  const text = X.csv(['period', 'earlier', 'later'], c); assert.equal(text.split('\n')[0], 'period,earlier,later'); assert.deepEqual(X.rows(text), c);
});

test('export: the path keeps every high and low a screen can show, in order', () => {
  const few = X.path(own, job); assert.equal(few.length, 512, 'a short series is kept whole'); assert.deepEqual(few[3], [3, own.values[job.at[3]]]);
  const values = range(1400, (i) => (i % 2 ? i : 0)), p = X.path({ values }, { at: range(1400) }); assert.deepEqual(p.slice(0, 4), [[0, 0], [1, 1], [2, 0], [3, 3]]); assert.equal(p.length, 1400);
  const flat = X.path({ values: range(2100, (i) => (i === 1 ? 9 : 5)) }, { at: range(2100) }); assert.deepEqual(flat.slice(0, 3), [[0, 5], [1, 9], [3, 5]], 'one point where nothing moves, and the first of equals'); assert.equal(flat.length, 701);
  const down = X.path({ values: [3, 1, 2, ...range(698 * 2 - 1, () => 0)] }, { at: range(1394 + 4) }); assert.deepEqual(down.slice(0, 2), [[0, 3], [1, 1]], 'a high before its low stays before it');
});

test('export: a replay reopens as it was, and not when its receipt or its picture is another\'s', () => {
  const c = X.curve(job), p = X.path(own, job), made = X.pack(signed, c, p), back = X.reopen(made); assert.deepEqual([...made.slice(0, 4)], [0x4c, 0x56, 0x54, 0x31]);
  assert.equal(back.why, undefined); assert.deepEqual(back, { receipt: JSON.parse(JSON.stringify(signed)), curve: c, path: p }); assert.ok(made.length * 2 < JSON.stringify(signed).length + X.csv(['a', 'b', 'c'], c).length, 'LIGHT halves it at the least');
  const swap = (f) => { const u = unpack(made); return vault(u.entries.map((e, i) => ({ path: e.path, bytes: f(i, new TextDecoder().decode(e.bytes)) }))).bytes; }, same = (i, t) => te.encode(t);
  assert.equal(X.reopen(swap(same)).why, undefined); assert.match(X.reopen(swap((i, t) => te.encode(i === 0 ? t.replace('"rise"', '"rise"').replace(/"alive":(\d+)/, '"alive":9') : t))).why, /does not verify/);
  assert.match(X.reopen(swap((i, t) => te.encode(i === 1 ? X.csv(['period', 'earlier', 'later'], X.rows(t).map(([a, b, l]) => [a, b * 2, l])) : t))).why, /not the one/); assert.match(X.reopen(swap((i, t) => te.encode(i === 1 ? X.csv(['period', 'earlier', 'later'], X.rows(t).map(([a, b, l]) => [a * 1.5, b, l])) : t))).why, /not the one/);
  assert.match(X.reopen(te.encode('LVT1')).why, /cannot be opened/); assert.match(X.reopen(vault([{ path: 'store', bytes: te.encode('{}') }]).bytes).why, /not a replay/);
  const filing = R.sign(R.seal(R.ofFiling({ name: 'f.pdf', bytes: 1, sha256: '0'.repeat(64) }, [{ n: 1, state: 'text' }], { lines: [], macro: [0, 0], flow: [0, 0], risk: [0, 0] }, RULES)), new Uint8Array(32).fill(7));
  assert.equal(X.reopen(X.pack(filing, [], [])).receipt.kind, 'filing', 'a filing has no spectrum to disagree with');
});

test('export: a saved file is named after the file it came from', () => {
  assert.equal(X.named('Prices 2024 (final).csv', 'receipt.json'), 'Prices-2024-final-.receipt.json'); assert.equal(X.named('x', 'png'), 'x.png'); assert.equal(X.named('.csv', 'png'), 'series.png');
});

test('export: a zip is the bytes every zip reader knows, and gives back what went in', async () => {
  // written out by hand from the format: a local header and its file, twice, two directory entries, one end record
  const by = (n, w) => range(w, (i) => Math.floor(n / 256 ** i) % 256), text = (s) => [...Buffer.from(s)], a = 0xe8b7be43, b = 0x352441c2, files = [{ name: 'a', bytes: te.encode('a') }, { name: 'é', bytes: te.encode('abc') }];
  const about = (crc, size, long) => [20, 0, 0, 8, 0, 0, 0, 0, 33, 0, ...by(crc, 4), ...by(size, 4), ...by(size, 4), long, 0, 0, 0], blank = range(10, () => 0);
  assert.deepEqual([...X.zip(files)], [80, 75, 3, 4, ...about(a, 1, 1), ...text('a'), ...text('a'), 80, 75, 3, 4, ...about(b, 3, 2), ...text('é'), ...text('abc'),
    80, 75, 1, 2, 20, 0, ...about(a, 1, 1), ...blank, 0, 0, 0, 0, ...text('a'), 80, 75, 1, 2, 20, 0, ...about(b, 3, 2), ...blank, 32, 0, 0, 0, ...text('é'), 80, 75, 5, 6, 0, 0, 0, 0, 2, 0, 2, 0, 95, 0, 0, 0, 67, 0, 0, 0, 0, 0]);
  const long = te.encode('x'.repeat(70000)), all = [{ name: 'long', bytes: long }, ...files], z = X.zip(all), got = entries(z); assert.equal(got.ok, true, got.why); assert.deepEqual(got.entries.map((e) => e.name), ['long', 'a', 'é']);
  for (const [i, e] of got.entries.entries()) { const r = await open(z, e, () => assert.fail('nothing in it is squeezed')); assert.equal(r.ok, true, r.why); assert.deepEqual([...r.bytes], [...all[i].bytes]); }
  assert.equal(X.zip([]).length, 22);
});

test('export: files dropped together leave together, and the ones that were not read are named with the reason', () => {
  const td = new TextDecoder(), seal = (body) => R.sign(R.seal(body), new Uint8Array(32).fill(7)), about = (name) => ({ name, bytes: 1, sha256: '0'.repeat(64) });
  const filing = seal(R.ofFiling(about('the accounts.pdf'), [{ n: 1, state: 'text' }], { lines: [], macro: [0, 0], flow: [0, 0], risk: [0, 0] }, RULES));
  const few = series(`date,close\n${range(40, (i) => `${day(i)},${100 + i}`).join('\n')}`, 'few'), short = seal(R.ofSeries(about('few.csv'), few, I.begin(few, rule), null, rule));
  const out = X.folder([{ name: 'own.csv', receipt: signed }, { name: 'a "b", c.pdf', receipt: filing }, { name: 'junk.csv', why: 'no numbers, "none"' }, { name: 'few.csv', receipt: short }]);
  assert.deepEqual(out.map((f) => f.name), ['summary.csv', 'receipts/1-own.receipt.json', 'receipts/2-the-accounts.receipt.json', 'receipts/4-few.receipt.json']);
  assert.deepEqual(out.slice(1).map((f) => td.decode(f.bytes)), [signed, filing, short].map((r) => JSON.stringify(r, null, 1) + '\n'));
  const alive = signed.peaks.filter((p) => p.alive); assert.ok(alive.length >= 1 && alive.length < signed.peaks.length, 'one lives and one does not');
  assert.equal(td.decode(out[0].bytes), ['file,verdict,cycles_tried,cycles_alive,periods_alive,unit,share_foretold,receipt,receipt_sha256,why_not',
    `"own.csv",${signed.gate.last.verdict},${signed.peaks.length},${alive.length},${alive.map((p) => p.period).join(' ')},day,${signed.forward.foretold},receipts/1-own.receipt.json,${signed.receiptHash},""`,
    `"a ""b"", c.pdf",NO READ,,,,,,receipts/2-the-accounts.receipt.json,${filing.receiptHash},""`,
    '"junk.csv",NOT READ,,,,,,,,"no numbers, ""none"""',
    `"few.csv",${short.refused.word},,,,,,receipts/4-few.receipt.json,${short.receiptHash},"${short.refused.why}"`, ''].join('\n'));
});
