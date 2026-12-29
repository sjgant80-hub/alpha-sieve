// tagged.test.mjs — the judge of the line reader, and the fourth run's rule book: made-up filings, tagged as real ones are
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../src/tagged.mjs';
import * as R from '../src/rulings4.mjs';
import * as reader from '../src/accounts.mjs';
import { calmly } from './kit.mjs';

const MEMBER = (m) => `<xbrldi:explicitMember dimension="core:X">core:${m}</xbrldi:explicitMember>`;
/** a date, or a start and an end, and whose it is */
const context = (id, when, ...members) => `<xbrli:context id="${id}"><xbrli:entity><xbrli:identifier scheme="x">1</xbrli:identifier>${members.length ? `<xbrli:segment>${members.map(MEMBER).join('')}</xbrli:segment>` : ''}</xbrli:entity><xbrli:period>${Array.isArray(when) ? `<xbrli:startDate>${when[0]}</xbrli:startDate><xbrli:endDate>${when[1]}</xbrli:endDate>` : `<xbrli:instant>${when}</xbrli:instant>`}</xbrli:period></xbrli:context>`;
const Y = { y: ['2025-01-01', '2025-12-31'], z: ['2024-01-01', '2024-12-31'], q: ['2025-10-01', '2025-12-31'], q0: ['2024-10-01', '2024-12-31'], t: ['2023-01-01', '2025-12-31'], s: ['2024-05-01', '2024-12-31'], e: ['2025-02-01', '2025-12-31'], f: ['2025-02-02', '2025-12-31'], i: '2025-12-31', j: '2024-12-31', k: '2023-12-31' };
const HEADS = Object.entries(Y).flatMap(([id, when]) => [context(id, when), context(`${id}G`, when, 'Consolidated'), context(`${id}A`, when, 'AmericasSegment'), context(`${id}W`, when, 'WithinOneYear'), context(`${id}L`, when, 'AfterOneYear'), context(`${id}WG`, when, 'WithinOneYear', 'Group'), context(`${id}WA`, when, 'WithinOneYear', 'AmericasSegment'),
  context(`${id}P`, when, 'PreviouslyStatedAmount'), context(`${id}PG`, when, 'Consolidated', 'PreviouslyStatedAmount'), context(`${id}PA`, when, 'PreviouslyStatedAmount', 'AmericasSegment'), context(`${id}O`, when, 'TotalEquityAttributableToOwnersParentBeforeNon-controllingInterests')]).join('');
