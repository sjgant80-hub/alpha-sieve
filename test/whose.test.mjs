// whose.test.mjs — whose table it is, and for how long: made-up companies, each with a table that is not its own statement or a
// year that was broken in two
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/whose.mjs';
import * as A from '../src/accounts.mjs';
import { taken as sealed } from '../src/printed.mjs';
import { calmly } from './kit.mjs';

const YEAR = 'Year Ended December 31,', YEARS = '2026 2025', letters = (n) => `W${'ord w'.repeat(Math.ceil(n / 5)).slice(0, n - 2)}s`;
const MADE = ['Consolidated Statements of Operations', YEAR, YEARS, 'Total revenues 70 60', 'Operating income 9 8', 'Net income 7 6'];
const SHEET = ['Consolidated Balance Sheets', YEARS, 'Cash 12 9', 'Total assets 90 80', 'Total current liabilities 20 15', 'Total liabilities 50 45', 'Total stockholders’ equity 40 35', 'Total liabilities and equity 90 80'];
const CASH = ['Consolidated Statements of Cash Flows', YEAR, YEARS, 'Net cash provided by operating activities 9 8', 'Net change in cash 3 2', 'Cash at end of year 12 9'];
const OWN = [...MADE, ...SHEET, ...CASH], list = (lines) => A.items([{ n: 1, lines }]), own = (lines) => W.own(lines, list(lines));
/** what is read of a page: which line, and its two amounts */
const said = (r) => r.lines.map((l) => [l.what, l.now, l.before]), read = (...lines) => said(W.read([{ n: 1, lines }])), came = (...lines) => read(...lines).filter(([what]) => what === 'what came in');
const ALL = [['what came in', 70, 60], ['what operations made', 9, 8], ['what was left', 7, 6], ['cash from operations', 9, 8], ['change in cash', 3, 2], ['cash at the end', 12, 9], ['what is owed', 50, 45], ['what is owed within a year', 20, 15], ['what is owned outright', 40, 35]];
const same = (a, b, why) => assert.deepEqual([...a].map(String).sort(), [...b].map(String).sort(), why);

test('a report with nothing in it but its own statements is read as accounts.mjs reads it', () => {
  same(read(...OWN), ALL); const lines = OWN; assert.deepEqual(W.read([{ n: 1, lines }]), { ...A.evidence(list(lines)), broken: null }); assert.equal(own(lines).items.length, list(lines).length);
});
test('sheets: a balance sheet is known by its sum, from its total assets to the total that comes to the same', () => {
  const x = (row, label, now, before, statement = 'risk') => ({ row, label, now, before, statement, page: 1, table: 1 }), top = x(10, 'Total assets', 90, 80), end = x(20, 'Total liabilities and equity', 90, 80);
  assert.deepEqual(W.sheets([top, end]), [{ from: 10, to: 20 }]); assert.deepEqual(W.sheets([x(10, 'TOTAL ASSETS', 90, 80), x(20, 'TOTAL', 90, 80)]), [{ from: 10, to: 20 }]);
  assert.deepEqual(W.sheets(list(SHEET)), [{ from: 4, to: 8 }]);
  for (const [why, ...items] of [['nothing comes to it', top], ['one digit off this year', top, x(20, 'Total', 91, 80)], ['or last year', top, x(20, 'Total', 90, 81)], ['a total comes last', x(10, 'Total', 90, 80), x(20, 'Total assets', 90, 80)], ['the same row', top, x(10, 'Total', 90, 80)], ['no total', top, x(20, 'Subtotal', 90, 80)], ['a word that starts so', top, x(20, 'Totally', 90, 80)],
    ['net of something', x(10, 'Total assets, net', 90, 80), end], ['something first', x(10, 'Sub total assets', 90, 80), end], ['a company with nothing', x(10, 'Total assets', 0, 0), x(20, 'Total', 0, 0)], ['another statement’s total', top, x(20, 'Total', 90, 80, 'macro')], ['another statement’s assets', x(10, 'Total assets', 90, 80, 'flow'), end]]) assert.deepEqual(W.sheets(items), [], why);
  assert.deepEqual(W.sheets([top, x(129, 'Total', 90, 80)]), [{ from: 10, to: 129 }]); assert.deepEqual(W.sheets([top, x(130, 'Total', 90, 80)]), [], 'too far down to be the same sheet');
  assert.deepEqual(W.sheets([top, end, x(25, 'Total', 90, 80), x(50, 'Total assets', 7, 6), x(60, 'Total', 7, 6)]), [{ from: 10, to: 20 }, { from: 50, to: 60 }], 'the first that comes to it, sheet by sheet'); assert.deepEqual(W.sheets([x(10, 'Total assets', 5, 0), x(20, 'Total', 5, 0)]), [{ from: 10, to: 20 }], 'a first year');
});

