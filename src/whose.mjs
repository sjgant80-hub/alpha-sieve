// whose.mjs — which of a report's tables are the company's own statements, for a whole year. The fifth run read American annual
// reports off paper and got one line in twenty-eight wrong, most of them the right line of the wrong table: a summary, one quarter,
// a parent company by itself, a joint venture, the next company in the same file. Each has lines of the same names. This stands
// between accounts.mjs, which finds the tables, and its choice among them.
//   sheets(items)         → where each balance sheet that adds up begins and ends: from its total assets to a total that comes to the same
//   spans(heading, years)  → how many months the column of each of those years covers, as their heading tells it: 12 for a year, NaN for a
//                           period it does not measure
//   own(lines, items)     → { items, broken }: the items of the company's own statements. broken is null, or the months this year's column
//                           covers and last year's where the two differ: they cannot be compared, and what came in and out is left out
//   read(pages)           → { macro, flow, risk, lines, broken }: what accounts.mjs makes of those alone
//   tidy(pages)           → the lines of a print as printed.mjs has them, less a footnote that ran into the name of a row
//   taken(pages)          → the same as read, off a print
import { items, evidence, figures, heads } from './accounts.mjs';
import { whole, known, taken as untitled } from './printed.mjs';
import { when } from './when.mjs';
import { calm } from './calm.mjs';

/** the statements stand together round the balance sheet. This many letters of prose between two rows of figures end them; a line shorter than SHORT is a heading or a note */
const PROSE = 2500, SHORT = 80;
/** a balance sheet has fewer lines than this from its total assets to its last total, a table's heading no more than this many, and its title stands no further above its years */
const FAR = 120, ABOVE = 9, REACH = 7;
const TITLES = { macro: 'Income statement', flow: 'Cash flow statement', risk: 'Balance sheet' }, KINDS = Object.keys(TITLES);

export const sheets = calm((list) => {
  const risk = list.filter((x) => x.statement === 'risk');
  return risk.filter((a) => /^total assets$/i.test(a.label) && a.now !== 0).flatMap((a) => risk.filter((x) => x.row > a.row && x.row - a.row < FAR && /^total\b/i.test(x.label) && x.now === a.now && x.before === a.before).slice(0, 1).map((x) => ({ from: a.row, to: x.row })));
});

const ONES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['twenty', 'thirty', 'forty', 'fifty'];
const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*', DAY = String.raw`(\d{1,2}[./]\d{1,2}[./]\d{2,4}|\d{1,2}(?:st|nd|rd|th)? ${MONTH}(?:,? \d{4})?|${MONTH}\.? \d{1,2}(?:,? \d{4})?)`;
/** what a heading says of time: so many months or weeks, one day to another, a year, a quarter, a period */
const TIME = new RegExp(String.raw`\b(\d{1,2}|(?:(?:${TENS.join('|')})[- ])?(?:${ONES.join('|')}))[- ](month|week)s?\b(?:[- ]periods?\b)?|(?:\bperiods?\b[^\d]{0,40}?)?\b${DAY}\)?(?: ?\([^)]*\))? ?(?:to|through|until|[-–—]) ?${DAY}|\b(years?|quarters?|periods?)\b`, 'gi');
const count = (word) => word.toLowerCase().split(/[- ]/).reduce((n, w) => n + (Number(w) || ONES.indexOf(w) + 1 || 10 * TENS.indexOf(w) + 20), 0);
/** the months from one day to another. A first day with no year is in the year of the last, or in the year before it */
const between = (days) => {
  const years = days.map((d) => (/\d{4}$|[./]\d\d$/.exec(d) || [''])[0]), dates = years[0] !== '' && years[1] === '' ? null : when(days.map((d, i) => `${d.replace(/(?<=\d)(?:st|nd|rd|th)/i, '')}${years[i] === '' ? `, ${years[1] || 2001}` : ''}`), true);
  if (dates === null) return NaN;
  const long = (dates.ms[1] - dates.ms[0]) / 86400000 + 1;
  return Math.round((long < 1 ? long + 365 : long) / 30.44);
};
export const spans = calm((heading, years) => {
  const said = [...heading.matchAll(TIME)].map(([, many, unit, from, to, word]) => (many ? (/^w/i.test(unit) ? Math.round((count(many) * 12) / 52) : count(many)) : from ? between([from, to]) : { y: 12, q: 3, p: NaN }[word[0].toLowerCase()]));
  if (said.every((x) => Object.is(x, said[0]))) return years.map(() => (said.length === 0 ? 12 : said[0]));
  // one year's name may stand over the columns of several; part of a year has a column to itself
  while (said.length < years.length) said.splice(Math.max(0, said.indexOf(12)), 0, 12);
  return said.slice(-years.length);
});

