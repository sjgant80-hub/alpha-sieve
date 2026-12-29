// desk.test.mjs — what the page does around a reading: tells what was dropped, picks the rung, and adds up what it saves
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as D from '../src/drop.mjs';
import * as L from '../src/ladder.mjs';
import * as C from '../src/cost.mjs';
import { RULES2 } from '../src/rules2.mjs';
import * as KIT from './kit.mjs';
import { items, evidence } from '../src/filing.mjs';
import { series } from '../src/series.mjs';

const { calmly, near } = KIT;

const te = new TextEncoder(), bytes = (...list) => new Uint8Array(list), read = (p) => readFileSync(new URL(`../${p}`, import.meta.url));

test('nothing here throws, whatever it is handed', () => { for (const m of [D, L, C]) calmly(m); });

test('drop: a file is what its bytes say it is, and a refusal says what to do next', () => {
  const kind = (b) => D.kind(b).kind, why = (b) => { const k = D.kind(b); assert.equal(k.kind, null); return k.why; };
  assert.equal(kind(te.encode('date,close\n2024-01-01,3')), 'table'); assert.equal(kind(te.encode('  <!DOCTYPE html><title>10-K</title>')), 'web'); assert.equal(kind(te.encode('<?xml version="1.0"?><html xmlns="x">')), 'web');
  assert.equal(kind(te.encode('%PDF-1.7')), 'pdf'); assert.equal(kind(te.encode('LVT1....')), 'replay'); assert.equal(kind(te.encode('{"v":"alpha-sieve/1","kind":"series"}')), 'receipt');
  const zip = (name) => new Uint8Array([0x50, 0x4b, 3, 4, ...te.encode(name)]); assert.equal(kind(zip('word/document.xml')), 'word'); assert.equal(kind(zip('xl/workbook.xml')), 'excel');
  assert.match(why(zip('notes.txt')), /zip archive/); assert.match(why(bytes(0xd0, 0xcf, 0x11, 0xe0, 1)), /\.xlsx or \.docx/); assert.match(why(bytes(0x1f, 0x8b, 8)), /gzip/); assert.match(why(te.encode('PAR1')), /Parquet/);
  assert.match(why(bytes(0x37, 0x7a, 0xbc, 0xaf)), /7-Zip/); assert.match(why(te.encode('[1,2]')), /JSON/); assert.match(why(te.encode(' {"a":1}')), /JSON/); assert.match(why(bytes()), /empty/); assert.match(why(bytes(65, 0, 66)), /not a table/);
});

test('drop: text is read however it was written down', () => {
  assert.equal(D.text(te.encode('é,1')), 'é,1'); assert.equal(D.text(bytes(0xff, 0xfe, 0x41, 0, 0x2c, 0)), 'A,'); assert.equal(D.text(bytes(0xfe, 0xff, 0, 0x41, 0, 0x2c)), 'A,'); assert.equal(D.text(bytes(0xe9, 0x2c, 0x31)), 'é,1', 'Windows-1252, as an older Excel saves it');
  assert.equal(D.kind(bytes(0xff, 0xfe, 0x41, 0, 0x2c, 0)).kind, 'table');
});

