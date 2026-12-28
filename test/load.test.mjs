// load.test.mjs — reading what a stranger drops: dates, tables, prices, ticks and filings, as their authors wrote them
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/when.mjs';
import * as T from '../src/table.mjs';
import * as S from '../src/series.mjs';
import * as F from '../src/filing.mjs';
import { calmly, near, range } from './kit.mjs';

const day = (y, m, d, h = 0, min = 0, s = 0) => Date.UTC(y, m - 1, d, h, min, s), read = (cells, named = true) => { const w = W.when(cells, named); return w && [w.how, ...w.ms]; };

test('when: every way of writing a date is read as its author meant it', () => {
  const cases = [
    [['2024-02-29', '2024-03-01'], 'year, month, day', day(2024, 2, 29), day(2024, 3, 1)],
    [['2024/2/9 09:30:05', '2024/2/9 16:00:00'], 'year, month, day', day(2024, 2, 9, 9, 30, 5), day(2024, 2, 9, 16)],
    [['2024-02-09T09:30:00.250Z', '2024-02-09T09:30:01+01:00'], 'year, month, day', day(2024, 2, 9, 9, 30) + 250, day(2024, 2, 9, 8, 30, 1)],
    [['2024-02-09 09:30 -0530', '2024-02-09 09:31 UTC'], 'year, month, day', day(2024, 2, 9, 15), day(2024, 2, 9, 9, 31)],
    [['31.12.2023', '01.01.2024'], 'day.month.year', day(2023, 12, 31), day(2024, 1, 1)],
    [['1/2/2024', '1/3/2024', '1/4/2024', '1/5/2024'], 'month, day, year', day(2024, 1, 2), day(2024, 1, 3), day(2024, 1, 4), day(2024, 1, 5)],
    [['31/01/2024', '01/02/2024'], 'day, month, year', day(2024, 1, 31), day(2024, 2, 1)],
    [['01/01/2024', '01/02/2024', '01/03/2024', '01/04/2024', '01/01/2025'], 'day, month, year', day(2024, 1, 1), day(2024, 2, 1), day(2024, 3, 1), day(2024, 4, 1), day(2025, 1, 1)],
    [['03/01/2024', '10/01/2024', '10/01/2024', '05/02/2024', '12/02/2024'], 'day, month, year', day(2024, 1, 3), day(2024, 1, 10), day(2024, 1, 10), day(2024, 2, 5), day(2024, 2, 12)],
    [['2/1/24 1:05 pm', '2/1/24 12:05 AM'], 'month, day, year', day(2024, 2, 1, 13, 5), day(2024, 2, 1, 0, 5)],
    [['2/1/69', '2/1/70'], 'month, day, year', day(2069, 2, 1), day(1970, 2, 1)],
    [['3-Jan-2024', '14 August 2024'], 'day, month name, year', day(2024, 1, 3), day(2024, 8, 14)],
    [['Jan 3, 2024', 'December 31 2024'], 'month name, day, year', day(2024, 1, 3), day(2024, 12, 31)],
    [['2024-02', '2024-11'], 'year, month', day(2024, 2, 1), day(2024, 11, 1)], [['1988 FEB', '1988 DEC'], 'year, month name', day(1988, 2, 1), day(1988, 12, 1)],
    [['Feb-24', 'March 2024'], 'month name, year', day(2024, 2, 1), day(2024, 3, 1)], [['2024 Q1', '2024Q4'], 'year, quarter', day(2024, 1, 1), day(2024, 10, 1)], [['Q2 2024', 'Q3-2024'], 'quarter, year', day(2024, 4, 1), day(2024, 7, 1)],
    [['20240131', '20240229'], 'yyyymmdd', day(2024, 1, 31), day(2024, 2, 29)], [['202401', '202412'], 'yyyymm', day(2024, 1, 1), day(2024, 12, 1)], [['1999', '2001'], 'year', day(1999, 1, 1), day(2001, 1, 1)],
    [['1700000000', '1700000001.5'], 'seconds since 1970', 1700000000000, 1700000001500], [['1700000000000', '1700000001500'], 'milliseconds since 1970', 1700000000000, 1700000001500],
    [['1700000000000000', '1700000001500000'], 'microseconds since 1970', 1700000000000, 1700000001500], [['1700000000000000000', '1700000001500000000'], 'nanoseconds since 1970', 1700000000000, 1700000001500],
  ];
  for (const [cells, ...want] of cases) assert.deepEqual(read(cells), want, cells.join(' · '));
  assert.deepEqual(read(['2024-01-01', '', '2024-01-02'], false), ['year, month, day', day(2024, 1, 1), null, day(2024, 1, 2)], 'an empty cell stays empty');
  for (const bad of [['2024-02-30', '2024-03-01'], ['31.02.2024'], ['n/a', '2024-01-01'], ['', ''], []]) assert.equal(read(bad), null, bad.join(' · '));
  assert.equal(read(['1999', '2001'], false), null, 'a bare number is a date only when its heading says so'); assert.equal(read(['12.5', '13.5']), null);
  calmly(W);
});

