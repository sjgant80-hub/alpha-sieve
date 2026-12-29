// printed.test.mjs — a printed page as the line reader wants it: whole names, and no cut where the paper ends; and the judge's half
// that finds a printed line on the web page it came from, with the fifth run's rule book
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/printed.mjs';
import * as O from '../src/onpaper.mjs';
import * as R from '../src/rulings5.mjs';
import * as reader from '../src/accounts.mjs';
import { calmly } from './kit.mjs';

const SHEET = 'Balance Sheet', CASH = 'Statement of Cash Flows', YEARS = '2026 2025', WIDE = 'Total assets less current liabilities';
const whole = (...lines) => P.whole([{ n: 1, lines }]).lines, found = (...lines) => P.taken([{ n: 1, lines: [SHEET, YEARS, ...lines] }]).lines.map((l) => [l.what, l.label, l.now, l.before]);
const DUE = 'Creditors: amounts falling due within one year', OWED = ['what is owed within a year', DUE, -5, -4];

test('known: the line reader is asked, statement by statement', () => {
  assert.deepEqual(['Turnover', 'Net cash from operating activities', 'Net assets', DUE, 'Stocks', '', 'Net'].map(P.known), [true, true, true, true, false, false, false]);
});
test('spaced: a space set too close to be seen is put back, where that makes a name it knows', () => {
  assert.equal(P.spaced('CAPITALAND RESERVES'), 'CAPITAL AND RESERVES'); assert.equal(P.spaced('CAPITAL AND RESERVES'), 'CAPITAL AND RESERVES');
  assert.equal(P.spaced('TOTALASSETS'), 'TOTALASSETS', 'a name it has no use for is left as it is'); assert.equal(P.spaced('CapitalAnd reserves'), 'CapitalAnd reserves'); assert.equal(P.spaced('NETASSETS'), 'NET ASSETS'); assert.equal(P.spaced(''), '');
  assert.deepEqual(found(`${WIDE} 9 8`, 'CAPITALAND RESERVES', 'Share capital 5 4', '5 4'), [['what is owned outright', 'Total CAPITAL AND RESERVES', 5, 4]], 'in a heading too'); assert.deepEqual(whole('NETASSETS 5 4'), ['NET ASSETS 5 4']);
});
test('whole: a name over two lines, its figures beside the first, the second, or between the two', () => {
  assert.deepEqual(found(`${WIDE} 9 8`, 'Creditors: amounts falling due within one (5) (4)', 'year'), [OWED]); assert.deepEqual(found(`${WIDE} 9 8`, 'Creditors: amounts falling due within', 'one year (5) (4)'), [OWED]);
  assert.deepEqual(found(`${WIDE} 9 8`, 'Creditors: amounts falling due within one', '6 (5) (4)', 'year'), [OWED], 'and a note’s number'); assert.deepEqual(found('Net current assets 9 8', 'Creditors: amounts', 'falling due within (5) (4)', 'one year'), [OWED], 'over three');
  assert.deepEqual(found(`${WIDE} 9 8`, 'Creditors: Amounts Falling Due Within One', '(5) (4)', 'Year')[0].slice(2), [-5, -4], 'with every word in capitals only the whole name tells');
  assert.deepEqual(whole('A name of some length that', 'goes on for quite a while and', '5 4', 'then ends here', 'Next 3 2'), ['', '', 'A name of some length that goes on for quite a while and then ends here 5 4', '', 'Next 3 2'], 'nothing changes place');
  assert.deepEqual(whole('NET DECREASE IN CASH, CASH EQUIVALENTS', 'AND RESTRICTED CASH (9,664) (6,846)', 'CASH, end of period 5 4')[1], 'NET DECREASE IN CASH, CASH EQUIVALENTS AND RESTRICTED CASH (9,664) (6,846)'); assert.deepEqual(whole('Total Assets Less', 'Current Liabilities 9 8'), ['', 'Total Assets Less Current Liabilities 9 8'], 'a name that is only the end of another is not taken for itself');
});
test('whole: what had room is no part of a name', () => {
  const same = (...lines) => assert.deepEqual(whole(...lines), lines);
  same(`${WIDE} 9 8`, 'Current assets', 'Stocks 5 4', 'Debtors 3 2'); same(`${WIDE} 9 8`, 'Total assets 5 4', 'Equity', 'Share capital 5 4'); same(`${WIDE} 9 8`, 'Net assets 5 4', 'the notes form part of these accounts');
  same('Cash flows from operating activities', 'Net income 5 4', 'Depreciation and amortisation charges 3 2'); same('Comprehensive income statement of the year', 'Foreign currency translation 5 4', 'Other 1 1');
  // twenty letters is the widest name: with its next word the upper line comes to sixteen, which had room, or to seventeen, which had none
  const wide = `${'w'.repeat(20)} 9 8`; same(wide, 'Abcdefghijk 5 4', 'lmno'); assert.deepEqual(whole(wide, 'Abcdefghijkl 5 4', 'lmno'), [wide, 'Abcdefghijkl lmno 5 4', '']); assert.deepEqual(whole(wide, 'Abcdefghijkl', 'lmno 5 4'), [wide, '', 'Abcdefghijkl lmno 5 4']); same(wide, 'Abcdefghijk', 'lmno 5 4');
});
test('whole: figures with no name, and words that are taken once', () => {
  assert.deepEqual(whole('Net assets', '5 4'), ['', 'Net assets 5 4']); assert.deepEqual(whole('5 4', 'Net assets'), ['5 4', 'Net assets'], 'a name stands above'); assert.deepEqual(whole('Stocks 5 4', '5 4'), ['Stocks 5 4', '5 4']); assert.deepEqual(whole('£ £', '5 4'), ['£ £', '5 4']);
  assert.deepEqual(whole('Creditors: amounts falling due within one (5) (4)', 'year', '3 2'), [`${DUE} (5) (4)`, '', '3 2'], 'the end of one name is not the whole of the next'); assert.deepEqual(whole('Net assets', '2026 2025', '5 4'), ['Net assets', '2026 2025', '5 4'], 'a heading of years is neither'); assert.deepEqual(whole('At the end of 2026 and of', 'year 5'), ['At the end of 2026 and of', 'year 5'], 'one figure compares nothing');
  assert.deepEqual(whole('Net assets at', '31 March 2026 2025'), ['Net assets at', '31 March 2026 2025']); const long = `${'a'.repeat(158)} b`; assert.deepEqual(whole(long, '5 4'), [long, '5 4'], 'a sentence is no name'); assert.deepEqual(whole(long.slice(1), '5 4'), ['', `${long.slice(1)} 5 4`]);
  assert.deepEqual(whole(`${long} 5 4`, 'and so on'), [`${long} 5 4`, 'and so on']); assert.deepEqual(whole(`${long.slice(1)} 5 4`, 'and so on'), [`${long.slice(1)} and so on 5 4`, '']);
});
test('whole: the edge is that of the names near by, on the same page', () => {
  const far = 'w'.repeat(60), gap = (n) => Array(n).fill('x 1 1'), joined = (lines, page = [1]) => { const at = lines.indexOf('Total comprehensive 5 4'); return P.whole(page.length > 1 ? [{ n: 1, lines: lines.slice(0, page[1]) }, { n: 2, lines: lines.slice(page[1]) }] : [{ n: 1, lines }]).lines[at] !== lines[at]; };
  const pair = ['Total comprehensive 5 4', 'income for the year'];
  assert.equal(joined([`${far} 9 8`, ...gap(29), ...pair]), false, 'thirty lines above'); assert.equal(joined([`${far} 9 8`, ...gap(30), ...pair]), true); assert.equal(joined([...pair, ...gap(28), `${far} 9 8`]), false, 'and thirty below'); assert.equal(joined([...pair, ...gap(29), `${far} 9 8`]), true);
  assert.equal(joined([`${far} 9 8`, ...pair]), false); assert.equal(joined([`${far} 9 8`, ...pair], [1, 1]), true, 'another page has its own'); assert.equal(joined([`${far} 9`, ...pair]), true, 'a line with one figure is no row'); assert.equal(joined([far, ...pair]), true);
});
test('taken: a statement runs over the end of a page, and each line keeps its page and its place there', () => {
  const pages = [{ n: 4, state: 'text', lines: ['x', CASH, YEARS, 'Net cash from operating activities 5 4'] }, { n: 5, state: 'text', lines: ['Page 4', 'Net decrease in cash, cash equivalents and', 'restricted cash (3) (2)', 'Cash at end of year 9 8'] }];
  assert.deepEqual(P.taken(pages), { macro: [0, 0], flow: [2, 1], risk: [0, 0], lines: [
    { reader: 'flow', what: 'cash from operations', way: 1, page: 4, row: 4, statement: 'flow', label: 'Net cash from operating activities', now: 5, before: 4 },
    { reader: 'flow', what: 'change in cash', way: -1, page: 5, row: 3, statement: 'flow', label: 'Net decrease in cash, cash equivalents and restricted cash', now: -3, before: -2 },
    { reader: 'flow', what: 'cash at the end', way: 1, page: 5, row: 4, statement: 'flow', label: 'Cash at end of year', now: 9, before: 8 }] });
  assert.deepEqual(P.whole(pages).page, [4, 4, 4, 4, 5, 5, 5, 5]); assert.deepEqual(P.taken([]), { macro: [0, 0], flow: [0, 0], risk: [0, 0], lines: [] }); assert.deepEqual(P.whole([]), { lines: [], page: [] });
  calmly(P);
});