test('drop: a workbook becomes the table on its fullest sheet, with day numbers written as dates', () => {
  const cells = { A1: 'Date', B1: 'Close', C1: 'Note', A2: 45292, B2: 3.5, C2: 'say "hi", twice', A3: 45293.5, B3: 4, A10: 45294, B10: 45294 };
  assert.equal(D.sheet(cells), 'Date,Close,Note\n2024-01-01,3.5,"say ""hi"", twice"\n2024-01-02T12:00:00Z,4,\n2024-01-03,45294,');
  assert.equal(D.sheet({ A1: 'Year', B1: 'Rate', A2: 1999, B2: 1, A3: 2001, B3: 2 }), 'Year,Rate\n1999,1\n2001,2', 'a year is a year'); assert.equal(D.sheet({ A1: 'Day', A2: 80000, B2: 1 }), 'Day,\n80000,1'); assert.equal(D.sheet({ A1: 'Day', A2: 14000, B2: 1 }), 'Day,\n14000,1');
  assert.equal(D.book([{ name: 'a', cells: { A1: 1 } }, { name: 'b', cells: { A1: 'x', B1: 2, B2: 3 } }, { name: 'c', cells: { A1: 5, A2: 6 } }]), 'x,2\n,3', 'the fullest, and the first of two as full');
  assert.equal(D.sheet({ AA1: 1, B1: 2 }), '2,1', 'columns run A to Z and then AA');
  assert.equal(D.sheet({ A1: 'Day', B1: 'Price', A2: 45292, B2: 38000 }), 'Day,Price\n2024-01-01,38000', 'a price that could be a day number is a price'); assert.equal(D.book([{ name: 'notes', cells: { A1: 'p', A2: 'q', A3: 'r' } }, { name: 'data', cells: { A1: 1 } }]), '1', 'words do not count');
  const doc = { paragraphs: ['Balance Sheet', 'a\nb', '  '], tables: [[['Total liabilities', '', '5 '], ['x\n y', '1']]] };
  assert.deepEqual(D.pages({ ...doc, order: ['p', 'tbl', 'p', 'p'] }), [{ n: 1, state: 'text', lines: ['Balance Sheet', 'Total liabilities 5', 'x y 1', 'a', 'b'] }]); assert.deepEqual(D.pages({ ...doc, order: ['tbl', 'p', 'p', 'p'] })[0].lines.slice(0, 3), ['Total liabilities 5', 'x y 1', 'Balance Sheet'], 'a title below its table stays below it');
});