test('cells and numbers: quotes, thousands, decimal commas, brackets, currencies', () => {
  assert.deepEqual(T.cells('a, "b, c" ,"say ""hi""",', ','), ['a', 'b, c', 'say "hi"', '']); assert.deepEqual(T.cells('  a   b\tc ', ' '), ['a', 'b', 'c']);
  const cases = [['1,234.5', 1234.5], ['(12.3)', -12.3], ['$4', 4], ['£1,000', 1000], ['5%', 5], ['1e-3', 0.001], ['-.5', -0.5], ['+7.', 7], ['1 234', 1234]];
  for (const [c, x] of cases) assert.equal(T.number(c, false), x, c);
  assert.equal(T.number('1.234,5', true), 1234.5); assert.equal(T.number('-0,25', true), -0.25);
  for (const c of ['', '.', 'n/a', '1.2.3', '1,2', '--1', '(', '12abc', 'e5']) assert.ok(Number.isNaN(T.number(c, false)), c);
});

test('table: the mark, the width, the header and the notes above it are found, not asked for', () => {
  const t = T.table('\uFEFF# made by hand\nSource: nobody\n\ndate,open,close\n2024-01-01,1,2\n2024-01-02,3,4\nfoot,note\n');
  assert.deepEqual(t, { header: ['date', 'open', 'close'], rows: [['2024-01-01', '1', '2'], ['2024-01-02', '3', '4']], comma: false });
  assert.deepEqual(T.table('date;close\r\n01.02.2024;1.234,5\r\n02.02.2024;0,5'), { header: ['date', 'close'], rows: [['01.02.2024', '1.234,5'], ['02.02.2024', '0,5']], comma: true });
  assert.equal(T.table('a;b\n1;2.5\n2;3,5').comma, false, 'a point anywhere settles it'); assert.equal(T.table('a,b\n1,5\n2,5').comma, false, 'commas cannot be both');
  assert.deepEqual(T.table('1\t2\n3\t4').header, ['column 1', 'column 2'], 'no header, plain names'); assert.deepEqual(T.table('x|\n1|2\n3|4').header, ['x', 'column 2']);
  assert.deepEqual(T.table('1.5 2\n3   4').rows, [['1.5', '2'], ['3', '4']]); assert.deepEqual(T.table('7\n8').rows, [['7'], ['8']]);
  assert.deepEqual(T.table('"Title","UK shops"\n"CDID","ABCD"\n"1988 JAN","5.1"\n"1988 FEB","6.1"').header, ['Title', 'UK shops'], 'the first line names the series');
  assert.deepEqual(T.table('1,5;2,5\n3,5;4,5'), { header: ['column 1', 'column 2'], rows: [['1,5', '2,5'], ['3,5', '4,5']], comma: true }, 'a comma that could be a decimal gives way');
  assert.deepEqual(T.table('1,2\n3,4\n5,6,7\n8,9,1').rows, [['1', '2'], ['3', '4']], 'two widths as common as each other: the first'); assert.deepEqual(T.table('x,y\nname,z\n1,2'), { header: ['name', 'z'], rows: [['1', '2']], comma: false }, 'a single row of numbers at the end');
  for (const bad of ['', 'one line', 'words\nand words', 'a,b\nc,d']) assert.equal(T.table(bad), null, bad);
  calmly(T);
});