const SUMMARY = ['Income Statement', YEARS, 'Total revenues 71 61', 'Operating income 9 8', 'Net income 7 6', 'Comprehensive income 8 5'], PROSE = [letters(100), letters(2500)];
test('own: what stands apart from the statements is not the company’s own', () => {
  assert.deepEqual(came(...SUMMARY, ...OWN), [['what came in', 71, 61]], 'close by it is one of them'); assert.deepEqual(came(...SUMMARY, ...PROSE, ...OWN), [['what came in', 70, 60]], 'a summary before them');
  same(read(...SUMMARY, ...PROSE, ...OWN), ALL); same(read(...OWN, ...PROSE, ...SUMMARY, ...CASH.map((l) => l.replace(' 9 8', ' 5 5'))), ALL, 'and what comes after');
  const by = (...prose) => came(...SUMMARY, ...prose, ...OWN)[0][1];
  assert.equal(by(letters(2500)), 71, 'so many letters are a few footnotes'); assert.equal(by(letters(2501)), 70, 'one more and they are the text of the report'); assert.equal(by(letters(1250), letters(1250)), 71); assert.equal(by(letters(1250), letters(1251)), 70);
  assert.equal(by(...Array(40).fill(letters(79))), 71, 'short lines are headings and notes'); assert.equal(by(...Array(31).fill(letters(80))), 71); assert.equal(by(...Array(32).fill(letters(80))), 70);
  assert.equal(by(letters(2000), 'Other 3 2', letters(2000)), 71, 'a row of figures between them begins the count again'); assert.equal(by(letters(2000), 'Other 3', letters(2000)), 70, 'one figure is no row');
  const after = (...prose) => said(W.read([{ n: 1, lines: [...MADE, ...SHEET, ...prose, ...CASH] }])).length; assert.equal(after(letters(2500)), 9); assert.equal(after(letters(2501)), 9, 'with no cash flow statement near it is no set, and every table counts');
  const far = [...OWN, letters(2501), 'Statement of Cash Flows', YEARS, 'Net cash provided by operating activities 5 5', 'Net change in cash 1 1']; same(read(...far), ALL);
  assert.deepEqual(came(...SUMMARY, ...PROSE, MADE[0], '2026', '2025', ...MADE.slice(3), ...SHEET, ...CASH), [['what came in', 70, 60]], 'its first line may be the first row of figures under the prose');
});
test('own: a kind of statement that comes round again is another company’s', () => {
  const parent = ['Balance Sheet', YEARS, 'Total assets 60 50', 'Total liabilities 20 15', 'Total equity 40 35', 'Total liabilities and equity 60 50'], next = ['Income Statement', YEARS, 'Total revenues 33 32', 'Net income 2 1'], rows = (lines) => own(lines).items.map((x) => x.label + x.now);
  assert.deepEqual(rows([...OWN, ...next]), rows(OWN)); assert.deepEqual(rows([...OWN, ...parent]), rows(OWN)); assert.deepEqual(rows([...MADE, ...SHEET, ...next, ...CASH]), rows(OWN), 'in the middle too');
  const more = ['Consolidated Statements of Comprehensive Income', YEAR, YEARS, 'Net income 7 6', 'Comprehensive income 8 5'], both = [...MADE, ...more, ...SHEET, ...CASH];
  same(read(...both), [...ALL, ['what was left, all told', 8, 5]], 'one that goes on with it is the company’s'); assert.equal(own(both).items.length, own(OWN).items.length + 2);
  assert.deepEqual(rows([...SHEET, ...MADE, ...more, ...CASH]).length, own(both).items.length, 'whichever comes first');
});
test('own: the first sheet with all three kinds round it is the one, and where there is none every table counts', () => {
  const lone = ['Balance Sheet of the Joint Venture', YEARS, 'Total assets 6 5', 'Total liabilities 4 3', 'Total equity 2 2', 'Total liabilities and equity 6 5'];
  same(read(...lone, ...PROSE, ...OWN), ALL); same(read(...lone, ...PROSE, ...OWN), read(...OWN)); assert.deepEqual(read(...lone), [['what is owed', 4, 3], ['what is owned outright', 2, 2]]);
  const unsummed = OWN.map((l) => l.replace('equity 90 80', 'equity 90 81')); assert.deepEqual(came(...SUMMARY, ...PROSE, ...unsummed), [['what came in', 71, 61]], 'a sheet that does not add up is none');
  assert.deepEqual(own(['Income Statement', YEARS, 'Stocks 5 4']).items, [], 'a table with no line the reader wants is nobody’s statement'); assert.deepEqual(own([]), { items: [], broken: null });
});

