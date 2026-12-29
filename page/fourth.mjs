// fourth.mjs — the fourth sealed run on the page: how well the instrument takes the lines out of a set of accounts, held
// against the tags their filers put on them. Every count is the record's (data/run-4.json), or of the filings it names
// (data/missed.json).
import * as T from './tell.mjs';
import { table } from './costs.mjs';

const many = (x) => Number(x).toLocaleString('en-GB'), sum = (list, f) => list.reduce((s, x) => s + f(x), 0), total = (r, k) => sum(Object.values(r.kinds), (x) => x[k]);
export const long = (d) => new Date(`${d}T00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** pct(count, of) → a share to two places, and never 100% unless it is all of them */
export const pct = (count, of) => (of === 0 ? '—' : count === of ? '100%' : count === 0 ? '0%' : `${(Math.floor((1e4 * count) / of) / 100).toFixed(2)}%`);
export const KINDS = {
  'what came in': 'What came in: turnover, revenue', 'what it cost': 'What it cost', 'what operations made': 'What operations made', 'what was left': 'What was left: profit after tax', 'what was left, all told': 'What was left, all told: comprehensive income',
  'cash from operations': 'Cash from operations', 'change in cash': 'Change in cash', 'cash at the end': 'Cash at the end', 'what is owed': 'What is owed, in all', 'what is owed within a year': 'Owed within a year', 'what is owed later': 'Owed later',
  'what is owned outright': 'Owned outright: net assets, equity', borrowings: 'Borrowings',
};
/** totals(x) → what was right of what could be judged, and found of what was there, over every kind of line */
export const totals = (x) => ({ right: total(x, 'right'), judged: total(x, 'right') + total(x, 'other'), found: total(x, 'found'), there: total(x, 'there') });
/** counts(register) → its totals, by the reader the page uses now and by the one it had before */
export const counts = (r) => ({ ...totals(r), unjudged: total(r, 'unjudged'), read: r.read, two: r.two, filings: r.filings, first: { ...totals(r.first), read: r.first.read } });
/** WHY → what was wrong with the first reader, in the words of the sealed claims */
export const WHY = 'The cells of a row came apart when each held a block of its own. A bracket with a space in it lost its minus sign. Dates such as 5.4.26 were not seen as years. British names, turnover and creditors and shareholders’ funds, were not known. And the first table that fitted was believed, whoever’s figures it held.';
/** low(d) → why some cells of the table are low, and what the lines counted as wrong are, by what their filer called them */
export const low = ({ run, missed }, where = '<a href="data/missed.json">each filing behind them</a>') => {
  const at = (what, why) => missed.kinds[what][why].length, wrong = (c, what, tag) => run[c].wrong.filter((x) => (what === null || x.what === what) && x.tags.some((t) => tag.test(t))).length, owed = run.uk.missed['what is owed'].length, total = at('what is owed', TOTAL), left = run.uk.missed['what was left'].length;
  return `Two kinds of line make up ${many(owed + left)} of the ${many(sum(Object.values(run.uk.missed), (l) => l.length))} British ones it missed, and ${where} is on record with its cause. ${total === owed ? `All ${many(owed)}` : `${many(total)} of the ${many(owed)}`} missed amounts owed “in all” carry that tag on the balance sheet’s grand total, which has no name there and counts the company’s own capital in. Of the ${many(left)} missed profits, ${many(at('what was left', EQUITY))} stand only in a statement of changes in equity. Of the ${many(run.uk.wrong.length)} British lines counted as wrong, ${wrong('uk', 'what is owned outright', /^TotalAssetsLessCurrentLiabilities\b/)} are net assets that the filer tagged as assets less current debts, and ${wrong('uk', 'what is owed within a year', /^TradeCreditorsTradePayables\b/)} are creditors tagged as trade creditors. Of the ${many(run.us.wrong.length)} American ones, ${wrong('us', null, /\[(?!Nonrelated)\w*Member\]/)} carry the tag of one company, fund or segment inside the group. A dash: nothing of the kind to judge.`;
};
const TOTAL = 'on the balance sheet’s grand total, which has no name and counts the company’s own capital in', EQUITY = 'only in a statement of changes in equity';
export const LEFT = 'a profit that stands only in a statement of changes in equity, a statement of nine columns, a heading written “Mar 26 Mar 25”, a name a company has made for itself, such as “Revenue from tenants”, and a statement carried onto a page that has no title';

/** kinds(run) → each kind of line, how much of what was taken is right and how much of what is there was found, in both countries */
export const kinds = (run, how = 'cards') => table(['Kind of line', '#British, right', '#British, found', '#American, right', '#American, found'], Object.entries(KINDS).map(([k, words]) => [`<b>${words}</b>`, ...['uk', 'us'].flatMap((c) => { const x = run[c].kinds[k]; return [x.right + x.other === 0 ? '—' : `${pct(x.right, x.right + x.other)}<br>of ${many(x.right + x.other)}`, x.there === 0 ? '—' : `${pct(x.found, x.there)}<br>of ${many(x.there)}`]; })]), how);

/** fourth(d, REPO, rows) → the fold's text; rows are the rulings, already written out */
export const fourth = (d, REPO, rows) => {
  const { run, seal } = d, uk = counts(run.uk), us = counts(run.us);
  return `
  <p>When this page was read cold in the role of an analyst, the first question was how well it takes the lines out of a filing. Nobody had measured it, and it was poor. So the reader was built again, sealed, and tried on every set of accounts Companies House published for ${long(run.uk.day)} and every annual report on form 10-K the SEC listed for ${long(run.us.day)}: ${many(uk.filings)} British filings and ${many(us.filings)} American. None was opened here before the run, and none was left out${run.uk.listed > run.uk.pages ? `; ${many(run.uk.listed - run.uk.pages)} more held data and no page to read` : ''}.</p>
  <p>Accounts filed as web pages carry a tag on their figures, put there by whoever filed them. It says what the figure is, whose, and for which year. The reader never looks at a tag. A judge does, and holds every line the reader took against it. An odd tag counts against the reader, whoever’s slip it is.</p>
  <div class="stack">${rows}</div>
  ${kinds(run)}
  <p>${low(d)}</p>
  <p>${cap(LEFT)}: those it does not read, and it says nothing of them. A scanned page is named, so nobody assumes it was read.</p>
  <p>Sealed at ${T.day(seal.at)} UTC in commit <a href="${REPO}/commit/${seal.commit}">${seal.commit.slice(0, 7)}</a>, ${seal.files} files, then <a href="${seal.run}">run in public</a>. <a href="CLAIMS-4.md">Its claims</a>, <a href="SEAL-4.json">its seal</a> and <a href="data/run-4.json">its record</a> are as they were sealed and as they fell. The record holds no filing and no amount: how many there were, how each kind of line was judged, and the number of every filing where something went wrong, for anybody to look up.</p>`;
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** first(d) → the failure a cold reader found, told as the others are */
export const first = ({ run }, where = '<a href="#fourth">The fourth run</a> has every count.') => { const uk = counts(run.uk), us = counts(run.us); return `<h3>Found by a cold read. The lines of a filing: <span class="fail">${many(uk.first.read)} of ${many(uk.two)}</span></h3><p>That is how many of one day’s British filings the first reader on this page could take a usable line from. In Apple’s annual report for 2024 it took one region’s sales, 167,045, for the whole company’s, 391,035.</p><p><b>Cause.</b> ${WHY}</p><p><b>Fixed.</b> It was built again, and tried on filings nobody here had opened. It now gives a line in <b>${many(uk.read)} of ${many(uk.two)}</b>, and ${pct(uk.right, uk.judged)} of its British lines and ${pct(us.right, us.judged)} of its American ones are what the filer’s own tag says they are. Of Apple’s twelve lines it takes all twelve, and all are right. ${where}</p>`; };
