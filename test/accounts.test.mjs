// accounts.test.mjs — British and American accounts as their authors lay them out: every company and every figure here is made up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/accounts.mjs';
import { calmly } from './kit.mjs';

const row = (...cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
/** the lines of one statement, as [label, now, before]: a title, a heading, then what is given */
const read = (title, heading, ...lines) => A.items([{ n: 1, lines: [title, heading, ...lines] }]).map((x) => [x.label, x.now, x.before]);
const sheet = (...lines) => read('Balance Sheet', '2026 2025', ...lines), noted = (...lines) => read('Balance Sheet', 'Notes 2026 2025', ...lines);
const found = (title, ...lines) => A.evidence(A.items([{ n: 1, lines: [title, '2026 2025', ...lines] }]));
/** what a single line is taken for, or null */
const what = (title, line) => found(title, line).lines[0]?.what ?? null;
const PROFIT = 'Statement of Income', CASH = 'Statement of Cash Flows', SHEET = 'Balance Sheet';

test('rows: a row of a table is one line, whatever its cells are built from', () => {
  assert.deepEqual(A.rows(`<table>${row('<p>Net assets</p>', '<div>1,200</div>', '<p>(</p><p>900</p><p>)</p>')}${row('Stock', '7', '8')}</table><p>after</p><p>that</p>`), ['Net assets 1,200 ( 900 )', 'Stock 7 8', 'after', 'that']);
  assert.deepEqual(A.rows(`<table><tr><td><table>${row('inner', '1', '2')}</table></td><td><p>outer</p><p>3</p></td></tr></table><p>x</p><p>y</p>`), ['inner 1 2', 'outer 3', 'x', 'y'], 'a table inside a cell');
  assert.deepEqual(A.rows('</tr><p>one</p><p>two</p>'), ['one', 'two'], 'an end with no beginning');
  assert.deepEqual(A.rows('<TABLE><TR><TD>Net<P>assets</P></TD></TR></TABLE><P>next</P>'), ['Net assets', 'next']);
  assert.deepEqual(A.rows('<h2>Balance <b>S</b><span class="x">heet</span></h2><p>net<br>assets</p><ul><li>one</li><li>two</li></ul>'), ['Balance Sheet', 'net', 'assets', 'one', 'two'], 'a tag inside a word does not break it');
  assert.deepEqual(A.rows('<p>at<ix:nonNumeric name="a">tached</ix:nonNumeric> <i>and</i> not</p>'), ['attached and not']); assert.deepEqual(A.rows('<p>5<b>6</b> a<td>b</td></p>'), ['5 6 a b'], 'only between letters, and only a tag that stands in a line');
  assert.deepEqual(A.rows('<ix:header><p>hidden 1</p></ix:header><p title="Creditors_>1">seen</p><p title=\'a>b\'>2nd</p><IX:HEADER>x</IX:HEADER>'), ['seen', '2nd'], 'what a page hides is not read, nor a > in a quoted name');
});

test('rows: where each cell has a line of its own, its figures come back to it, and a page number does not', () => {
  assert.deepEqual(A.rows('<p>Net assets</p><p>£</p><p>1,200</p><p>( 900 )</p><p>Stock</p><p>-</p><p>7.5</p>'), ['Net assets £ 1,200 ( 900 )', 'Stock - 7.5']);
  assert.deepEqual(A.rows(`<table>${row('Net assets')}${row('1,200')}${row('900')}${row('Cash', '5', '4')}</table><p>87</p><p>Notes</p>`), ['Net assets 1,200 900', 'Cash 5 4', '87', 'Notes']);
  assert.deepEqual(A.rows(`<p>12</p><table>${row('', '')}${row('Cash', '5', '4')}${row(' ')}</table><p>87</p>`), ['12', 'Cash 5 4', '87'], 'an empty row is no line'); assert.deepEqual(A.rows('<p>a</p><p>£ 5</p><p>(£6)</p><p>7 of 8</p>'), ['a £ 5 (£6)', '7 of 8']);
  assert.deepEqual(A.rows(''), []); assert.deepEqual(A.rows('plain'), ['plain']);
});

test('heads: the year of each column, however the date is written', () => {
  const cases = [
    ['2026 2025', [2026, 2025]], ['Notes 2026 £ 2025 £', [2026, 2025]], ['31.3.26 31.3.25', [2026, 2025]], ['31/03/2026 31/03/2025', [2026, 2025]], ['30-11-26 30-11-25', [2026, 2025]], ['2026-03-31 2025-03-31', [2026, 2025]],
    ['31 March 2026 31 March 2025', [2026, 2025]], ['31st Mar 26 1st April 25', [2026, 2025]], ['December 31, 2025 December 31, 2024', [2025, 2024]], ['Sept. 28 2025 Sep 29, 2024', [2025, 2024]], ['31-Dec-2025 31-Dec-2024', [2025, 2024]],
    ['Year to 31 March 2026 Year to 31 March 2025', [2026, 2025]], ['1 April 2025 to 31 March 2026 1 April 2024 to 31 March 2025', [2026, 2025]], ['1.4.25 - 31.3.26 1.4.24 until 31.3.25', [2026, 2025]], ['2026 2025 2026 2025', [2026, 2025, 2026, 2025]], ['2025 2024 2023', [2025, 2024, 2023]],
    ['Vs Property Ltd 31 March 2026 2026 2025', [2026, 2026, 2025]], ['Company number 02025111 2026 2025', [2026, 2025]], ['Registered number: SC202511 31 March 2026 31 March 2025', [2026, 2025]], ['Registration No. 2024 2026 2025', [2026, 2025]], ['1999 1998', [1999, 1998]],
  ];
  for (const [line, want] of cases) assert.deepEqual(A.heads(line), want, line);
  for (const line of ['2026', '31 March 2026', '2026 2026', '2025 Increase (Decrease) from 2024', '2025 Change from 2024', '2026 vs. 2025', '2026 versus 2025', 'Total assets 2026 2025 1,000', 'Net debt 2026 2025 100', 'Growth 2026 2025 1.5', 'It fell in 2026 and rose in 2025.', 'shares at December 31, 2025 and 2024, respectively 83.1 92.5 91.8', 'Treasury stock 1 92.5 91.8 90.4', '', 'nothing',
    `in ${'some words '.repeat(7)}2026 and 2025`]) assert.deepEqual(A.heads(line), [], line);
  assert.deepEqual(A.heads(`${'some words '.repeat(7)}2026 2025`), [2026, 2025], 'fourteen words are still a heading'); assert.deepEqual(A.heads(`${'some words '.repeat(7)}a b 2026 2025`), [2026, 2025], 'a letter is no word');
});

test('figures: what a line ends in, with brackets, money signs and dashes as they are printed', () => {
  const cases = [
    ['Net assets 1,200 900', 'Net assets', ['1,200', '900']], ['Net liabilities ( 1,200 ) £( 900 )', 'Net liabilities', ['(1,200)', '(900)']], ['Stock - 7.5', 'Stock', ['-', '7.5']], ['Tax – nil', 'Tax', ['–', 'nil']], ['Loss -5 — $4', 'Loss', ['-5', '—', '4']], ['Debt €1,234,567.89 0', 'Debt', ['1,234,567.89', '0']],
    ['Page 12,34', 'Page 12,34', []], ['words only', 'words only', []], ['5 4', '', ['5', '4']], ['Note 3a 5', 'Note 3a', ['5']], ['1234,567', '1234,567', []], ['Net (loss) 5', 'Net (loss)', ['5']],
    ['Debt, net of discounts of $ 10,548 and $ 12,128 539,452 530,997', 'Debt, net of discounts of 10,548 and 12,128', ['539,452', '530,997']], ['between 5 and 6', 'between 5 and', ['6']], ['Cash and 5 4', 'Cash and', ['5', '4']], ['Sales of 5 and brand 5 4', 'Sales of 5 and brand', ['5', '4']],
  ];
  for (const [line, label, list] of cases) assert.deepEqual(A.figures(line), { label, list }, line);
});

test('items: one figure for every column, and none that could be read two ways', () => {
  assert.deepEqual(A.items([{ n: 7, lines: ['x', 'Balance Sheet', '2026 2025', 'Net assets 5 4'] }]), [{ page: 7, row: 4, table: 1, statement: 'risk', label: 'Net assets', now: 5, before: 4 }]);
  assert.deepEqual(sheet('Net assets ( 5 ) -4', 'Stock - nil', 'Cash 1.5 2', 'Debt 5', 'Loans 1 2 3 4', '6 7', 'Fixed assets'), [['Net assets', -5, -4], ['Stock', 0, 0], ['Cash', 1.5, 2]], 'too few, too many, and no name are left out');
  assert.deepEqual(read('Balance Sheet', '2025 2026', 'Net assets 4 5'), [['Net assets', 5, 4]], 'the older year first'); assert.deepEqual(read('Balance Sheet', '2026 2025 2024', 'Net assets 5 4 3'), [['Net assets', 5, 4]]);
  // a note's number before the figures
  assert.deepEqual(noted('Debtors 6 1,200 900', 'Creditors 7 5 4', 'Stock 0 1,200 900', 'Loans 100 1,200 900'), [['Debtors', 1200, 900], ['Creditors', 5, 4]], 'a note is numbered from 1 to 99');
  assert.deepEqual(noted('Tax 7 1,200', 'Cash 7 99', 'Stock - 1,200', 'Fees 7 -', 'Loans 1,200 7'), [['Cash', 7, 99], ['Stock', 0, 1200], ['Fees', 7, 0], ['Loans', 1200, 7]], 'a note and one figure, or two figures?'); assert.deepEqual(sheet('Tax 7 1,200'), [['Tax', 7, 1200]], 'with no column of notes there is no doubt');
  assert.deepEqual(noted('Tax 7 100'), []); assert.deepEqual(noted('Tax 9 1,200'), []); assert.deepEqual(noted('Tax 10 1,200'), [['Tax', 10, 1200]]); assert.deepEqual(noted('Debtors 12 5 4', 'Tax 21 1,200', 'Cash 22 1,200'), [['Debtors', 5, 4], ['Cash', 22, 1200]], 'the notes have not got near 22');
  assert.deepEqual(A.items([{ n: 1, lines: ['Balance Sheet', '2026 2025', 'Notes £ £', 'Tax 7 1,200'] }]), [], 'the notes named under the years'); assert.deepEqual(A.items([{ n: 1, lines: ['Balance Sheet', 'Note', '2026 2025', 'Tax 7 1,200'] }]), []);
  assert.deepEqual(A.items([{ n: 1, lines: ['Balance Sheet', 'Notes 2026 2025', 'Debtors 30 5 4', 'Balance Sheet', 'Notes 2026 2025', 'Tax 12 1,200'] }]).map((x) => x.label), ['Debtors', 'Tax'], 'each statement counts its notes afresh');
  assert.deepEqual(sheet('Debt (2) 5 4', 'Loans (1,234) 5 4', 'Bonds (0) 5 4'), [['Debt', 5, 4]], 'a footnote’s mark is no figure');
  assert.deepEqual(sheet(`Net ${'long '.repeat(80)}5 4`), []); assert.equal(sheet(`Net ${'long '.repeat(78)}5 4`).length, 1); assert.deepEqual([395, 396].map((n) => sheet(`N${'x'.repeat(n)} 5 4`).length), [1, 0], 'a line of 400 characters is the longest');
});

test('items: a quarter beside the year is left out, and a line that names two amounts of its own is read past them', () => {
  const read = (...lines) => A.items([{ n: 1, lines: [PROFIT, ...lines, 'Net income 1 2 3 4', 'Net loss 6 5'] }]).map((x) => [x.label, x.now, x.before]), two = [['Net loss', -6, -5]], whole = [['Net income', 1, 2], ...two];
  assert.deepEqual(read('2025 2024 2025 2024'), whole, 'a group beside its parent'); for (const part of ['Three months ended December 31, Year ended December 31,', 'SIX MONTHS ENDED', 'Nine months', 'Fourth quarter Year', 'Quarters']) assert.deepEqual(read(part, '2025 2024 2025 2024'), [], part); assert.deepEqual(read('Three months ended', '2025 2024 2025 2024', 'Net sales 1 2 3 4', 'Year ended', '2025 2024'), two, 'until the next heading');
  assert.deepEqual(read('Three months ended', 'a', '2025 2024 2025 2024'), []); assert.deepEqual(read('Three months ended', 'a', 'b', '2025 2024 2025 2024'), whole, 'it stands right above its columns'); assert.deepEqual(read('Three months ended 2025 2024 2025 2024'), []); assert.deepEqual(read('Nine months ended', '2025 2024'), two, 'a first year may be a short one'); assert.deepEqual(read('Headquarters', '2025 2024 2025 2024'), whole);
});

test('items: names as their authors qualify them', () => {
  const label = (line) => sheet(`${line} 5 4`)[0][0];
  const cases = [['(Loss)/profit for the year', 'profit for the year'], ['Profit/(loss) for the year', 'Profit for the year'], ['Profit / (loss) for the year', 'Profit for the year'], ['Profit/loss for the year', 'Profit for the year'], ['Net assets (liabilities)', 'Net assets'], ['Net assets/(liabilities)', 'Net assets'],
    ['Net (decrease) in cash', 'Net decrease in cash'], ['(Loss) for the year', 'Loss for the year'], ['(Deficit) after tax', 'Deficit after tax'], ['Net increase (decrease) in cash', 'Net increase in cash'], ['Net increase/(decrease) in cash', 'Net increase in cash'], ['Net (Decrease) Increase in Cash', 'Net Increase in Cash'], ['Net income (loss) for the year', 'Net income for the year'],
    ['Net assets (Note 12)', 'Net assets'], ['Debtors note 6', 'Debtors'], ['Debtors Notes 6, 7 and 8', 'Debtors'], ['Fees 8,9', 'Fees'], ['Fees 8a & 9b', 'Fees'], ['Net assets . . . . :', 'Net assets'], ['Total net assets', 'Total net assets']];
  for (const [line, want] of cases) assert.equal(label(line), want, line);
  assert.deepEqual(sheet('Creditors', 'Amounts falling due within one year 5 4', 'DEBTORS', 'Amounts falling due within one year 3 2', 'Current liabilities', 'Bank 1 2').map((x) => x[0]), ['Creditors Amounts falling due within one year', 'DEBTORS Amounts falling due within one year', 'Bank'], 'whose amounts they are stands on the line above');
  assert.deepEqual(sheet('Creditors', 'Trade 5 4', 'Amounts falling due within one year 3 2').map((x) => x[0]), ['Creditors Trade', 'Amounts falling due within one year'], 'and only on the line above');
});

test('items: the columns of a group and its parent, of funds and their total, and of a heading on two lines', () => {
  assert.deepEqual(read('Balance Sheet', 'Group 2026 Group 2025 Company 2026 Company 2025', 'Net assets 9 8 5 4'), [['Net assets', 9, 8]]);
  assert.deepEqual(read('Balance Sheet', 'Unrestricted 2026 Restricted 2026 Total 2026 Total 2025', 'Net assets 3 4 7 6'), [['Net assets', 7, 6]]); assert.deepEqual(read('Balance Sheet', '2025 2025 2024 2024', 'Net assets 1 2 3 4'), [['Net assets', 2, 4]]);
  assert.deepEqual(read('Balance Sheet', '2026 2025', 'Unrestricted Restricted Total Total', 'fund funds funds funds', 'Net assets 3 4 7 6', 'Cash 5 4'), [['Net assets', 7, 6], ['Cash', 5, 4]], 'two years over four columns');
  assert.deepEqual(read('Balance Sheet', '2026 2025', 'Unrestricted funds Restricted funds Total funds Total funds', 'Net assets 3 4 7 6'), [['Net assets', 7, 6]]); assert.deepEqual(read('Balance Sheet', '2026 2025 2024', 'General Total Total', 'Net assets 3 4 7'), [['Net assets', 3, 4]], 'three years are three columns');
  assert.deepEqual(read('Balance Sheet', '2026 2025', 'Grand totals', 'Net assets 3 4 7 6'), []);
  const two = (...heading) => A.items([{ n: 1, lines: ['Balance Sheet', ...heading, 'Net assets 5 4'] }]).map((x) => [x.now, x.before]);
  assert.deepEqual(two('31 March 2026', '1 April 2025'), [[5, 4]]); assert.deepEqual(two('2026 £', '2025 £'), [[5, 4]]); assert.deepEqual(two('Note', '2026 £', 'Notes 2025 £'), [[5, 4]]);
  assert.deepEqual(two('31 March 2026', 'as restated', '1 April 2025'), []); assert.deepEqual(two('At 31 March 2026', '1 April 2025'), []); assert.deepEqual(two('1 April 2026', 'At 31 March 2025'), []); assert.deepEqual(two('2026', '2026'), []);
  assert.deepEqual(A.items([{ n: 1, lines: ['1 April 2025', 'Balance Sheet'] }, { n: 2, lines: ['31 March 2026', 'Balance Sheet', 'Net assets 5 4'] }]), [], 'a page stands by itself');
});

test('items: a statement begins at its title, near its years, and ends where the notes or the equity begin', () => {
  const kind = (...lines) => A.items([{ n: 1, lines }]).map((x) => x.statement);
  for (const [title, want] of [['Statement of cash flows', 'flow'], ['CASHFLOW STATEMENT', 'flow'], ['Cash Flow', 'flow'], ['Balance sheets', 'risk'], ['Statement of financial position', 'risk'], ['Statements of Condition', 'risk'], ['Consolidated Statements of Comprehensive Loss', 'macro'], ['Statement of losses', 'macro'],
    ['Statement of Financial Activities', 'macro'], ['Income and expenditure account', 'macro'], ['Profit & Loss Account', 'macro'], ['Profit and loss account', 'macro'], ['Income Statement', 'macro'], ['Statement of Comprehensive Income', 'macro'], ['Consolidated statements of operations', 'macro'], ['Statement of earnings', 'macro']]) assert.deepEqual(kind(title, '2026 2025', 'Other 5 4'), [want], title);
  for (const title of ['Statement of (Loss) Income', 'STATEMENTS OF INCOME (LOSS)', 'Balance Sheet:', 'The balance sheet of the group set out:']) assert.equal(kind(title, '2026 2025', 'Other 5 4').length, 1, title);
  for (const words of ['Free cash flow', 'Free cash flows and what we do with them', 'The balance sheet of the group is set out:', 'Our balance sheet is strong;']) assert.deepEqual(kind(words, '2026 2025', 'Other 5 4'), [], words);
  assert.deepEqual(kind('Statement of Comprehensive', 'Income', '2026 2025', 'Other 5 4'), ['macro'], 'a title on two lines'); assert.deepEqual(kind('Statement of Comprehensive', '5 4', 'Income', '2026 2025', 'Other 5 4'), []);
  assert.deepEqual(kind('2026 2025', 'Other 5 4'), []); assert.deepEqual(kind('Balance Sheet', 'Other 5 4'), []); assert.deepEqual(kind('Our balance sheet is strong.', '2026 2025', 'Other 5 4'), [], 'a sentence is no title'); assert.deepEqual(kind(`Balance Sheet ${'x'.repeat(146)}`, '2026 2025', 'Other 5 4'), []); assert.deepEqual(kind(`Balance Sheet ${'x'.repeat(145)}`, '2026 2025', 'Other 5 4'), ['risk']);
  assert.deepEqual(kind('Balance Sheet', '2026 2025', 'Other 5 4', 'Income statement charge 1,000 900', 'More 5 4', 'Income statement 12', '2026 2025', 'Last 5 4'), ['risk', 'risk', 'risk', 'macro'], 'a line with money in it is no title, one with a page number is');
  const far = (n) => kind('Balance Sheet', ...Array.from({ length: n }, () => 'a'), '2026 2025', 'Other 5 4'); assert.deepEqual(far(7), ['risk']); assert.deepEqual(far(8), []);
  for (const end of ['Notes to the accounts', 'Notes forming part of these', 'See accompanying notes', 'Statement of changes in equity', 'Changes in shareholders’ equity', 'Accounting policies', 'The accompanying notes are part of these 69']) assert.deepEqual(kind('Balance Sheet', '2026 2025', 'Other 5 4', end, 'More 5 4'), ['risk'], end);
  // a row of figures may have a title's words in it
  for (const row of ['Fair value changes in equity securities 327 (66)', 'Changes in fair value of cash flow hedges 4 (8)', 'Income statement charge 5 4', 'Notes to the value of 5 4']) assert.deepEqual(kind('Balance Sheet', '2026 2025', 'Other 5 4', row, 'More 5 4', '2026 2025', 'Last 5 4'), ['risk', 'risk', 'risk', 'risk'], row);
  assert.deepEqual(kind('Balance Sheet', '2026 2025', 'Changes in equity 1,000', 'More 5 4'), ['risk'], 'nor is one large figure a page number'); assert.deepEqual(kind('Balance Sheet 2026 2025', 'Other 5 4'), ['risk'], 'a title may hold its own years'); assert.deepEqual(kind('Accounting policies 2026 2025', 'Other 5 4'), []);
  for (const title of ['CAPITALIZATION AND LIABILITIES', 'Capitalisation and liabilities']) assert.deepEqual(kind('Statement of Income', '2026 2025', 'Other 5 4', 'See accompanying notes', title, '2026 2025', 'More 5 4'), ['macro', 'risk'], title);
});

test('items: a part of the company shown by itself is not the company', () => {
  const label = (...lines) => A.items([{ n: 1, lines }]).map((x) => x.label), sheet = ['Balance Sheet', '2026 2025', 'Other 5 4'];
  for (const aside of ['Parent Company Only', 'PARENT-ONLY', 'Parent company-only balance sheet', 'Condensed Financial Information of the Registrant', 'Summarized balance sheet', 'Summarised cash flow', 'Table 20.3: Parent Company Statements of Cash Flows', 'Parent company statement of income']) assert.deepEqual(label(aside, ...sheet), [], aside);
  assert.deepEqual(label('Parent only', 'a', 'b', 'c', ...sheet), [], 'its title may stand a few lines down'); assert.deepEqual(label('Parent only', 'a', 'b', 'c', 'd', ...sheet), ['Other'], 'and no further'); assert.deepEqual(label('a', 'Parent only', 'b', 'c', 'd', ...sheet), []);
  assert.deepEqual(label(...sheet, 'Parent only', '2026 2025', 'More 5 4'), ['Other'], 'it ends the statement before it'); assert.deepEqual(label('Balance Sheet', '2026 2025', 'Summarized 5 4', 'Other 5 4'), ['Other'], 'a line of that name ends nothing, and is not taken'); assert.deepEqual(label('The parent company', ...sheet), ['Other']);
});

test('evidence: each line under the names it goes by, on both sides of the ocean', () => {
  const says = {
    'what came in': [PROFIT, 'Turnover', 'Total revenues', 'Net sales', 'Total net sales', 'Group turnover', 'Operating revenue', 'Total interest income', 'Net interest income', 'Total income', 'Income', 'Total incoming resources', 'Total income and endowments', 'Total investment income', 'Total Revenues, Net', 'Net sales net'],
    'what it cost': [PROFIT, 'Total costs', 'Total operating expenses', 'Total costs and expenses', 'Total costs and operating expenses', 'Total expenditure', 'Total other expenses and losses', 'Total resources expended', 'Total expense', 'Total cost', 'Total benefits and expenses', 'Total benefits, losses and expenses', 'Total claims and expenses', 'Total losses, claims and other expenses', 'Total non-interest expenses', 'Total noninterest expense', 'Total other noninterest expense', 'Total cost of sales and operating expenses', 'Total costs of revenue and operating expenses', 'Total cost of goods sold and other expenses'],
    'what operations made': [PROFIT, 'Operating profit', 'Operating loss', 'Operating income', 'Total operating profit', 'Group operating profit', 'Operating earnings', 'Operating surplus', 'Operating deficit', 'Income from operations', 'Net loss from operations', 'Profit from operations', 'Earnings from Operations'],
    'what was left': [PROFIT, 'Net income', 'Net loss', 'Net earnings', 'Net profit', 'Net surplus', 'Net income for the year', 'Net income attributable to the owners', 'Net income applicable to common stock', 'Net income available to all', 'Net income after tax', 'Net income before remittances', 'Net loss and comprehensive loss', 'Net income and total comprehensive income', 'Profit for the financial year', 'Profit for the year', 'Loss for the period', 'Loss for the financial period', 'Retained profit for the year', 'Surplus for the year', 'Deficit after tax', 'Profit after taxation', 'Net increase in net assets resulting from operations', 'Net increase in net assets from operations', 'Consolidated net income', 'CONSOLIDATED NET LOSS'],
    'what was left, all told': [PROFIT, 'Total comprehensive income for the year', 'Comprehensive loss', 'Comprehensive earnings'],
    'cash from operations': [CASH, 'Net cash provided by operating activities', 'Net cash from operating activities', 'Net operating cash', 'Total net cash used in operating activities', 'Cash generated from operations', 'Net cash generated by operating activities before tax', 'Cash from operating activities', 'Cash used in operations', 'Cash absorbed by operations', 'Net cash inflow from operating activities before tax', 'Net cash outflow from operations', 'Cash flow from operations', 'Cash flows from operations', 'Net cash provided by operations'],
    'change in cash': [CASH, 'Net increase in cash and cash equivalents', 'Decrease in cash', 'Net cash increase in cash', 'Increase or decrease in cash', 'Net decrease increase in cash', 'Change in cash', 'Net movement in cash', 'Changes in cash, cash equivalents and restricted cash', 'Net increase to cash and cash equivalents', 'Net increase', 'Net decrease', 'Net change'],
    'cash at the end': [CASH, 'Cash and cash equivalents at end of year', 'Cash, end of period', 'Cash and cash equivalents, ending balance', 'Cash at close of business', 'End of year', 'Ending', 'Balance at end of period', 'Balance end of year', 'Balances at end of year'],
    'what is owed': [SHEET, 'Total liabilities'],
    'what is owed within a year': [SHEET, 'Creditors: amounts falling due within one year', 'Creditors - amounts falling due within 1 year', 'Creditors amount falling due within one year', 'Creditors : falling due within one year', 'Amounts falling due within one year', 'Creditors due within one year'],
    'what is owed later': [SHEET, 'Creditors: amounts falling due after more than one year', 'Creditors: amounts falling due after one year', 'Creditors amount falling due after 1 year', 'Creditors: falling due after more than one year', 'Amounts falling due after more than one year', 'Creditors due after more than one year'],
    'what is owned outright': [SHEET, 'Net assets', 'Net liabilities', 'Net assets attributable to members', "Shareholders' funds", "Total shareholders' equity", 'Shareholders’ funds', "Shareholder's deficit", "Members' funds", "Total stockholders' equity", "Equity shareholders' funds", 'Total equity', 'Total capital', 'Total fund balance', 'Total funds', 'Total net assets', 'Total deficit', 'Total partners’ deficit', "Total controlling interest's equity", 'Capital and reserves'],
    borrowings: [SHEET, 'Total debt', 'Long-term debt', 'Net debt', 'Borrowings', 'Total borrowings', 'Total long-term debt', 'Long-term debt, net', 'Long-Term Debt—Net', 'Long-term debt, less current portion', 'Long-term borrowings excluding current maturities', 'Long-term debt - net of current portion', 'Debt', 'Debt obligations, net', 'Total debt obligations'],
  };
  for (const [name, [title, ...labels]] of Object.entries(says)) for (const label of labels) assert.equal(what(title, `${label} 5 4`), name, label);
  const nothing = {
    [PROFIT]: ['Interest income', 'Other operating income', 'Cost of sales', 'Total', 'Other expenses', 'Gross profit', 'Net surplus on revaluation of property', 'Net income before taxes', 'Net income attributable to noncontrolling interests', 'Total comprehensive income attributable to non-controlling interests', 'Comprehensive loss of the minority', 'Profit before taxation', 'Income tax', 'Net income per share', 'Loss on disposal', 'Total income tax', 'Net increase in net assets'],
    [CASH]: ['Net cash from investing activities', 'Cash used for investing activities - continuing operations', 'Cash flows from financing and other operations', 'Net cash flows from discontinued operations', 'Net decrease in cash - discontinued operations', 'Increase in cash surrender value of life insurance', 'Change in cash included in assets held for sale', 'Changes in cash flow hedges', 'Net increase in deposits', 'Net change in loans', 'Cash at beginning of year', 'Net income', 'Trade creditors', 'Operating cash', 'Beginning of year', 'Spending'],
    [SHEET]: ['Total assets', 'Total assets less current liabilities', 'Total liabilities and equity', 'Total mezzanine equity', 'Total temporary equity', 'Total redeemable equity', 'Total accumulated deficit', 'Accumulated deficit', 'Net current assets', 'Debtors: amounts falling due within one year', 'Other debt', 'Current portion of long-term debt', 'Long-term debt due within one year', 'Debt securities', 'Called up share capital', 'Creditors', 'Total current liabilities', 'Creditors: amounts falling due'],
  };
  for (const [title, labels] of Object.entries(nothing)) for (const label of labels) assert.equal(what(title, `${label} 5 4`), null, label);
  assert.equal(what(PROFIT, 'Net assets 5 4'), null, 'a line counts in its own statement'); assert.equal(what(SHEET, 'Turnover 5 4'), null); assert.equal(what(SHEET, 'Cash at end of year 5 4'), null);
});

test('evidence: which way each line moved, with losses, debts and nothing at all', () => {
  const way = (title, line) => { const e = found(title, line), { reader } = e.lines[0]; return [e.lines[0].way, e[reader], e.lines[0].now, e.lines[0].before]; };
  assert.deepEqual(way(PROFIT, 'Turnover 5 4'), [1, [1, 0], 5, 4]); assert.deepEqual(way(PROFIT, 'Turnover 4 5'), [-1, [0, 1], 4, 5]); assert.deepEqual(way(PROFIT, 'Turnover 5 5'), [0, [0, 0], 5, 5]);
  assert.deepEqual(way(PROFIT, 'Total costs 5 4'), [-1, [0, 1], 5, 4]); assert.deepEqual(way(PROFIT, 'Total costs (5) (4)'), [-1, [0, 1], -5, -4], 'a cost is a cost with or without brackets'); assert.deepEqual(way(PROFIT, 'Total costs (4) (5)'), [1, [1, 0], -4, -5]); assert.deepEqual(way(PROFIT, 'Total costs 5 (4)'), [-1, [0, 1], 5, -4], 'from a gain to a cost');
  assert.deepEqual(way(PROFIT, 'Net loss 5 4'), [-1, [0, 1], -5, -4], 'a loss with no bracket is a loss'); assert.deepEqual(way(PROFIT, 'Net loss (5) (4)'), [-1, [0, 1], -5, -4]); assert.deepEqual(way(PROFIT, 'Loss for the year 5 (4)'), [1, [1, 0], 5, -4], 'one bracket says the other is no loss'); assert.deepEqual(way(PROFIT, 'Loss for the year (5) 4'), [-1, [0, 1], -5, 4]);
  assert.deepEqual(way(PROFIT, 'Net loss - 4'), [1, [1, 0], 0, -4]); assert.deepEqual(way(PROFIT, 'Net loss 4 -'), [-1, [0, 1], -4, 0]); assert.deepEqual(way(PROFIT, 'Operating loss 0 0'), [0, [0, 0], 0, 0]); assert.deepEqual(way(PROFIT, 'Retained deficit for the year 5 4'), [-1, [0, 1], -5, -4]); assert.deepEqual(way(PROFIT, 'Operating deficit 5 4'), [-1, [0, 1], -5, -4]);
  assert.deepEqual(way(CASH, 'Net decrease in cash 5 4'), [-1, [0, 1], -5, -4]); assert.deepEqual(way(CASH, 'Net increase in cash 5 4'), [1, [1, 0], 5, 4]); assert.deepEqual(way(SHEET, 'Net liabilities 5 4'), [-1, [0, 1], -5, -4]); assert.deepEqual(way(SHEET, 'Net liabilities (5) (6)'), [1, [1, 0], -5, -6]);
  for (const out of ['Net cash used in operating activities', 'Cash used in operations', 'Net cash outflow from operating activities', 'Cash absorbed by operations', 'Net cash flows used in operating activities']) { assert.deepEqual(way(CASH, `${out} 5 4`), [-1, [0, 1], -5, -4], out); assert.deepEqual(way(CASH, `${out} (5) (4)`), [-1, [0, 1], -5, -4], out); } assert.deepEqual(way(CASH, 'Net cash (used in) from operating activities 5 4'), [1, [1, 0], 5, 4]);
  assert.deepEqual(way(SHEET, 'Creditors: amounts falling due within one year (5) (4)'), [-1, [0, 1], -5, -4]); assert.deepEqual(way(SHEET, 'Creditors: amounts falling due within one year - (4)'), [1, [1, 0], 0, -4].map((x, i) => (i === 0 ? A.evidence(A.items([{ n: 1, lines: [SHEET, '2026 2025', 'Creditors: amounts falling due within one year - (4)'] }])).lines[0].way : i === 1 ? A.evidence(A.items([{ n: 1, lines: [SHEET, '2026 2025', 'Creditors: amounts falling due within one year - (4)'] }])).risk : x)));
  assert.ok(Object.is(way(PROFIT, 'Net loss - -')[2], 0), 'nothing has no sign');
  const three = (line) => A.items([{ n: 1, lines: [CASH, '2026 2025 2024', line] }]).map((x) => [x.now, x.before])[0]; assert.deepEqual(three('Net decrease in cash 23 43 (12)'), [23, 43], 'a bracket in any year says how they are signed: named after one year, it is an increase in the others'); assert.deepEqual(three('Net decrease in cash 23 43 12'), [-23, -43]); assert.deepEqual(three('Net decrease in cash 23 43 -'), [-23, -43], 'a dash is no sign'); assert.deepEqual(three('Net increase in cash 23 43 12'), [23, 43]);
});

test('evidence: the first line that fits speaks, once, and says where it stands', () => {
  const e = A.evidence(A.items([{ n: 3, lines: [PROFIT, 'Notes 2026 2025', 'Turnover 2 1,200 1,000', 'Net sales 9 8', 'Operating profit 3 300 200', 'Profit for the financial year 250 260'] }, { n: 4, lines: [SHEET, '2026 2025', 'Creditors: amounts falling due within one year (5) (4)', 'Net assets 70 60'] }]));
  assert.deepEqual([e.macro, e.flow, e.risk], [[2, 1], [0, 0], [1, 1]]);
  assert.deepEqual(e.lines[0], { reader: 'macro', what: 'what came in', way: 1, page: 3, row: 3, statement: 'macro', label: 'Turnover', now: 1200, before: 1000 }); assert.deepEqual(e.lines.map((l) => l.what), ['what came in', 'what operations made', 'what was left', 'what is owed within a year', 'what is owned outright']);
  assert.deepEqual(A.evidence([]), { lines: [], macro: [0, 0], flow: [0, 0], risk: [0, 0] });
  calmly(A);
});

test('evidence: a report prints many tables, and one of them is the statement', () => {
  const told = (...tables) => Object.fromEntries(A.evidence(A.items([{ n: 1, lines: tables.flatMap(([title, ...lines]) => [title, '2026 2025', ...lines]) }])).lines.map((l) => [l.what, [l.now, l.before]])), T = 'what came in', O = 'what operations made', L = 'what was left';
  const whole = [PROFIT, 'Turnover 5,000 4,000', 'Net income 200 100'];
  assert.deepEqual(told([PROFIT, 'Turnover 70 60'], whole), { [T]: [5000, 4000], [L]: [200, 100] }, 'a line by itself is no statement when there is one'); assert.deepEqual(told([PROFIT, 'Turnover 70 60'], [PROFIT, 'Turnover 5 4']), { [T]: [70, 60] }, 'when there is none the first line speaks');
  assert.deepEqual(told(whole, [PROFIT, 'Turnover 50 40', 'Operating profit 7 6', 'Net income 3 2']), { [T]: [5000, 4000], [L]: [200, 100] }, 'a table that contradicts it is of something else, however much it holds'); assert.deepEqual(told(whole, [PROFIT, 'Operating profit 7 6']), { [T]: [5000, 4000], [O]: [7, 6], [L]: [200, 100] }, 'one with nothing in common carries it on');
  assert.deepEqual(told(whole, [PROFIT, 'Turnover 5,000 4,000', 'Operating profit 700 600']), { [T]: [5000, 4000], [O]: [700, 600], [L]: [200, 100] }, 'one that says the same is of the same'); assert.deepEqual(told(whole, [PROFIT, 'Turnover 5,000 3,999', 'Operating profit 700 600']), { [T]: [5000, 4000], [L]: [200, 100] }, 'in both years'); assert.deepEqual(told(whole, [PROFIT, 'Turnover 4,999 4,000', 'Operating profit 700 600']), { [T]: [5000, 4000], [L]: [200, 100] });
  assert.deepEqual(told(whole, [PROFIT, 'Turnover 5,100 4,100', 'Net income (200) 100', 'Operating profit 700 600']), { [T]: [5100, 4100], [O]: [700, 600], [L]: [-200, 100] }, 'one line in common that agrees is enough, whatever its sign, and the table that holds the most speaks first');
  // the same in thousands, in millions, in billions, to the last place each prints
  for (const [a, b, ok] of [['5,234 4,111', '5 4', true], ['5,234 4,111', '5.2 4.1', true], ['5,234 4,111', '5.3 4.1', false], ['5,234 4,111', '6 4', false], ['5,234,567 4,111,222', '5 4', true], ['5 4', '5,234 4,111', true], ['5.2 4.1', '5,234,567 4,111,222', true], ['5 4', '50 40', false], ['5,234,567,890 4,111,222,333', '5 4', false]]) assert.equal(O in told([PROFIT, `Turnover ${a}`, 'Net income 2 1'], [PROFIT, `Turnover ${b}`, 'Operating profit 7 6']), ok, `${a} and ${b}`);
  assert.deepEqual(told([PROFIT, 'Turnover 100 100', 'Net income 12 11'], whole), { [T]: [5000, 4000], [L]: [200, 100] }, 'a table of percentages is no statement'); assert.deepEqual(told([PROFIT, 'Turnover 100 90', 'Net income 12 11'], whole), { [T]: [100, 90], [L]: [12, 11] }); assert.deepEqual(told([PROFIT, 'Turnover 90 100', 'Net income 12 11'], whole), { [T]: [90, 100], [L]: [12, 11] });
  assert.deepEqual(told([PROFIT, 'Turnover 5 4', 'Net income 2 1', 'Net income 9 8']), { [T]: [5, 4], [L]: [2, 1] }, 'the first of two lines in one table');
  // the line a statement is known by, where it has several of a kind
  const one = (title, ...lines) => Object.values(told([title, ...lines]))[0]; assert.deepEqual(one(PROFIT, 'Total interest income 5 4', 'Total investment income 9 8'), [9, 8], 'the total before its parts'); assert.deepEqual(one(PROFIT, 'Turnover 5 4', 'Net sales 7 6', 'Total revenue 9 8'), [9, 8]); assert.deepEqual(one(PROFIT, 'Total interest income 5 4', 'Net interest income 3 2'), [5, 4]);
  assert.deepEqual(one(PROFIT, 'Total operating expenses 5 4', 'Total non-interest expenses 9 8'), [9, 8]); assert.deepEqual(one(PROFIT, 'Total operating expenses 5 4', 'Total costs and expenses 9 8'), [5, 4]);
  for (const long of ['Debt', 'Long-term debt', 'Debt, net of current portion', 'Debt, less current maturities']) assert.deepEqual(one(SHEET, 'Debt 5 4', `${long} 90 80`), [90, 80], `what falls due within a year comes first, and then ${long}`); assert.deepEqual(one(SHEET, 'Total debt 9 8', 'Net debt 5 4', 'Borrowings 3 2'), [9, 8], 'two names are two things: the first speaks'); assert.deepEqual(one(SHEET, 'DEBT 5 4', 'Borrowings 3 2', 'Debt 90 80'), [90, 80]);
});