const daily = (n, f, head = 'date,close') => `${head}\n${range(n, (i) => `${new Date(day(2024, 1, 1) + i * 86400000).toISOString().slice(0, 10)},${f(i)}`).join('\n')}`;
test('series: the time, the price, the volume and the side are found by name and by content', () => {
  const s = S.series(daily(5, (i) => 10 + i), 'x.csv');
  assert.deepEqual(s, { ok: true, name: 'x.csv', column: 'close', columns: ['close'], dates: 'year, month, day', how: null, rows: 5, skipped: 0, ms: range(5, (i) => day(2024, 1, 1 + i)), values: [10, 11, 12, 13, 14], volume: null, side: null, bar: null });
  const wide = 'Date,Open,High,Adj Close,Close,Volume,Side\n2024-01-03,1,9,5,50,10,buy\n2024-01-02,2,8,4,40,20,SELL\n2024-01-01,3,7,3,30,30,x\n2024-01-04,,,,,,';
  const w = S.series(wide, 'w'); assert.deepEqual([w.column, w.columns, w.values, w.volume, w.side, w.skipped], ['Adj Close', ['Open', 'High', 'Adj Close', 'Close'], [3, 4, 5], [30, 20, 10], [0, -1, 1], 1]);
  assert.deepEqual(S.series(wide, 'w', { column: 'Open' }).values, [3, 2, 1]); assert.equal(S.series(wide, 'w', { column: 'nowhere' }).column, 'Adj Close');
  assert.equal(S.series(daily(4, (i) => i / 100, 'date,daily return'), 'r').how, 'asis'); assert.equal(S.series(daily(4, (i) => i / 100, 'date,daily return'), 'r', { how: 'diff' }).how, 'diff'); assert.equal(S.series(daily(4, (i) => i, 'date,retail'), 'r').how, null, 'retail is not a return');
  const bare = S.series('5\n6\n7', 'b'); assert.deepEqual([bare.dates, bare.ms, bare.values], [null, [null, null, null], [5, 6, 7]]);
  const two = S.series('date,time,price\n2024-01-01,09:30,1\n2024-01-01,10:30,2\n2024-01-01,11:30,4', 't'); assert.deepEqual(two.ms, [day(2024, 1, 1, 9, 30), day(2024, 1, 1, 10, 30), day(2024, 1, 1, 11, 30)]);
  assert.deepEqual(S.series('n,value\n1,5\n2,6\n3,7', 'n').dates, null, 'a count is not a date');
  const got = (text) => { const r = S.series(text, 'x'); return [r.dates, r.column, r.values, r.volume, r.side]; };
  assert.deepEqual(got('x,close\n1999,5\n2001,6\n2003,7'), ['year', 'close', [5, 6, 7], null, null], 'a first column of bare years is time, whatever it is called'); assert.deepEqual(got('name,code,close\na,20240101,5\nb,20240102,6'), [null, 'close', [5, 6], null, null], 'a bare number further in is not');
  assert.deepEqual(got('volume,price\n10,1\n20,2\n30,3'), [null, 'price', [1, 2, 3], [10, 20, 30], null]); assert.deepEqual(got('side,price\nbuy,1\nsell,2\nbuy,3'), [null, 'price', [1, 2, 3], null, [1, -1, 1]]);
  assert.deepEqual(got('date,close\n2024-01-01,5\n2024-01-02,6')[2], [5, 6], 'two rows are a series'); assert.equal(S.series('time,price\n09:30,1\n09:31,2', 'x').dates, null, 'a time with no date is no clock');
  assert.equal(S.series('date,close\n2024-01-01,5\n2024-01-02,6\n2024-01-03,x\n2024-01-04,y', 'x').ok, false, 'half a column of numbers is not a column of numbers'); assert.deepEqual(got('date,volume,close\n2024-01-01,5,1\n2024-01-02,6,2\n2024-01-03,x,3\n2024-01-04,y,4').slice(1, 4), ['close', [1, 2, 3, 4], null], 'nor is half a column of volume');
  assert.deepEqual(S.series('date,time,price\n2024-01-01,09:30 EST,1\n2024-01-01,10:30 EST,2', 'x'), { ok: false, why: 'the times of day in the column “time” could not be read' });
  const big = range(20000, (i) => `2024-01-0${1 + (i % 9)},${String(i % 24).padStart(2, '0')}:00,${i}`), t0 = performance.now(); assert.equal(S.series(`date,time,price\n${big.join('\n')}`, 'big').ok, true); assert.ok(performance.now() - t0 < 4000, 'twenty thousand rows are read at once, not row by row');
  for (const [bad, why] of [[null, 'no table of numbers was found in this file'], ['words only', 'no table of numbers was found in this file'], ['date\n2024-01-01\n2024-01-02', 'no table of numbers was found in this file'], ['date,name\n20240101,x\n20240102,y', 'no column of numbers was found beside the dates'], ['date,close\n2024-01-01,5\n2024-01-02,x', 'no table of numbers was found in this file'], ['date,close\n2024-01-01,5\n,6\n,7', 'fewer than two rows hold both a date and a number']]) assert.deepEqual(S.series(bad, 'x'), { ok: false, why });
});