const long = (heading, n) => W.spans(heading, Array(n).fill(2026)), NONE = NaN;
test('spans: how long each column is, as its heading says', () => {
  for (const [heading, want] of [
    ['December 31, 2026 December 31, 2025', [12, 12]], ['', [12, 12]], [`${YEAR}\n2026 2025 2024`, [12, 12, 12]], ['Three Months Ended December 31,\n2026 2025', [3, 3]], ['For the periods ended\n2026 2025', [NONE, NONE]],
    ['31 March 15 months to 31 March\n2026 2025', [15, 15]], ['FOR THE YEAR ENDED 31 MARCH 2026\n31 March 15 months to 31 March\n2026 2025', [12, 15]], ['Year ended 11 month period ended', [12, 11]], ['11 months period 13 months period', [11, 13]], ['nine-month period ended Year ended', [9, 12]], ['Nine Months Ended Quarter Ended', [9, 3]],
    ['52 weeks ended 53 weeks ended', [12, 12]], ['13 weeks ended 52 weeks ended', [3, 12]], ['Fifty-Two Weeks Ended Fifty-Three Weeks Ended', [12, 12]], ['Thirty-nine weeks ended Fifty two weeks ended', [9, 12]], ['twenty six weeks ended Forty-eight weeks ended', [6, 11]], ['Nineteen months ended eighteen months ended', [19, 18]], ['One month ended Two months ended', [1, 2]],
    ['Year ended 31 March 2026 Period ended 31 March 2025', [12, NONE]], ['Period ended Year ended', [NONE, 12]], ['Quarters ended Years ended', [3, 12]],
    ['Period from July 3, 2025 (inception) through December 31, 2025 Year ended December 31, 2026', [6, 12]], ['Period from inception (July 3, 2025) through December 31, 2025 Year ended December 31, 2026', [6, 12]], ['Year Ended December 31, 2026 July 23, 2025 (the Commencement of the Trust’s Operations) to December 31, 2025', [12, 5]],
    ['Period from incorporation on 1st May 2025 to 31st March 2026 Year ended', [11, 12]], ['Period from 2nd January 2025 to 3rd April 2025 Year ended', [3, 12]], ['1.4.25 to 31.3.26 1.7.24 to 31.3.25', [12, 9]], ['1/7/24 to 31/3/26 1/7/23 to 30/6/24', [21, 12]], ['01.07.2024 until 31.03.2026 Year', [21, 12]], ['1 October 2024 - 31 March 2026 Year ended 30 September 2024', [18, 12]], ['1 October 2024 – 31 March 2026 Year', [18, 12]], ['1 October 2024—31 March 2026 Year', [18, 12]],
    ['Period From August 7 - December 31, Period From January 1 - August 6,', [5, 7]], ['Period from October 3 through December 31, 2025 Period from January 1 through October 2, 2025', [3, 9]], ['Period from November 1 to October 31, 2026 Period from November 2 to October 31, 2026', [12, 12]], ['Period from November 1 to October 30, 2026 Six months', [12, 6]], ['Dec. 1, 2025 to Feb. 28, 2026 Year', [3, 12]],
    ['Year to 31 March Period from 15 January 2025 to 31 March\n2026 2025', [12, NONE]], ['Period from 31 February 2025 to 1 May 2025 Year', [NONE, 12]], ['the yearly results of a quarterly report of a periodic kind', [12, 12]],
    ['1 March 2025 to 16 March 2025 Year', [1, 12]], ['1 March 2025 to 15 March 2025 Year', [0, 12]], ['31 December 2025 to 31 December 2025 Year', [0, 12]],
  ]) assert.deepEqual(long(heading, want.length), want, heading);
});
test('spans: a year’s name may stand over several columns, part of a year over its own', () => {
  assert.deepEqual(long('Period From August 7 - December 31, Period From January 1 - August 6, Year Ended December 31,\n2026 2026 2025 2024', 4), [5, 7, 12, 12]); assert.deepEqual(long('Years Ended December 31, Period from April 1, 2024 (inception) through December 31, 2024\n2026 2025 2024', 3), [12, 12, 9]);
  assert.deepEqual(long('Six months ended Year ended', 4), [6, 12, 12, 12]); assert.deepEqual(long('Six months ended Nine months ended', 3), [12, 6, 9], 'one with no name has a year'); assert.deepEqual(long('for the year ended 31 March 2026\nSix months Nine months', 2), [6, 9], 'the columns’ own names come last');
});