const what = (x) => evidence([x]).lines[0]?.what;
/** the tables of a list of items in their order, each with the lines the reader has a use for */
const tables = (list) => {
  const all = new Map();
  for (const x of list) { if (!all.has(x.table)) all.set(x.table, { id: x.table, statement: x.statement, first: x.row, lines: [] }); const t = all.get(x.table), is = what(x); t.last = x.row; if (is !== undefined) t.lines.push({ ...x, is }); }
  return [...all.values()].filter((t) => t.lines.length > 0);
};
/** where the prose begins above a sheet, and below it: at the last row of figures before it on either side */
const ends = (lines, sheet) => [[sheet.from, -1, 1], [sheet.to, 1, lines.length]].map(([start, step, edge]) => {
  let at = start, prose = 0;
  for (let row = start; lines[row - 1] !== undefined; row += step) {
    const line = lines[row - 1];
    if (figures(line).list.length > 1) { prose = 0; at = row; } else if (line.length >= SHORT && (prose += line.length) > PROSE) return at;
  }
  return edge;
});
/** the first statements of all three kinds that stand together round a balance sheet; where none do, every table there is.
 *  A kind that comes round again after another is another company's */
const together = (lines, list, all) => {
  for (const sheet of sheets(list)) {
    const [top, bottom] = ends(lines, sheet), near = all.filter((t) => t.first >= top && t.last <= bottom);
    if (KINDS.every((k) => near.some((t) => t.statement === k))) return near.filter((t, i) => { const j = near.findIndex((u) => u.statement === t.statement); return near.slice(j, i).every((u) => u.statement === t.statement); });
  }
  return all;
};

const titled = (line) => items([{ n: 1, lines: [line, '2026 2025', 'A 2 1'] }]).length > 0;
/** the months that this year's column of a table covers, and last year's */
const covered = (lines, t) => {
  const end = t.first - 1, over = lines.slice(Math.max(0, end - ABOVE), end), above = over.slice(Math.max(0, over.findLastIndex(titled))).filter((l) => !/[.:;]$/.test(l)), years = above.map((l, k) => [heads(l), heads(`${above[k - 1]} ${l}`)].find((y) => y.length > 0)).findLast((y) => y !== undefined) || [], [a, b] = [...new Set(years)].sort((x, y) => y - x);
  const long = spans(above.join('\n'), years);
  if (b === undefined) return years.length === 2 ? long : [12, 12];                                    // two periods that ended in one year
  // of three columns for one year the last, as the line reader has it
  const seat = (y) => { let k = years.indexOf(y); while (years[k + 1] === y) k++; return k; };
  return [long[seat(a)], long[seat(b)]];
};