test('drop: real Excel and Word files open, squeezed as Office squeezes them', async () => {
  const x = await D.excel(KIT.excel([[45292, 3.5], [45293, 4], [45294, 5]])); assert.deepEqual(x, { ok: true, text: 'Date,Close\n2024-01-01,3.5\n2024-01-02,4\n2024-01-03,5' }); assert.deepEqual(series(x.text, 'x').values, [3.5, 4, 5]);
  const w = await D.word(KIT.word(KIT.ACCOUNTS)); assert.equal(w.ok, true); assert.deepEqual(w.pages[0].lines, KIT.ACCOUNTS.map((l) => (typeof l === 'string' ? l : l.join(' ').trim())), 'every line, in the order it is printed');
  const found = evidence(items(w.pages)); assert.deepEqual([found.macro, found.flow, found.risk], [[2, 0], [1, 0], [1, 0]], 'each line is filed under its own statement');
  const body = (xml) => KIT.zip({ '[Content_Types].xml': '<Types/>', 'word/document.xml': `<?xml version="1.0"?><w:document xmlns:w="w"><w:body>${xml}</w:body></w:document>` }), p = (t) => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`, tbl = (t) => `<w:tbl><w:tr><w:tc>${p(t)}</w:tc></w:tr></w:tbl>`;
  assert.deepEqual((await D.word(body(`${tbl('one')}<w:sdt><w:sdtContent>${p('two')}${tbl('three')}</w:sdtContent></w:sdt>${p('four')}<w:sectPr/>`))).pages[0].lines, ['one', 'two', 'three', 'four'], 'wrappers are looked inside');
});

test('drop: an Office file that cannot be read is refused in words, and nothing rejects', async () => {
  const good = KIT.word(KIT.ACCOUNTS), cut = good.subarray(0, 200), torn = Buffer.from(good); torn[80] ^= 255;
  for (const f of [D.excel, D.word]) for (const b of [cut, torn, bytes(), ...KIT.GARBAGE]) { const r = await f(b); assert.equal(r.ok, false); assert.ok(typeof r.why === 'string' && r.why.length > 8); }
  assert.match((await D.excel(good)).why, /not the Office file/); assert.match((await D.word(KIT.excel([[45292, 1]]))).why, /not the Office file/);
  const macro = KIT.zip({ '[Content_Types].xml': '<Types/>', 'xl/workbook.xml': '<workbook/>', 'xl/vbaProject.bin': 'x' }); assert.match((await D.excel(macro)).why, /macro/);
  const bare = KIT.zip({ '[Content_Types].xml': '<Types/>', 'xl/workbook.xml': '<workbook xmlns:r="r"><sheets><sheet name="a" r:id="i"/></sheets></workbook>', 'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="i" Target="s.xml"/></Relationships>', 'xl/s.xml': '<worksheet><sheetData/></worksheet>' }); assert.match((await D.excel(bare)).why, /nothing on any sheet/);
});

test('ladder: the rung follows the machine, and the trial stays whole on every one', () => {
  const rungs = JSON.parse(read('vendor/konomi-colony/vendor/konomi-mesh/rungs.json')), at = (touch, cores, memory, small) => { const r = L.rung(rungs, { touch, cores, memory, small }); return [r.id, r.workers, r.rule.draws, r.rule.beats, r.rule.cap]; };
  assert.deepEqual(at(false, 8, 8, false), ['laptop', 7, 1999, 999, 2048]); assert.deepEqual(at(false, 32, 64, false), ['laptop', 8, 1999, 999, 2048]); assert.deepEqual(at(true, 8, 4, true), ['phone', 4, 999, 499, 1024]); assert.deepEqual(at(true, 8, 8, false), ['laptop', 7, 1999, 999, 2048], 'a touch laptop is a laptop');
  assert.deepEqual(at(false, 8, 8, true), ['laptop', 7, 1999, 999, 2048], 'and so is a small window'); assert.deepEqual(at(true, 2, 8, true), ['node', 1, 499, 199, 512]); assert.deepEqual(at(false, 3, 2, false), ['laptop', 2, 1999, 999, 2048]); assert.deepEqual(at(false, 8, 1, false), ['node', 1, 499, 199, 512]);
  const { rule, title } = L.rung(rungs, { touch: true, cores: 8, memory: 4, small: true }); assert.equal(title, 'Phone');
  for (const key of Object.keys(RULES2)) if (!['cap', 'draws', 'beats'].includes(key)) assert.deepEqual(rule[key], RULES2[key], key);
  for (const { draws, beats } of Object.values(L.LOAD)) for (const copies of [draws, beats]) assert.ok(1 / (1 + copies) < rule.alpha, 'enough copies for a survivor to clear the bar');
  assert.deepEqual([RULES2.cap, RULES2.draws, RULES2.beats], [L.LOAD.laptop.cap, L.LOAD.laptop.draws, L.LOAD.laptop.beats], 'a laptop reads as the sealed run did');
});

test('cost: every line is a published price times the desk\'s own numbers', () => {
  const { prices, checked } = JSON.parse(read('data/prices.json')), desk = C.DESK, b = C.bill(prices, desk), line = Object.fromEntries(b.lines.map((l) => [l.id, l])); assert.match(checked, /^\d{4}-\d\d-\d\d$/);
  for (const p of prices) assert.ok(p.amount > 0 && /^https:/.test(p.url) && p.by.length > 3 && p.unit.length > 2, p.id);
  near(line.toolboxes.now, 5 * (842 + 420 + 440) * 1.2787, 1e-6); assert.equal(line.terminals.now, 31980); near(line.reader.now, 240 * 100 * 0.065, 1e-6); near(line.testing.now, 260 * 49.79, 1e-6); near(line.reading.now, 80 * 49.79, 1e-6); near(line.power.here, ((760 * 60) / 3600) * 0.065 * 0.194, 1e-9);
  near(b.now, b.lines.reduce((s, l) => s + l.now, 0), 1e-6); near(b.saved, b.now - b.here, 1e-6); near(b.tools, line.toolboxes.now + 31980 + line.reader.now, 1e-6); near(b.hours, 340); assert.ok(b.here < 1, 'the electricity is cents');
  assert.equal(C.bill(prices, { ...desk, terminals: 3 }).lines[1].now, 84960, 'three seats at the price of three'); assert.equal(C.bill(prices, { ...desk, terminals: 0 }).lines[1].now, 0); assert.equal(C.bill(prices, { ...desk, seats: 'x' }), null); assert.equal(C.bill([], desk), null);
  const five = C.over(b, 5, 0.03); near(five.now, b.now * (1 + 1.03 + 1.03 ** 2 + 1.03 ** 3 + 1.03 ** 4), 1e-6); near(five.saved, five.now - five.here, 1e-6); near(C.over(b, 1, 0.5).now, b.now); assert.equal(C.over(b, 51, 0), null); near(C.over(b, 50, 0).now, 50 * b.now, 1e-3);
});