const broken = (above, years = YEARS, rows = ['Total revenues 70 60', 'Net income 7 6']) => own([...['Income Statement', ...above, years].filter((l) => l !== ''), ...rows]).broken;
test('own: a year that was broken in two is named, and what came in and went out in it is not compared', () => {
  const cut = OWN.map((l, i) => (i === 1 ? 'Year Ended Nine Months Ended' : l)), r = W.read([{ n: 1, lines: cut }]);
  assert.deepEqual(r.broken, [12, 9]); same(said(r), ALL.slice(6), 'the balance sheet stands: it is for a day'); assert.deepEqual([r.macro, r.flow], [[0, 0], [0, 0]].map((v, i) => [r.macro, r.flow][i] && v)); assert.ok(r.lines.every((l) => l.reader === 'risk'));
  assert.deepEqual(own(OWN.map((l, i) => (i === 15 ? 'Six Months Ended Year Ended' : l))).broken, [6, 12], 'the cash flow statement can say it as well'); assert.equal(own(OWN).broken, null);
  assert.deepEqual(broken(['Year ended Period ended']), [12, NaN]); assert.deepEqual(broken(['Period ended']), null, 'two of a kind'); assert.deepEqual(broken(['Six months ended']), null);
  assert.deepEqual(broken(['Year ended Six months ended'], YEARS, ['Total revenues 70 60', 'Stocks 7 6']), null, 'one line wanted is no statement'); assert.deepEqual(broken([], '', ['2026', '2025', 'Total revenues 70 60']), null);
  assert.deepEqual(own(['Balance Sheet', 'Year ended Six months ended', YEARS, 'Total liabilities 70 60', 'Net assets 7 6']).broken, null, 'a balance sheet is for a day');
});
test('own: which columns are this year’s and last year’s, and what stands over them', () => {
  assert.deepEqual(broken(['Six months ended Year ended'], '2025 2026'), [12, 6], 'the older first'); const PARTS = 'Period from October 3 to December 31, Period from January 1 to October 2,'; assert.deepEqual(broken([`${PARTS} Year ended`], '2026 2026 2025', ['Total revenues 1 70 60', 'Net income 1 7 6']), [9, 12], 'of two columns for one year the last');
  assert.deepEqual(broken([`Year ended ${PARTS}`], '2026 2025 2025', ['Total revenues 1 70 60', 'Net income 1 7 6']), [12, 9]); assert.deepEqual(broken(['Year ended Six months ended'], '2026 2025 2024', ['Total revenues 1 70 60', 'Net income 1 7 6']), null, 'the odd one is the year before last'); 
  assert.deepEqual(broken(['9 months to 31 December Year to 31 March'], '2025 2025'), [9, 12], 'two periods that ended in one year');
  assert.deepEqual(broken(['Year ended Six months ended', 'as told to us for the periods presented.']), [12, 6], 'a sentence is no heading'); assert.deepEqual(broken(['Year ended', 'for each of the periods shown:']), null); assert.deepEqual(broken(['Year ended', 'for each of the periods shown;']), null);
  assert.deepEqual(broken(['For the year ended 31 March 2026', 'Period ended 31 March 2025'], ''), [12, NaN], 'each column on a line of its own');
  const over = (n) => broken(['Year ended Six months ended', ...Array(n).fill('Note'), 'Audited']); assert.deepEqual(over(5), [12, 6]); assert.deepEqual(over(6), null, 'too far above to be about them, and a title so far off is none');
  const under = (n) => broken(['Year ended Six months ended'], YEARS, [...Array(n).fill('Goods'), 'Total revenues 70 60', 'Net income 7 6']); assert.deepEqual(under(7), [12, 6]); assert.deepEqual(under(8), null, 'nine lines above the first row, and no more');
  assert.deepEqual(own(['Consolidated Statements of', 'Operations', 'Year ended Six months ended', YEARS, 'Total revenues 70 60', 'Net income 7 6']).broken, [12, 6], 'a title in two parts'); assert.deepEqual(broken(['Year ended Year ended'], YEARS, ['Profit for the period 7 6', 'Total revenues 70 60']), null, 'the rows themselves are no heading');
  assert.deepEqual(own(['The six months to June were wet', ...MADE]).broken, null, 'what stands above the title is not about the table'); assert.deepEqual(own(['Six months of rain fell', 'Income Statement', YEARS, 'Total revenues 70 60', 'Net income 7 6']).broken, null);
});