/** a change in cash that is not the company's: what the rate of exchange did, an overdraft, cash held for others or for sale, a business bought or sold */
const NARROW = /\b(?:due to|overdraft|held (?:at|by|for)|held-for|classified|dispos|divest|deconsolidat|businesses)/i;
/** the lines of a table that have the name of a line wanted and are something else */
const others = (lines) => {
  const of = (is, some = lines) => some.filter((x) => x.is === is), over = (x) => lines.slice(0, lines.indexOf(x)), under = (x) => lines.slice(lines.indexOf(x));
  const [[owed], [soon], cash, made, cost, later] = ['what is owed', 'what is owed within a year', 'change in cash', 'what operations made', 'what it cost', 'what is owed later'].map((is) => of(is));
  const debt = of('borrowings', owed === undefined ? lines : over(owed)), early = soon === undefined ? [] : debt.filter((x) => over(soon).includes(x));
  return [
    ...cash.filter((x) => NARROW.test(x.label) && (!/^net\b/i.test(x.label) || cash.some((y) => !NARROW.test(y.label)))),
    // "total operating income" over the costs is what came in; "total other expense" under what operations made is no cost of theirs
    ...made.filter((x) => /^total operating income$/i.test(x.label) && of('what it cost', under(x)).length !== 0), ...cost.filter((x) => /^total other\b/i.test(x.label) && of('what operations made', over(x)).length !== 0),
    // what is owed later and what is owed within a year come to all that is owed, or it is one line of the later part
    ...later.filter((x) => owed && soon && Math.abs(owed.now - soon.now - x.now) > 0.01 * Math.abs(owed.now)),
    // debt over the total of what falls due within a year is part of it, when there is more below; and debt of one name twice, with no such total between, is two parts of the company's
    ...(soon !== undefined ? (early.length === debt.length ? [] : early) : owed !== undefined && debt.length > 1 && debt.every((y) => y.label === debt[0].label) ? debt : []),
  ];
};
export const own = calm((lines, list) => {
  const mine = together(lines, list, tables(list)), flows = ['macro', 'flow'].map((k) => mine.find((t) => t.statement === k && t.lines.length > 1)).filter((t) => t !== undefined);
  const broken = flows.map((t) => covered(lines, t)).find(([a, b]) => !Object.is(a, b)) || null, left = mine.filter((t) => broken === null || t.statement === 'risk');
  const ids = new Set(left.map((t) => t.id)), out = new Set(left.flatMap((t) => others(t.lines)).map((x) => `${x.row} ${x.label}`));
  return { items: list.filter((x) => ids.has(x.table) && !out.has(`${x.row} ${x.label}`)), broken };
});

/** what is made of a run of lines, each with the page it is on and its place there */
const told = (run) => { const lines = run.map((l) => l.text), { items: list, broken } = own(lines, items([{ n: 1, lines }])), found = evidence(list); return { ...found, broken, lines: found.lines.map((l) => ({ ...l, page: run[l.row - 1].page, row: run[l.row - 1].row })) }; };
export const read = calm((pages) => told(pages.flatMap((p) => p.lines.map((text, i) => ({ text, page: p.n, row: i + 1 })))));

export const tidy = calm((pages) => {
  const all = whole(pages);
  return { ...all, lines: all.lines.map((l) => { const { list } = figures(l), name = (/^(.+?) \([\da-z]\) [A-Z]/.exec(l) || [])[1]; return list.length > 1 && name !== undefined && known(name) ? [name, ...list].join(' ') : l; }) };
});
export const taken = calm((pages) => {
  const { lines, page, row } = tidy(pages), run = lines.map((text, i) => ({ text, page: page[i], row: row[i] })), found = evidence(items([{ n: 1, lines }])), lost = KINDS.filter((k) => !found.lines.some((l) => l.reader === k));
  if (lost.length === 0) return told(run);
  // a statement whose title was not printed printed.mjs knows by its lines: the title is put back, over what stands above its years
  const above = (l) => l.length < SHORT && !/[.:;]$/.test(l) && figures(l).list.length < 2, titles = new Map();
  for (const l of untitled(pages).lines.filter((x) => lost.includes(x.reader))) {
    const at = run.findIndex((x) => x.page === l.page && x.row === l.row), years = lines.slice(0, at).findLastIndex((x) => heads(x).length !== 0), over = lines.slice(Math.max(0, years - REACH), Math.max(0, years));
    titles.set(years - over.length + over.findLastIndex((x) => !above(x)) + 1, TITLES[l.reader]);
  }
  return told(run.flatMap((x, i) => (titles.has(i) ? [{ ...x, text: titles.get(i) }, x] : [x])));
});