test('ticks: the shortest bar that runs on, with volume and the net side of every bar', () => {
  const t0 = day(2024, 1, 2, 9, 30) / 1000, secs = [0, 0.2, 1, 2, 3.5, 3.6, 4], price = [100, 101, 101, 100, 102, 103, 103], size = [1, 2, 3, 4, 5, 6, 7];
  const text = `timestamp,price,size\n${secs.map((s, i) => `${(t0 + s).toFixed(1)},${price[i]},${size[i]}`).join('\n')}`, s = S.series(text, 'ticks');
  assert.equal(s.bar, 1); assert.deepEqual(s.ms, range(5, (i) => (t0 + i) * 1000)); assert.deepEqual(s.values, [101, 101, 100, 103, 103]); assert.deepEqual(s.volume, [3, 3, 4, 11, 7]);
  [2 / 3, 0, -1, 1, 0].forEach((x, i) => near(s.side[i], x, 1e-12));
  const sided = S.series(`timestamp,price,qty,side\n${secs.map((x, i) => `${(t0 + x).toFixed(1)},${price[i]},${size[i]},${i % 2 ? 'b' : 's'}`).join('\n')}`, 'sided'); near(sided.side[3], (6 - 5) / 11, 1e-12); near(sided.side[0], 1 / 3, 1e-12);
  const plain = S.bars([0, 400, 2000, 6000, 11000], [1, 2, 1, 1, 2], null, null); assert.deepEqual([plain.seconds, plain.values, plain.volume, plain.side], [5, [1, 1, 2], [3, 1, 1], [0, 0, 1]], 'no volume: each tick counts once, and a bar is widened until bars run on');
  assert.deepEqual(S.bars([0, 1000, 9000, 10000], [1, 1, 1, 1], null, null).seconds, 1, 'half the time is enough'); assert.equal(S.bars([0, 86400000 * 9], [1, 2], null, null).seconds, 86400, 'the widest bar when nothing runs on');
  const slow = S.series(`time,price\n${range(6, (i) => `${t0 + i * 30},${i + 1}`).join('\n')}`, 'slow'); assert.equal(slow.bar, null, 'thirty seconds apart is already a series'); assert.equal(S.series(`time,price\n${range(6, (i) => `${t0 + i * 29},${i + 1}`).join('\n')}`, 'fast').bar, 30);
  calmly(S);
});

