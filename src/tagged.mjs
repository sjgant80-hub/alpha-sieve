// tagged.mjs — the judge of the line reader. British and American accounts filed as web pages carry a tag on every figure, put
// there by whoever filed them: what it is, whose, and for which year. The reader never looks at a tag. This does, and says of
// each line the reader took whether the filer calls it the same thing.
//   facts(text)          → { marked, list }: every tagged figure, and the page with each one's text changed to its place in the list
//   years(list)          → the two dates most of a filing's figures are for, the newer first
//   judge(text, reader, every) → { years, lines, there }, reader being { rows, items, evidence }; every is true where the law has
//                          every figure of a statement tagged (the United States), so that a line with no tag is not the statement's
//       lines   one for each line taken: what, label, now, before, how it was judged, and its verdict
//                 right      its amounts carry the name, for the whole company, for the whole of the newest year and the one before;
//                            or the same two amounts do so somewhere else in the filing
//                 other      neither
//                 unjudged   its amounts carry no tag at all, and the same two are tagged under that name nowhere
//       there   each kind of line the filer tagged for both years, and whether the reader found it: right, or not at all
import { calm } from './calm.mjs';

/** the names a filer gives each kind of line; the first list is the line itself, the second what else it is rightly called */
export const NAMES = {
  'what came in': [['Revenues', 'SalesRevenueNet', 'RevenuesNetOfInterestExpense', 'TurnoverRevenue', 'IncomeEndowments'],
    ['RevenueFromContractWithCustomerExcludingAssessedTax', 'RevenueFromContractWithCustomerIncludingAssessedTax', 'InterestAndDividendIncomeOperating', 'InterestIncomeOperating', 'InterestIncomeExpenseNet', 'InterestIncomeExpenseOperatingNet', 'RegulatedAndUnregulatedOperatingRevenue', 'RegulatedOperatingRevenue', 'RealEstateRevenueNet', 'GrossInvestmentIncomeOperating', 'NetFinanceIncomeCosts']],
  'what it cost': [['CostsAndExpenses', 'BenefitsLossesAndExpenses', 'OperatingCostsAndExpenses', 'Expenditure', 'TotalExpenditure'], ['OperatingExpenses', 'NoninterestExpense', 'CostOfRevenue', 'UtilitiesOperatingExpense', 'InvestmentIncomeInvestmentExpense']],
  'what operations made': [['OperatingIncomeLoss', 'OperatingProfitLoss'], []],
  'what was left': [['NetIncomeLoss', 'ProfitLoss', 'NetIncomeExpenditureBeforeTransfersBetweenFundsOtherRecognisedGainsLosses'], ['NetIncomeLossAvailableToCommonStockholdersBasic', 'NetIncomeLossAttributableToParentDiluted', 'IncomeLossFromContinuingOperations', 'IncomeLossFromContinuingOperationsIncludingPortionAttributableToNoncontrollingInterest', 'ProfitLossOnOrdinaryActivitiesAfterTax', 'ProfitLossAttributableToOwnersParent', 'NetIncreaseDecreaseInNetAssetsResultingFromOperations']],
  'what was left, all told': [['ComprehensiveIncomeNetOfTax', 'ComprehensiveIncomeNetOfTaxIncludingPortionAttributableToNoncontrollingInterest', 'ComprehensiveIncomeExpense'], ['ProfitLoss']],
  'cash from operations': [['NetCashProvidedByUsedInOperatingActivities', 'NetCashFlowsFromUsedInOperatingActivities', 'NetCashGeneratedFromOperations'], ['NetCashProvidedByUsedInOperatingActivitiesContinuingOperations']],
  'change in cash': [['CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalentsPeriodIncreaseDecreaseIncludingExchangeRateEffect', 'CashAndCashEquivalentsPeriodIncreaseDecrease', 'IncreaseDecreaseInCashCashEquivalents'],
    ['CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalentsPeriodIncreaseDecreaseIncludingExchangeRateEffectContinuingOperations', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalentsPeriodIncreaseDecreaseExcludingExchangeRateEffect', 'CashAndCashEquivalentsPeriodIncreaseDecreaseExcludingExchangeRateEffect', 'IncreaseDecreaseInCashCashEquivalentsBeforeForeignExchangeDifferencesChangesInConsolidation', 'IncreaseDecreaseInCashCashEquivalentsAfterForeignExchangeDifferencesChangesInConsolidation']],
  'cash at the end': [['CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents'], ['CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalentsIncludingDisposalGroupAndDiscontinuedOperations', 'CashAndCashEquivalentsAtCarryingValue', 'Cash', 'CashCashEquivalents', 'CashCashEquivalentsCashFlowValue', 'CashBankOnHand']],
  'what is owed': [['Liabilities', 'TotalLiabilities'], []],
  'what is owed within a year': [['Creditors', 'CurrentLiabilities', 'LiabilitiesCurrent'], []],
  'what is owed later': [['Creditors', 'NonCurrentLiabilities', 'Non-currentLiabilities', 'LiabilitiesNoncurrent'], []],
  'what is owned outright': [['StockholdersEquity', 'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest', 'PartnersCapital', 'MembersEquity', 'NetAssetsLiabilities', 'Equity', 'CharityFunds'], ['PartnersCapitalIncludingPortionAttributableToNoncontrollingInterest', 'EquityAttributableToOwnersParent', 'AssetsNet']],
  borrowings: [['LongTermDebt', 'Borrowings'], ['LongTermDebtNoncurrent', 'DebtLongtermAndShorttermCombinedAmount', 'LongTermDebtAndCapitalLeaseObligations', 'LongTermDebtAndCapitalLeaseObligationsIncludingCurrentMaturities', 'LongTermDebtAndLeaseObligationExcludingCurrentMaturities', 'DebtAndCapitalLeaseObligations', 'DebtInstrumentCarryingAmount', 'UnsecuredLongTermDebt', 'LongTermLoansPayable', 'LongTermNotesPayable', 'NotesPayable']],
};
/** creditors go by one name whenever they fall due: the term stands beside it */
const TERM = { 'what is owed within a year': /^(?:WithinOneYear|CurrentFinancialInstruments)$/, 'what is owed later': /^(?:AfterOneYear|Non-?currentFinancialInstruments)$/i };
/** what may be more than nothing or less: a loss read as a profit is a wrong reading. What is owed or spent is an amount, and each filer has a way of its own to sign it */
const SIGNED = new Set(['what operations made', 'what was left', 'what was left, all told', 'cash from operations', 'change in cash', 'what is owned outright']);
/** British software often signs cash the other way round, what came in with a minus: there it is the page's own brackets and words that say which way it went */
const CASH = new Set(['cash from operations', 'change in cash']), OUT = /\b(?:used|absorbed|outflow|decrease)\b/i, IN = /\b(?:generated|provided|inflow|increase)\b/i;
const isTerm = (m) => Object.values(TERM).some((test) => test.test(m)), GROUP = /^(?:Consolidated|Group)$/;
/** last year's figure as last year's accounts gave it is last year's figure, unless this year's give another; and what a company's owners hold of it is what is owned outright */
const STATED = 'PreviouslyStatedAmount', OWNERS = 'TotalEquityAttributableToOwnersParentBeforeNon-controllingInterests';

const MARK = 7e8, attr = (s, k) => (new RegExp(`(?:^|\\s)${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(s) || []).slice(1).find((x) => x !== undefined) ?? '';
const bare = (s) => s.replace(/^.*:/, ''), words = (s) => s.replace(/<[^>]*>/g, ''), amount = (s) => Number(String(s).replace(/[^\d.]/g, ''));

/** a bracket may stand in a cell of its own before the figure; a dash there is another column's nothing */
const led = (before) => { const said = (s) => words(s).replace(/&nbsp;|&#160;/g, ' ').trimEnd(); return said(before).endsWith('(') || /[-–−]$/.test(said(before.replace(/^[\s\S]*<\/?(?:t[dhr]|p|div)\b[^>]*>/i, ''))); };

export const facts = calm((text) => {
  const when = new Map(), list = [], open = [];
  for (const [, head, body] of text.matchAll(/<(?:\w+:)?context\b([^>]*)>([\s\S]*?)<\/(?:\w+:)?context>/g)) {
    const date = (tag) => (new RegExp(`<(?:\\w+:)?${tag}[^>]*>\\s*(\\d{4}-\\d\\d-\\d\\d)`).exec(body) || [])[1], end = date('instant') || date('endDate'), start = date('startDate');
    when.set(attr(head, 'id'), { end, days: start ? Math.round((Date.parse(end) - Date.parse(start)) / 864e5) + 1 : 0, members: [...body.matchAll(/<\w+:(?:explicit|typed)Member[^>]*>\s*(?:<[^>]*>)?\s*([^<]*?)\s*</g)].map((m) => bare(m[1])) });
  }
  let marked = '', p = 0;
  for (const m of text.matchAll(/<(\/?)ix:nonFraction\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const inner = text.slice(p, m.index); p = m.index + m[0].length;
    if (open.length > 0 && /\d/.test(words(inner))) {                                                      // a figure with two tags on it is two facts, in one place
      const id = open[open.length - 1]; for (const k of open) { list[k].shown = words(inner).trim(); list[k].at = id; }
      marked += inner.replace(/<[^>]*>|[^<]+/g, (t) => (t[0] === '<' ? t : '')) + String(MARK + id);
    } else marked += inner;
    marked += m[0];
    if (m[1]) { open.pop(); continue; }
    list.push({ name: bare(attr(m[2], 'name')), shown: '', at: list.length, scale: Number(attr(m[2], 'scale')), minus: attr(m[2], 'sign') === '-', bracket: led(text.slice(Math.max(0, m.index - 400), m.index)), ...(when.get(attr(m[2], 'contextRef')) || { end: undefined, days: 0, members: [] }) });
    if (!/\/\s*$/.test(m[2])) open.push(list.length - 1);
  }
  return { marked: marked + text.slice(p), list };
});

export const years = calm((list) => {
  const n = new Map();
  for (const f of list) if (f.end !== undefined && f.members.every((m) => isTerm(m) || GROUP.test(m))) n.set(f.end, (n.get(f.end) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([end]) => end).sort().reverse();
});

/** same(printed, fact, power) → an amount printed in thousands or millions is the fact's, to the last place it is printed to */
const same = (printed, f, power) => Math.trunc(1.999999 * ((amount(f.shown) * 10 ** f.scale) / 10 ** power - Math.abs(printed)) * 10 ** (String(printed).split('.')[1] || '').length) === 0;

export const judge = calm((text, reader, every) => {
  const { marked, list } = facts(text), two = years(list), lines = reader.rows(text), seen = reader.rows(marked), taken = reader.evidence(reader.items([{ n: 1, lines }]));
  if (lines.length !== seen.length) return { years: two, lines: null, there: {} };
  // a year is as long as most of what is tagged for it: a quarter is not the year, nor are three years together
  const span = (end) => { const n = new Map(); for (const f of list) if (f.end === end && f.days > 0 && f.members.every((m) => GROUP.test(m))) n.set(f.days, (n.get(f.days) || 0) + 1); return [...n].sort((x, y) => y[1] - x[1])[0]?.[0]; };
  const long = two.map(span), key = (f) => [f.name, f.end, f.days, ...f.members.filter((m) => !GROUP.test(m)).sort()].join(' '), grouped = new Map(), said = new Set(list.filter((f) => !f.members.includes(STATED)).map(key));
  for (const f of list) if (f.members.some((m) => GROUP.test(m))) grouped.set(key(f), [...(grouped.get(key(f)) || []), amount(f.shown)]);
  /** is this fact that kind of line, for the whole company and the whole of that year? */
  const fits = (f, what, k, names = NAMES[what].flat()) => names.includes(f.name) && f.end === two[k] && (f.days === 0 || Math.abs(f.days - long[k]) < 32)
    && f.members.every((m) => GROUP.test(m) || (m === STATED && !said.has(key({ ...f, members: f.members.filter((x) => x !== STATED) }))) || (m === OWNERS && what === 'what is owned outright') || (what in TERM && f.name === 'Creditors' && TERM[what].test(m))) && (!grouped.has(key(f)) || f.members.some((m) => GROUP.test(m)) || grouped.get(key(f)).includes(amount(f.shown)));
  const out = { years: two, lines: [], there: {} };
  for (const line of taken.lines) {
    const { what, label, now, before } = line, places = new Set([...seen[line.row - 1].matchAll(/\b7\d{8}\b/g)].map((m) => Number(m[0]) - MARK)), here = list.filter((f) => places.has(f.at)), at = (x) => here.filter((f) => amount(f.shown) === Math.abs(x) && f.shown !== '');
    const a = now === 0 ? [] : at(now), b = before === 0 ? [] : at(before), names = NAMES[what].flat(), row = lines[line.row - 1], gone = !every && CASH.has(what) ? () => OUT.test(row) && !IN.test(row) : (f) => f.minus;
    const way = (x, f) => !SIGNED.has(what) || (x < 0) === (gone(f) || f.bracket || /^[(\-–−]/.test(f.shown));      // some filing software prints a deficit in brackets and tags it as a surplus: the page is what was signed
    const is = (l, name, k) => l.length === 0 || l.some((f) => f.name === name && fits(f, what, k) && way([now, before][k], f));
    const own = a.length + b.length > 0 && names.some((name) => is(a, name, 0) && is(b, name, 1));
    const both = own ? [] : names.map((name) => [0, 1].map((k) => list.filter((f) => f.name === name && f.shown !== '' && fits(f, what, k)))).filter(([x, y]) => x.length > 0 && y.length > 0);
    const again = !(now === 0 && before === 0) && both.some(([x, y]) => [0, 3, 6, 9].some((power) => x.some((f) => same(now, f, power) && way(now, f)) && y.some((f) => same(before, f, power) && way(before, f))));
    const verdict = own || again ? 'right' : a.length + b.length > 0 || (every && both.length > 0 && !(now === 0 && before === 0)) ? 'other' : 'unjudged', by = own ? 'its own tag' : again ? 'the same amounts elsewhere' : a.length + b.length > 0 ? 'its own tag' : 'no tag';
    out.lines.push({ what, label, now, before, by, verdict, tags: [...a, ...b].map((f) => `${f.name}${f.members.map((m) => ` [${m}]`).join('')} ${f.end}`) });
  }
  for (const what of Object.keys(NAMES)) {
    const tagged = (k) => list.filter((f) => amount(f.shown) > 0 && fits(f, what, k, NAMES[what][0]) && (!(what in TERM) || f.name !== 'Creditors' || f.members.some((m) => TERM[what].test(m))));
    if (tagged(0).length === 0 || tagged(1).length === 0 || out.lines.some((l) => l.what === what && l.verdict === 'unjudged')) continue;
    out.there[what] = out.lines.some((l) => l.verdict === 'right' && (l.what === what || tagged(0).some((f) => amount(f.shown) === Math.abs(l.now))));
  }
  return out;
});