test('places: each printed line is found on the web page, the first for the first', () => {
  const web = ['Balance Sheet', 'Creditors: amounts falling due within one year £(1,138) £(1,077)', 'Net assets 5 4', 'x', 'Net assets 5 4', 'Net assets 5 5'];
  assert.deepEqual(O.places(web, ['CAPITAL', 'Net assets 5 4', 'Creditors: amounts falling due within one year (1,138) (1,077)', 'NETASSETS 5 4', 'Net assets 5 4', 'Net assets 5 5']), [0, 3, 2, 5, 5, 6]); assert.deepEqual(O.places(web, ['Creditors: amounts falling due within one year 1,138 1,077']), [0], 'a bracket is not a space');
});
test('judged: a printed line is judged where it stands on the web page, and one that stands nowhere is wrong', () => {
  const T = (name, when, shown) => `<ix:nonFraction name="core:${name}" contextRef="${when}" scale="0">${shown}</ix:nonFraction>`, context = (id, end) => `<xbrli:context id="${id}"><xbrli:instant>${end}</xbrli:instant></xbrli:context>`, tr = (...cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
  const text = `<html><ix:header>${context('i', '2026-03-31')}${context('j', '2025-03-31')}</ix:header><body><p>Balance Sheet</p><table>${tr('', '2026', '2025')}${tr('Net assets', T('NetAssetsLiabilities', 'i', '50'), T('NetAssetsLiabilities', 'j', '40'))}${tr('Total liabilities', T('Other', 'i', '30'), T('Other', 'j', '20'))}${tr('Total equity', '7', '6')}</table></body></html>`, web = reader.rows(text);
  const line = (what, label, now, before, row) => ({ what, label, now, before, row }), judge = (paper, ...taken) => O.judged(text, paper, taken, reader, false), says = (r) => r.lines.map((l) => [l.what, l.verdict, l.by]);
  assert.deepEqual(web, ['Balance Sheet', '2026 2025', 'Net assets 50 40', 'Total liabilities 30 20', 'Total equity 7 6']);
  const paper = ['Page 1', 'Net assets 50 40', 'Total liabilities 30 20', 'Total equity 7 6', 'Net assets 50 20'], own = line('what is owned outright', 'Net assets', 50, 40, 2), owed = line('what is owed', 'Total liabilities', 30, 20, 3);
  const r = judge(paper, own, owed); assert.deepEqual(says(r), [['what is owned outright', 'right', 'its own tag'], ['what is owed', 'other', 'its own tag']]); assert.deepEqual(r.years, ['2026-03-31', '2025-03-31']); assert.deepEqual(r.there, { 'what is owned outright': true });
  assert.deepEqual(says(judge(paper, line('what is owned outright', 'Total equity', 7, 6, 4))), [['what is owned outright', 'unjudged', 'no tag']]);
  const lost = judge(paper, line('what is owned outright', 'Net assets', 50, 20, 5), owed); assert.deepEqual(says(lost), [['what is owed', 'other', 'its own tag'], ['what is owned outright', 'other', 'nowhere on the web page']]); assert.deepEqual(lost.lines[1], { what: 'what is owned outright', label: 'Net assets', now: 50, before: 20, by: 'nowhere on the web page', verdict: 'other', tags: [] }); assert.deepEqual(lost.there, { 'what is owned outright': false }, 'and the line that is there was not found');
  let n = 0; assert.equal(O.judged(text, paper, [own], { ...reader, rows: () => [...web, ...Array(n++).fill('')] }, false).lines, null, 'a page that cannot be lined up with its tags is judged by nothing');
  assert.deepEqual(O.alike([own, owed], [owed, { ...own, now: 51 }]), { of: 2, same: 1 }); assert.deepEqual(O.alike([own], [{ ...own, before: 41 }]), { of: 1, same: 0 }); assert.deepEqual(O.alike([own], [{ ...own, what: 'what is owed' }]), { of: 1, same: 0 }); assert.deepEqual(O.alike([own], [{ ...own, label: 'x' }]), { of: 1, same: 1 }); assert.deepEqual(O.alike([], [own]), { of: 0, same: 0 });
  calmly(O);
});

test('the fifth rule book: the fourth’s five on paper, and whether paper gives the web page’s line', () => {
  const kind = (right, other, there, found) => ({ right, other, there, found, unjudged: 0 }), book = (uk, us) => R.rulings5({ uk: { two: 100, read: 95, first: { read: 1, kinds: { a: kind(1, 1, 100, 1) } }, kinds: { a: kind(99, 1, 100, 95) }, alike: { of: 100, same: 97 }, ...uk }, us: { two: 20, read: 19, first: { read: 9, kinds: { a: kind(3, 4, 60, 3) } }, kinds: { a: kind(97, 3, 100, 90) }, alike: { of: 50, same: 49 }, ...us } });
  const rows = book({}, {}); assert.deepEqual(rows.map((r) => [r.id, r.predicted, r.verdict, r.count, r.of, r.need]), [[24, 'MET', 'MET', 99, 100, 99], [25, 'MET', 'MET', 95, 100, 95], [26, 'MET', 'MET', 97, 100, 97], [27, 'MET', 'MET', 90, 100, 90], [28, 'MET', 'MET', 114, 120, 114], [29, 'MET', 'MET', 146, 150, 146]]);
  assert.equal(new Set(rows.map((r) => r.says)).size, 6); assert.ok(rows.every((r) => /paper|print/.test(r.says))); assert.deepEqual(rows[5].detail, { uk: { of: 100, same: 97 }, us: { of: 50, same: 49 } }); assert.equal(R.ALIKE, 0.97); assert.deepEqual(rows[0].detail.first, { count: 1, of: 2 });
  assert.equal(book({ alike: { of: 100, same: 96 } }, { alike: { of: 50, same: 50 } })[5].verdict, 'NOT MET', 'in each register'); assert.equal(book({ alike: { of: 100, same: 100 } }, { alike: { of: 50, same: 48 } })[5].verdict, 'NOT MET'); assert.equal(book({ alike: { of: 0, same: 0 } }, {})[5].verdict, 'NOT MET', 'nothing read proves nothing'); assert.equal(book({ alike: { of: 1, same: 1 } }, { alike: { of: 1, same: 1 } })[5].verdict, 'MET');
  calmly(R, ['ALIKE']);
});