const income = ['CONSOLIDATED STATEMENTS OF INCOME', 'For the years ended December 31, 2024 and 2023', '2024 2023', 'Total revenues $ 1,200 $ 1,000', 'Total operating expenses (900) (800)', 'Operating income 300 200', 'Net income (Note 4) 150 120', 'The accompanying notes are an integral part of these statements.', 'Total revenues 9 1'];
const cash = ['STATEMENTS OF CASH FLOWS', 'For the years ended December 31, 2024 and 2023', '2024 2023', 'Net cash provided by operating activities 80 100', 'Net decrease in cash (30) 40', 'Cash, end of year 70 100'], sheetOf = ['BALANCE SHEETS', 'December 31, 2023 and 2024', '2023 2024', 'Total liabilities 500 450', 'Total stockholders’ equity 100 130', 'Total liabilities and equity 600 580'];
test('filing: the three statements, this year beside last year, and the lines each reader stands on', () => {
  const list = F.items([{ n: 1, lines: ['Contents', 'STATEMENTS OF CASH FLOWS 7', 'Total revenues 5 4'] }, { n: 2, lines: income }, { n: 3, lines: cash }, { n: 4, lines: sheetOf }]);
  assert.deepEqual(list[0], { page: 2, statement: 'macro', label: 'Total revenues', now: 1200, before: 1000 }); assert.deepEqual(list.filter((x) => x.page === 1), [], 'a table of contents is not a statement');
  assert.deepEqual(list.find((x) => x.label === 'Net income'), { page: 2, statement: 'macro', label: 'Net income', now: 150, before: 120 }); assert.equal(list.filter((x) => x.label === 'Total revenues').length, 1, 'nothing is read past the end of a statement');
  assert.deepEqual(list.find((x) => x.label === 'Total liabilities'), { page: 4, statement: 'risk', label: 'Total liabilities', now: 450, before: 500 }, 'the newer year may stand on either side');
  const e = F.evidence(list); assert.deepEqual([e.macro, e.flow, e.risk], [[3, 1], [0, 3], [2, 0]]);
  assert.deepEqual(e.lines.map((l) => [l.reader, l.what, l.way]), [['macro', 'what came in', 1], ['macro', 'what it cost', -1], ['macro', 'what operations made', 1], ['macro', 'what was left', 1], ['flow', 'cash from operations', -1], ['flow', 'change in cash', -1], ['flow', 'cash at the end', -1], ['risk', 'what is owed', 1], ['risk', 'what is owned outright', 1]]);
  assert.deepEqual(F.evidence([]), { lines: [], macro: [0, 0], flow: [0, 0], risk: [0, 0] });
  const one = (statement, label, now, before) => F.evidence([{ statement, label, now, before }]);
  assert.deepEqual(one('macro', 'Total costs', 5, 5).macro, [0, 0], 'no change is no evidence'); assert.equal(one('macro', 'Total costs', 5, 5).lines.length, 1);
  assert.deepEqual(one('macro', 'Total costs', 900, 800).macro, [0, 1]); assert.deepEqual(one('macro', 'Total costs', -900, -800).macro, [0, 1], 'with or without brackets'); assert.deepEqual(one('macro', 'Total expenses and losses', -20, 30).macro, [1, 0], 'a cost that became a gain fell');
  assert.deepEqual(one('macro', 'Net loss', -100, -50).macro, [0, 1], 'a loss that grows is a fall'); assert.deepEqual(one('macro', 'Net loss', -50, -100).macro, [1, 0]);
  assert.deepEqual(one('flow', 'Total revenues', 2, 1).flow, [0, 0], 'a line counts only on its own statement');
});
test('filing: a page saved from the web, headings of years, and money as it is printed', () => {
  assert.deepEqual(F.html('<head><style>p{}</style><title>x</title></head><p>Total&nbsp;revenues&#160;&mdash; <b>$1,200</b></p><table><tr><td>A</td><td>1&amp;2</td></tr></table><script>no()</script>end<br/>&zzz;last'), ['Total revenues — $1,200', 'A 1&2', 'end', 'last']);
  assert.deepEqual(F.years('December 31, 2024 and 2023'), [2024, 2023]); assert.deepEqual(F.years('2024 2023'), [2024, 2023]); assert.deepEqual(F.years('Total 2,024 100'), []); assert.deepEqual(F.years('Revenue 2024 5,000'), []); assert.deepEqual(F.years('words'), []);
  const lines = (...more) => ['STATEMENTS OF OPERATIONS', '2024 2023', ...more], got = (line) => F.items([{ n: 1, lines: lines(line) }]).map((x) => [x.label, x.now, x.before]);
  assert.deepEqual(got('Net loss $ (1,234.5) $ (99)'), [['Net loss', -1234.5, -99]]); assert.deepEqual(got('Grants — 12'), [['Grants', 0, 12]]); assert.deepEqual(got('Margin 12% 10%'), [['Margin', 12, 10]]);
  assert.deepEqual(got('Sales, notes 2 and 3 10 9'), [['Sales,', 10, 9]]); assert.deepEqual(got('Only one 10'), []); assert.deepEqual(got(`${'long '.repeat(90)}10 9`), []); assert.deepEqual(got('10 9'), []); assert.equal(got(`${'x'.repeat(395)} 10 9`.slice(-400)).length, 1, 'four hundred letters is the longest line read'); assert.equal(got(`${'x'.repeat(396)} 10 9`).length, 0);
  assert.deepEqual(F.items([{ n: 1, lines: ['STATEMENTS OF OPERATIONS', '2024 2024', 'Sales 5 4'] }]), [], 'the same year twice compares nothing');
  assert.deepEqual(F.items([{ n: 1, lines: ['STATEMENTS OF OPERATIONS', 'a', 'b', 'c', 'd', '2024 2023', 'Sales 5 4'] }]), [], 'the years stand close under the title'); assert.equal(F.items([{ n: 1, lines: ['STATEMENTS OF OPERATIONS', 'a', 'b', 'c', '2024 2023', 'Sales 5 4'] }]).length, 1);
  calmly(F);
});