const kept = (statement, ...rows) => W.read([{ n: 1, lines: [statement, YEARS, ...rows] }]).lines.map((l) => `${l.what}: ${l.label} ${l.now}`), INCOME = 'Income Statement', BALANCE = 'Balance Sheet', FLOW = 'Cash Flow Statement', OPS = 'Net cash provided by operating activities 9 8';
test('own: a line with the name of one wanted that is something else', () => {
  const cash = (...rows) => kept(FLOW, OPS, ...rows).filter((l) => l.startsWith('change')).map((l) => l.slice(16));
  for (const name of ['Change in cash due to exchange rates', 'Decrease in cash overdraft', 'Increase in cash held at the exchange', 'Increase in cash held by the trust', 'Change in cash held for sale', 'Change in cash held-for-sale', 'Change in cash classified as assets held', 'Decrease in cash on disposal of a business', 'Decrease in cash disposed of', 'Change in cash of a divested unit', 'Change in cash from deconsolidation', 'Change in cash from businesses acquired']) assert.deepEqual(cash(`${name} 1 1`, 'Net change in cash 3 2'), ['Net change in cash 3'], name);
  assert.deepEqual(cash('Net change in cash held for others 3 2'), ['Net change in cash held for others 3'], 'the only one there is'); assert.deepEqual(cash('Net change in cash held for others 3 2', 'Change in cash 4 3'), ['Change in cash 4']); assert.deepEqual(cash('Change in cash held for others 3 2'), [], 'unless it is not even a net one');
  const income = (...rows) => kept(INCOME, 'Total revenues 70 60', ...rows, 'Net income 7 6').slice(1, -1);
  assert.deepEqual(income('Total operating income 70 60', 'Total operating expenses 50 40', 'Operating income 20 20'), ['what it cost: Total operating expenses 50', 'what operations made: Operating income 20'], 'over the costs it is what came in'); assert.deepEqual(income('Total operating expenses 50 40', 'Total operating income 20 20'), ['what it cost: Total operating expenses 50', 'what operations made: Total operating income 20']);
  assert.deepEqual(income('Operating income 20 20', 'Total other expense 3 3'), ['what operations made: Operating income 20']); assert.deepEqual(income('Total other expenses 3 3', 'Operating income 20 20').length, 2, 'over it, it is one');
  const owed = (...rows) => kept(BALANCE, ...rows); const due = 'Total current liabilities 20 15', total = 'Total liabilities 50 45';
  assert.deepEqual(owed(due, 'Non-current liabilities 30 30', total).length, 3); assert.deepEqual(owed(due, 'Non-current liabilities 4 30', total).length, 2, 'one line of the later part'); assert.deepEqual(owed(due, 'Non-current liabilities 30.5 30', total).length, 3, 'to one part in a hundred'); assert.deepEqual(owed(due, 'Non-current liabilities 30.6 30', total).length, 2); assert.deepEqual(owed(due, 'Non-current liabilities 29.4 30', total).length, 2);
  assert.deepEqual(owed(due, 'Non-current liabilities 4 30').length, 2, 'with no total to hold it to'); assert.deepEqual(owed('Non-current liabilities 4 30', total).length, 2);
});
test('own: debt above the total due within a year is only part of it, when there is more below', () => {
  const debt = (...rows) => kept(BALANCE, ...rows).filter((l) => l.startsWith('borrowings')).map((l) => l.slice(12)), due = 'Total current liabilities 20 15', total = 'Total liabilities 50 45';
  assert.deepEqual(debt('Long-term debt 2 1', due, 'Long-term debt, net 9 8', total), ['Long-term debt, net 9']); assert.deepEqual(debt('Long-term debt 2 1', due, total), ['Long-term debt 2'], 'with none below it is all there is'); assert.deepEqual(debt('Long-term debt 2 1', due, total, 'Long-term debt 9 8'), ['Long-term debt 2'], 'what is below everything owed is a note');
  assert.deepEqual(debt('Long-term debt 2 1', 'Long-term debt 9 8', total), [], 'two of one name are two parts of the company'); assert.deepEqual(debt('Long-term debt 2 1', 'Borrowings 9 8', total), ['Long-term debt 2']); assert.deepEqual(debt('Long-term debt 2 1', total), ['Long-term debt 2']); assert.deepEqual(debt('Long-term debt 2 1', 'Long-term debt 9 8', 'Net assets 1 1'), ['Long-term debt 2'], 'with nothing said of all that is owed there is no telling');
});
test('read: every line has its page, and its place on that page', () => {
  const at = (pages) => W.read(pages).lines.filter((l) => /came in|owned outright/.test(l.what)).map((l) => [l.page, l.row]);
  assert.deepEqual(at([{ n: 4, lines: OWN }]), [[4, 4], [4, 13]]); assert.deepEqual(at([{ n: 4, lines: MADE }, { n: 7, lines: [] }, { n: 9, lines: [...SHEET, ...CASH] }]), [[4, 4], [9, 7]]);
});