/** one tagged figure: T('Revenues', 'y', '1,200', { sign: '-', scale: 3 }) */
const T = (name, ctx, shown, { sign, scale = 0 } = {}) => `<ix:nonFraction name="us-gaap:${name}" contextRef="${ctx}" unitRef="u" decimals="0" scale="${scale}"${sign ? ` sign="${sign}"` : ''}>${shown}</ix:nonFraction>`;
const line = (label, ...cells) => `<tr><td>${label}</td>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
// most of what a filing tags is for its two years: these say which they are
const REST = `<p>Other ${T('Other', 'y', '1')} ${T('Other', 'z', '2')} ${T('More', 'y', '1')} ${T('More', 'z', '2')} ${T('Other', 'i', '3')} ${T('Other', 'j', '4')} ${T('Thing', 'i', '5')} ${T('Thing', 'j', '6')}</p>`;
const page = (title, ...lines) => `<html><ix:header><ix:hidden>${T('Hidden', 'k', '9')}</ix:hidden><ix:resources>${HEADS}</ix:resources></ix:header><body><p>${title}</p><table>${line('', '2025', '2024')}${lines.join('')}</table><p>Notes to the accounts</p>${REST}</body></html>`;
const PROFIT = 'Statement of Income', CASH = 'Statement of Cash Flows', SHEET = 'Balance Sheet';
const said = (text, every) => { const r = J.judge(text, reader, every); return r.lines.map((l) => [l.what, l.verdict, l.by]); }, one = (text, every) => said(text, every)[0].slice(1);

test('facts: every tagged figure, whose it is, for when, and where it stands on the page', () => {
  const { marked, list } = J.facts(`${HEADS}<p>Sales ${T('Revenues', 'y', '1,200', { scale: 3 })} (<ix:nonFraction name="core:Loss" contextRef='zG' sign='-'><b>9</b>00</ix:nonFraction>)</p>`);
  assert.deepEqual(list[0], { name: 'Revenues', shown: '1,200', at: 0, scale: 3, minus: false, bracket: false, end: '2025-12-31', days: 365, members: [] });
  assert.deepEqual(list[1], { name: 'Loss', shown: '900', at: 1, scale: 0, minus: true, bracket: true, end: '2024-12-31', days: 366, members: ['Consolidated'] });
  assert.ok(marked.endsWith('scale="3">700000000</ix:nonFraction> (<ix:nonFraction name="core:Loss" contextRef=\'zG\' sign=\'-\'><b></b>700000001</ix:nonFraction>)</p>'), marked.slice(-190));
  const two = J.facts(`${HEADS}${T('Net', 'i', T('Equity', 'iA', '-5'))} ${T('Net', 'j', '')} <ix:nonFraction name="a:Nil" contextRef="none" xsi:nil="true" /> 7`).list;
  assert.deepEqual(two.map((f) => [f.name, f.shown, f.at, f.members.length, f.end, f.days]), [['Net', '-5', 1, 0, '2025-12-31', 0], ['Equity', '-5', 1, 1, '2025-12-31', 0], ['Net', '', 2, 0, '2024-12-31', 0], ['Nil', '', 3, 0, undefined, 0]], 'two tags on one figure stand in one place');
  for (const [before, want] of [['(', true], ['( ', true], ['-', true], ['–&nbsp;', true], ['(</td><td>', true], ['5 ', false], ['', false], ['<b>-</b>', true], ['-</td><td>', false], ['–</TD><TH class="a">', false], ['—</p><div>', false], ['</td><td>−', true], ['-</span><span>', true], ['-</tr><tr>', false], ['-</section><section>', true]]) assert.equal(J.facts(`<p>${before}${T('Net', 'i', '5')}</p>`).list[0].bracket, want, before);
  assert.deepEqual(J.facts('<context id="a"><segment><d:typedMember dimension="x"><x:name>One</x:name></d:typedMember></segment><period><instant>2025-12-31</instant></period></context><ix:nonFraction name="N" contextRef="a">1</ix:nonFraction>').list[0].members, ['One']);
  assert.deepEqual(J.facts('plain'), { marked: 'plain', list: [] });
});

test('years: the two dates most of a filing is for', () => {
  const f = (end, ...members) => ({ end, members }), l = (...x) => J.years(x);
  assert.deepEqual(l(f('2023-12-31'), f('2024-12-31'), f('2025-12-31'), f('2024-12-31'), f('2025-12-31')), ['2025-12-31', '2024-12-31']); assert.deepEqual(l(f('2025-12-31')), ['2025-12-31']); assert.deepEqual(l(), []); assert.deepEqual(l(f(undefined), f(undefined)), []);
  assert.deepEqual(l(f('2025-12-31', 'Consolidated'), f('2024-12-31', 'WithinOneYear'), f('2023-12-31', 'AmericasSegment'), f('2023-12-31', 'AmericasSegment')), ['2025-12-31', '2024-12-31'], 'a part of the company says nothing of its years');
});

test('judge: a line is right when its amounts carry the name, for the whole company and the whole of both years', () => {
  const sales = (a, b, ...more) => page(PROFIT, line('Total revenues', a, b), ...more), yes = ['right', 'its own tag'], no = ['other', 'its own tag'];
  assert.deepEqual(one(sales(T('Revenues', 'y', '1,200'), T('Revenues', 'z', '1,000'))), yes); assert.deepEqual(one(sales(T('RegulatedOperatingRevenue', 'y', '1,200'), T('RegulatedOperatingRevenue', 'z', '1,000'))), yes, 'a sister name');
  assert.deepEqual(one(sales(T('CostOfRevenue', 'y', '1,200'), T('CostOfRevenue', 'z', '1,000'))), no, 'another name'); assert.deepEqual(one(sales(T('Revenues', 'y', '1,200'), T('SalesRevenueNet', 'z', '1,000'))), no, 'a name for each year');
  assert.deepEqual(one(sales(T('Revenues', 'yA', '1,200'), T('Revenues', 'zA', '1,000'))), no, 'a part of the company'); assert.deepEqual(one(sales(T('Revenues', 'q', '1,200'), T('Revenues', 'q0', '1,000'))), no, 'a quarter'); assert.deepEqual(one(sales(T('Revenues', 't', '1,200'), T('Revenues', 'z', '1,000'))), no, 'three years together');
  assert.deepEqual(one(sales(T('Revenues', 'z', '1,200'), T('Revenues', 'y', '1,000'))), no, 'the years the other way round'); assert.deepEqual(one(sales(T('Revenues', 'y', '1,200'), '1,000')), yes, 'one tag speaks for the line'); assert.deepEqual(one(sales('1,200', T('Revenues', 'z', '1,000'))), yes); assert.deepEqual(one(sales('1,200', T('Revenues', 'y', '1,000'))), no);
  assert.deepEqual(one(sales(T('Revenues', 'yG', '1,200'), T('Revenues', 'zG', '1,000'))), yes, 'the group is the whole');
  const parent = line('More', T('Revenues', 'yG', '5,000'), T('Revenues', 'zG', '4,000')); assert.deepEqual(one(sales(T('Revenues', 'y', '1,200'), T('Revenues', 'z', '1,000'), parent)), no, 'the parent alone, where the group is tagged'); assert.deepEqual(one(sales(T('Revenues', 'y', '5,000'), T('Revenues', 'z', '4,000'), parent)), yes, 'unless the amounts are the group’s');
  assert.deepEqual([one(sales(T('Revenues', 'e', '1,200'), T('Revenues', 'z', '1,000'))), one(sales(T('Revenues', 'f', '1,200'), T('Revenues', 'z', '1,000')))], [yes, no], 'a year short of 31 days, and of 32');
  const first = line('More', ...['A', 'B', 'C', 'D'].map((n) => T(n, 's', '1'))), dated = line('More', ...['A', 'B', 'C', 'D'].flatMap((n) => [T(n, 'i', '1'), T(n, 'j', '1')])); assert.deepEqual(one(sales(T('Revenues', 'y', '1,200'), T('Revenues', 's', '1,000'), first)), yes, 'a first year of eight months is as long as that filing’s first year was'); assert.deepEqual(one(sales(T('Revenues', 'y', '1,200'), T('Revenues', 'z', '1,000'), dated)), yes, 'what is tagged for a day says nothing of how long the year was');
  assert.deepEqual(one(sales('-', T('Revenues', 'z', '1,000'))), yes, 'nothing in one year'); assert.deepEqual(J.judge(sales('-', '-'), reader).lines.map((l) => [l.verdict, l.by]), [['unjudged', 'no tag']]);
});

test('judge: last year’s figure as last year’s accounts gave it is last year’s, unless this year’s give another', () => {
  const sales = (b, ...more) => one(page(PROFIT, line('Total revenues', T('Revenues', 'y', '1,200'), T('Revenues', b, '1,000')), ...more)), yes = ['right', 'its own tag'], no = ['other', 'its own tag'], again = (name, ctx, x) => line('Elsewhere', T(name, ctx, x), '7');
  assert.deepEqual([sales('zP'), sales('zPG'), sales('zPA')], [yes, yes, no]); assert.deepEqual(sales('zP', again('Revenues', 'z', '900')), no, 'restated since'); assert.deepEqual(sales('zPG', again('Revenues', 'z', '900')), no, 'the group is the whole'); assert.deepEqual(sales('zPG', again('Revenues', 'zG', '900')), no);
  assert.deepEqual([sales('zP', again('Other', 'z', '900')), sales('zP', again('Revenues', 'zA', '900')), sales('zP', again('Revenues', 'zP', '1,000'))], [yes, yes, yes], 'another line, a part of the company, or the same again');
  assert.deepEqual(J.judge(page(PROFIT, line('What we took', T('Revenues', 'y', '1,200'), T('Revenues', 'zP', '1,000'))), reader).there, { 'what came in': false }, 'and it is there to be found');
});

test('judge: what the owners hold of a company is what is owned outright', () => {
  const held = (label, name) => { const r = J.judge(page(SHEET, line(label, T(name, 'iO', '5'), T(name, 'jO', '4'))), reader); return [r.lines[0].verdict, r.there]; };
  assert.deepEqual(held('Equity attributable to owners of the company', 'Equity'), ['right', { 'what is owned outright': true }]); assert.deepEqual(held('Total liabilities', 'Liabilities'), ['other', {}], 'and nothing else is');
});

test('judge: a line with no tag of its own is held against the same amounts elsewhere', () => {
  const tagged = (a, b, o) => line('Elsewhere', T('Revenues', 'y', a, o), T('Revenues', 'z', b, o)), sales = (a, b, ...more) => page(PROFIT, line('Total revenues', a, b), ...more), again = ['right', 'the same amounts elsewhere'], none = ['unjudged', 'no tag'], other = ['other', 'no tag'];
  assert.deepEqual(one(sales('1,200', '1,000', tagged('1,200', '1,000'))), again); assert.deepEqual(one(sales('1.2', '1.0', tagged('1,234', '1,049', { scale: 3 }))), again, 'the same in millions'); assert.deepEqual(one(sales('1', '1', tagged('1,234', '1,049', { scale: 6 }))), again, 'and in billions');
  assert.deepEqual(one(sales('1.2', '1.1', tagged('1,234', '1,049', { scale: 3 }))), none, 'to the last place it is printed to'); assert.deepEqual(one(sales('1,200', '1,000', tagged('1,200', '1,001'))), none); assert.deepEqual(one(sales('1,200', '1,000', tagged('1,200', '1,001')), true), other, 'where every figure must be tagged, it is not the statement’s');
  assert.deepEqual(one(sales('1,200', '1,000')), none); assert.deepEqual(one(sales('1,200', '1,000'), true), none, 'nothing to hold it against'); assert.deepEqual(one(sales('1,200', '1,000', line('Elsewhere', T('Revenues', 'y', '1,200'), '7'))), none, 'both years or neither'); for (const [ctx, x] of [['y', '1,200'], ['z', '1,000']]) assert.deepEqual(one(sales('1,200', '1,000', line('Elsewhere', T('Revenues', ctx, x), '7')), true), none, 'one year tagged is nothing to hold it against');
  const left = (a, b, x, y, every) => one(page(PROFIT, line('Net income', a, b), line('Elsewhere', T('ProfitLoss', 'y', x), T('ProfitLoss', 'z', y))), every); assert.deepEqual([left('-', '4', '0', '4'), left('4', '-', '4', '0'), left('-', '-', '0', '0')], [again, again, none], 'nothing in both years is no match'); assert.deepEqual([left('-', '-', '3', '4', true), left('-', '4', '3', '5', true), left('4', '-', '5', '3', true)], [none, other, other], 'a line with nothing in it says nothing, even where every figure is tagged');
  assert.deepEqual([one(sales('1', '1', tagged('1,500', '1,400', { scale: 3 }))), one(sales('2', '1', tagged('1,500', '1,400', { scale: 3 }))), one(sales('2', '1', tagged('1,499', '1,400', { scale: 3 })))], [again, again, none], 'a half may go either way');
  assert.deepEqual(one(sales(T('Strange', 'y', '1,200'), T('Strange', 'z', '1,000'), tagged('1,200', '1,000'))), again, 'an odd tag, and the right one elsewhere');
});

test('judge: a loss is a loss', () => {
  const left = (label, a, b) => one(page(PROFIT, line(label, a, b))), yes = ['right', 'its own tag'], no = ['other', 'its own tag'], P = (ctx, x, sign) => T('ProfitLoss', ctx, x, { sign });
  assert.deepEqual(left('Net loss', P('y', '5', '-'), P('z', '4', '-')), yes, 'a loss with no bracket'); assert.deepEqual(left('Net loss', P('y', '5'), P('z', '4')), no); assert.deepEqual(left('Net income', P('y', '5', '-'), P('z', '4')), no); assert.deepEqual(left('Net income', P('y', '5'), P('z', '4', '-')), no);
  assert.deepEqual(left('Net income', `(${P('y', '5')})`, P('z', '4')), yes, 'a deficit in brackets, tagged as a surplus: the page is what was signed'); assert.deepEqual(left('Net income', P('y', '(5)'), P('z', '4')), yes); assert.deepEqual(left('Net income', P('y', '-5'), P('z', '4')), yes);
  const cost = (sign) => one(page(PROFIT, line('Total costs', T('CostsAndExpenses', 'y', '5', { sign }), T('CostsAndExpenses', 'z', '4')))); assert.deepEqual([cost('-'), cost()], [yes, yes], 'what is spent is an amount, whatever its sign');
  const gone = (o) => one(page(PROFIT, line('Net loss', '5', '4'), line('Elsewhere', T('ProfitLoss', 'y', '5', o), T('ProfitLoss', 'z', '4', { sign: '-' })))); assert.deepEqual(gone({ sign: '-' }), ['right', 'the same amounts elsewhere']); assert.deepEqual(gone({}), ['unjudged', 'no tag']);
});

test('judge: which way cash went is what a British page says, whichever way its software signs it', () => {
  const N = 'NetCashGeneratedFromOperations', cash = (label, a, b, every, ...more) => one(page(CASH, line(label, a, b), ...more), every)[0], both = (label, sign, every) => cash(label, T(N, 'y', '5', { sign }), T(N, 'z', '4', { sign }), every), made = 'Cash generated from operations', used = 'Net cash used in operating activities';
  assert.deepEqual([both(made), both(made, '-')], ['right', 'right'], 'what came in, tagged with a minus'); assert.deepEqual([both(made, '', true), both(made, '-', true)], ['right', 'other'], 'an American minus is a minus'); assert.equal(cash(made, `(${T(N, 'y', '5')})`, T(N, 'z', '4', { sign: '-' })), 'right', 'signed the other way round');
  assert.deepEqual([both(used), both(used, '-')], ['right', 'right'], 'money that went out, with no bracket'); assert.deepEqual([both(used, '', true), both(used, '-', true)], ['other', 'right']);
  const lost = (label) => J.judge(page(CASH, line(label, T(N, 'y', '5'), T(N, 'z', '4'))), { ...reader, evidence: (l) => ({ lines: reader.evidence(l).lines.map((x) => ({ ...x, now: -x.now, before: -x.before })) }) }).lines[0].verdict;       // a reader that has every sign wrong
  for (const label of [made, used, 'Net cash outflow from operating activities', 'Cash absorbed by operations', 'Decrease in cash', 'Net increase in cash']) assert.equal(lost(label), 'other', label);
  const change = (label, sign) => cash(label, T('IncreaseDecreaseInCashCashEquivalents', 'y', '5', { sign }), T('IncreaseDecreaseInCashCashEquivalents', 'z', '4', { sign })); for (const label of ['Decrease in cash', 'Net increase in cash', '(Decrease)/increase in cash', 'Net cash inflow and decrease in cash', 'Increase or decrease in cash']) if (label !== 'Net cash inflow and decrease in cash') assert.deepEqual([change(label), change(label, '-')], ['right', 'right'], label);
  const away = (sign) => cash(made, '5', '4', false, line('Elsewhere', T(N, 'y', '5', { sign }), T(N, 'z', '4', { sign }))); assert.deepEqual([away(''), away('-')], ['right', 'right'], 'and where the amounts are tagged elsewhere');
});

test('judge: creditors go by when they fall due', () => {
  const owed = (label, name, ctx, ctx2 = ctx.replace('i', 'j')) => one(page(SHEET, line(label, T(name, ctx, '5'), T(name, ctx2, '4')))), now = 'Creditors: amounts falling due within one year', later = 'Creditors: amounts falling due after more than one year', yes = ['right', 'its own tag'], no = ['other', 'its own tag'];
  assert.deepEqual(owed(now, 'Creditors', 'iW'), yes); assert.deepEqual(owed(now, 'Creditors', 'iWG'), yes); assert.deepEqual(owed(now, 'Creditors', 'iL'), no); assert.deepEqual(owed(later, 'Creditors', 'iL'), yes); assert.deepEqual(owed(later, 'Creditors', 'iW'), no); assert.deepEqual(owed(now, 'Creditors', 'iWA'), no); assert.deepEqual(owed(now, 'CurrentLiabilities', 'i'), yes); assert.deepEqual(owed(now, 'CurrentLiabilities', 'iW'), no); assert.deepEqual([owed('Total current liabilities', 'LiabilitiesCurrent', 'i'), owed('Total non-current liabilities', 'LiabilitiesNoncurrent', 'i'), owed('Total current liabilities', 'LiabilitiesNoncurrent', 'i')], [yes, yes, no]); assert.deepEqual(owed(now, 'Creditors', 'i'), yes, 'with no term beside it');
});

test('judge: what the filer tagged for both years is there to be found', () => {
  const there = (text) => J.judge(text, reader).there, sheet = (...l) => page(SHEET, ...l), net = (a = 'i', b = 'j') => [T('NetAssetsLiabilities', a, '50'), T('NetAssetsLiabilities', b, '40')];
  assert.deepEqual(there(sheet(line('Net assets', ...net()))), { 'what is owned outright': true }); assert.deepEqual(there(sheet(line('What we have', ...net()))), { 'what is owned outright': false }, 'under a name the reader does not know');
  assert.deepEqual(there(sheet(line('Net assets', ...net('iA', 'jA')))), {}, 'a part is not there to be found'); assert.deepEqual(there(sheet(line('Net assets', T('NetAssetsLiabilities', 'i', '50'), '40'))), {}, 'nor one year'); assert.deepEqual(there(sheet(line('What we have', T('NetAssetsLiabilities', 'i', '0'), T('NetAssetsLiabilities', 'j', '0')))), {}, 'nor nothing');
  assert.deepEqual(there(sheet(line('Net assets', '7', '6'), line('What the company has', ...net()))), {}, 'where the line taken cannot be judged, nobody can say'); assert.deepEqual(there(sheet(line('Net assets', T('Strange', 'i', '7'), T('Strange', 'j', '6')), line('What we have', ...net()))), { 'what is owned outright': false });
  assert.deepEqual(there(sheet(line('What we owe', T('Creditors', 'iW', '5'), T('Creditors', 'jW', '4')), line('Later', T('Creditors', 'i', '5'), T('Creditors', 'j', '4')))), { 'what is owed within a year': false }, 'creditors with no term could be either');
  assert.deepEqual(there(sheet(line('Total current liabilities', T('LiabilitiesCurrent', 'i', '5'), T('LiabilitiesCurrent', 'j', '4')), line('What we owe later', T('Non-currentLiabilities', 'i', '3'), T('Non-currentLiabilities', 'j', '2')))), { 'what is owed within a year': true, 'what is owed later': false }, 'a name that says when needs no term beside it');
  assert.deepEqual(there(page(PROFIT, line('Profit for the year', T('ProfitLoss', 'y', '5'), T('ProfitLoss', 'z', '4')), line('All told', T('ComprehensiveIncomeExpense', 'y', '5'), T('ComprehensiveIncomeExpense', 'z', '4')))), { 'what was left': true, 'what was left, all told': true }, 'the same amount taken under another heading');
  const sister = line('Total revenues', T('InterestIncomeExpenseNet', 'y', '5'), T('InterestIncomeExpenseNet', 'z', '4')); assert.deepEqual(there(page(PROFIT, sister)), {}, 'a sister name is right, and is not looked for'); assert.deepEqual(there(page(PROFIT, sister, line('Elsewhere', T('Revenues', 'y', '9'), T('Revenues', 'z', '8')))), { 'what came in': true }, 'and one line of a kind is enough');
});

test('judge: what it says of a line, and of a page it cannot line up', () => {
  const r = J.judge(page(PROFIT, line('Total revenues', T('Revenues', 'yG', '1,200'), T('Revenues', 'zG', '1,000'))), reader);
  assert.deepEqual(r, { years: ['2025-12-31', '2024-12-31'], lines: [{ what: 'what came in', label: 'Total revenues', now: 1200, before: 1000, by: 'its own tag', verdict: 'right', tags: ['Revenues [Consolidated] 2025-12-31', 'Revenues [Consolidated] 2024-12-31'] }], there: { 'what came in': true } });
  let n = 0; assert.deepEqual(J.judge('x', { ...reader, rows: () => Array(++n).fill('a') }), { years: [], lines: null, there: {} }); assert.deepEqual(J.judge('x', reader), { years: [], lines: [], there: {} });
  for (const [what, [main, more]] of Object.entries(J.NAMES)) { assert.ok(main.length >= 1, what); assert.equal(new Set([...main, ...more]).size, main.length + more.length, what); }
  assert.deepEqual(Object.keys(J.NAMES).sort(), ['borrowings', 'cash at the end', 'cash from operations', 'change in cash', 'what came in', 'what is owed', 'what is owed later', 'what is owed within a year', 'what is owned outright', 'what it cost', 'what operations made', 'what was left', 'what was left, all told']);
  calmly(J, ['NAMES']);
});

const kind = (right, other, there, found, unjudged = 0) => ({ right, other, there, found, unjudged }), book = (uk, us) => R.rulings4({ uk: { two: 100, read: 95, first: { read: 1, kinds: { a: kind(1, 1, 100, 1) } }, ...uk }, us: { two: 20, read: 19, first: { read: 9, kinds: { a: kind(3, 4, 60, 3) } }, ...us } });
test('the fourth rule book: five rulings, each a share of what there was', () => {
  const rows = book({ kinds: { a: kind(98, 1, 90, 85, 7), b: kind(1, 0, 10, 10, 2) } }, { kinds: { a: kind(95, 5, 100, 85, 3) } });
  assert.deepEqual(rows.map((r) => [r.id, r.predicted, r.verdict, r.count, r.of, r.need]), [[19, 'MET', 'MET', 99, 100, 99], [20, 'MET', 'MET', 95, 100, 95], [21, 'MET', 'MET', 95, 100, 95], [22, 'MET', 'MET', 85, 100, 85], [23, 'MET', 'MET', 114, 120, 114]]);
  assert.deepEqual(rows.map((r) => r.detail), [{ unjudged: 9, first: { count: 1, of: 2 } }, { first: { count: 1, of: 100 } }, { unjudged: 3, first: { count: 3, of: 7 } }, { first: { count: 3, of: 60 } }, { uk: { read: 95, of: 100, first: 1, need: 95 }, us: { read: 19, of: 20, first: 9, need: 19 } }]); assert.ok(rows.every((r) => r.says.length > 20));
  const fell = book({ read: 94, kinds: { a: kind(98, 2, 100, 94) } }, { kinds: { a: kind(94, 6, 100, 84) } }); assert.deepEqual(fell.map((r) => r.verdict), Array(5).fill('NOT MET')); assert.equal(book({ kinds: { a: kind(99, 1, 100, 95) } }, { read: 18, kinds: { a: kind(95, 5, 100, 85) } })[4].verdict, 'NOT MET', 'in each register');
  assert.deepEqual(book({ two: 1, read: 1, kinds: { a: kind(1, 0, 1, 1) } }, { two: 1, read: 1, kinds: { a: kind(1, 0, 1, 1) } }).map((r) => r.verdict), Array(5).fill('MET'), 'one of one is all of them');
  assert.deepEqual(book({ two: 0, read: 0, kinds: { a: kind(0, 0, 0, 0) } }, { two: 0, read: 0, kinds: { a: kind(0, 0, 0, 0) } }).map((r) => r.verdict), Array(5).fill('NOT MET'), 'nothing read proves nothing'); assert.deepEqual(R.SHARES, { uk: { right: 0.99, found: 0.95 }, us: { right: 0.95, found: 0.85 }, read: 0.95 });
});
test('added: counts are summed, lists are joined, and what only one part has is kept', () => {
  assert.deepEqual(R.added([{ n: 1, kinds: { a: { x: 1 } }, wrong: ['p'], missed: { a: ['p'] } }, { n: 2, kinds: { a: { x: 3 } }, wrong: [], missed: { b: ['q'] } }, { n: 4, kinds: { a: { x: 5 } }, wrong: ['r'], missed: { a: ['r'] } }]), { n: 7, kinds: { a: { x: 9 } }, wrong: ['p', 'r'], missed: { a: ['p', 'r'], b: ['q'] } });
  calmly(R);
});