const print = (...pages) => pages.map((lines, i) => ({ n: i + 1, state: 'text', lines }));
test('tidy: a footnote that ran into a name is taken out of it', () => {
  const lines = (...rows) => W.tidy(print([FLOW, YEARS, ...rows])).lines.slice(2);
  assert.deepEqual(lines('Net change in cash (1) Certain amounts were moved 3 2'), ['Net change in cash 3 2']); assert.deepEqual(lines('Net change in cash (a) Certain amounts were 1,756.8 or so (3) 2'), ['Net change in cash (3) 2']);
  for (const row of ['Net change in cash (1) of 3 2', 'Net change in cash (12) Certain 3 2', 'A name of no use (1) Certain amounts 3 2', 'Net change in cash (1) Certain amounts 3', 'See Net change in cash (1) Certain amounts 3 2']) assert.deepEqual(lines(row), [row], row);
  const pages = print([FLOW, YEARS, OPS], ['Net change in cash 3 2']); assert.deepEqual(W.tidy(pages), { lines: [FLOW, YEARS, OPS, 'Net change in cash 3 2'], page: [1, 1, 1, 2], row: [1, 2, 3, 1] });
});
test('taken: a print is read as the web page is, wherever its pages end', () => {
  const pages = print([...SUMMARY, ...PROSE], [...MADE, ...SHEET.slice(0, 5)], [...SHEET.slice(5), ...CASH]), r = W.taken(pages); same(said(r), ALL); assert.equal(r.broken, null);
  assert.deepEqual(r.lines.filter((l) => /came in|owned outright/.test(l.what)).map((l) => [l.page, l.row]), [[2, 4], [3, 2]]);
  assert.deepEqual(said(W.taken(print([FLOW, YEARS, OPS, 'Net change in cash (1) Certain amounts were moved 3 2']))), [['cash from operations', 9, 8], ['change in cash', 3, 2]]);
});
test('taken: a statement whose title was not printed goes by the same rules', () => {
  const bare = ['Notes', 'Year ended Year ended', YEARS, 'Turnover 70 60', 'Administrative expenses 5 4', 'Operating profit 9 8', 'Profit for the financial year 7 6'], cut = bare.map((l) => l.replace('ended Year', 'ended Six months')), BS = ['Balance Sheet', YEARS, 'Net assets 7 6', 'Creditors: amounts falling due within one year 5 4'];
  assert.deepEqual(said(W.taken(print(bare))), [['what came in', 70, 60], ['what operations made', 9, 8], ['what was left', 7, 6]]); assert.deepEqual(said(W.taken(print(bare))), said(sealed(print(bare)))); assert.equal(W.taken(print(bare)).broken, null);
  assert.deepEqual(W.taken(print(cut)).broken, [12, 6]); assert.deepEqual(said(W.taken(print(cut))), []); same(said(W.taken(print(BS, bare))), said(sealed(print(BS, bare)))); assert.equal(said(W.taken(print(BS, bare))).length, 5); assert.deepEqual(W.taken(print(bare)).lines.map((l) => l.row), [4, 6, 7]);
  const over = (...lines) => W.taken(print(['Year ended Six months ended', ...lines, ...bare.slice(2)])).broken; assert.deepEqual(over(), [12, 6]); assert.deepEqual(over(letters(79)), [12, 6]); assert.equal(over(letters(80)), null, 'a sentence is no heading'); assert.equal(over('Stocks 5 4'), null, 'nor is a row of figures'); assert.deepEqual(over('Note 5'), [12, 6]);
  assert.deepEqual(over(...Array(6).fill('Notes')), [12, 6]); assert.equal(over(...Array(7).fill('Notes')), null, 'seven lines over the years, and no more'); assert.deepEqual(said(W.taken(print(bare.slice(2)))), said(W.taken(print(bare))), 'or none');
  const after = W.taken(print(SHEET, bare)); same(said(after), said(sealed(print(SHEET, bare)))); assert.deepEqual(after.lines.filter((l) => l.reader === 'macro').map((l) => [l.page, l.row]), [[2, 4], [2, 6], [2, 7]], 'on a page after a longer one');
  assert.deepEqual(said(W.taken(print(['Nothing to see', 'here'], []))), []);
});
test('whatever it is given, it answers', () => {
  calmly(W); let seed = 7; const some = (l) => { seed = (seed * 48271) % 2147483647; return l[seed % l.length]; }, words = [...OWN, ...SUMMARY, ...PROSE, 'Year ended Six months ended', '2026 2026 2025', 'Net change in cash (1) Certain 3 2', '', '(', 'Total assets 0 0', '1 October 2024 to 31 March'];
  for (let k = 0; k < 120; k++) {
    const pages = print(...Array.from({ length: 1 + (k % 3) }, () => Array.from({ length: k % 40 }, () => some(words)))), flat = pages.flatMap((p) => p.lines), all = list(flat), o = W.own(flat, all), rows = new Set(all);
    assert.ok(o.items.every((x) => rows.has(x))); assert.ok(o.broken === null || (o.broken.length === 2 && o.items.every((x) => x.statement === 'risk'))); for (const f of [W.read, W.taken]) { const r = f(pages); assert.ok(r.lines.every((l) => pages[l.page - 1].lines[l.row - 1] !== undefined), `${k}`); }
  }
});
