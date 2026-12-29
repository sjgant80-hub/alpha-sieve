// fifth.mjs — the fifth sealed run on the page: what a set of accounts gives when it is dropped as a PDF, held against the tags its
// filer put on the web page it was printed from, and against what the reader takes off that page. Every count is the record's
// (data/run-5.json), and the first measure is the sealed claims' (CLAIMS-5.md).
import * as T from './tell.mjs';
import { table } from './costs.mjs';
import { totals, long, pct } from './fourth.mjs';

const many = (x) => Number(x).toLocaleString('en-GB'), WHOSE = { uk: 'British', us: 'American' };
/** the first measure, on filings already used: how many were printed, the lines their filers had tagged, and how many the print gave */
export const FIRST = { filings: 150, there: 229, found: 204 };
/** WHY → what paper does to a page, in the words of the sealed claims */
export const WHY = 'A long name wraps, and its figures stand beside the middle of it. A sentence comes in pieces, and a piece of one passes for a title or for a heading of years. A heading of columns wraps: its years drift out of its title’s reach, or this year and last year change places.';
/** three(run) → each country’s print, the same print as it was read before, and the web page it was made from */
export const three = (run, how = 'cards') => table(['', '#Right, of those a tag can judge', '#Found, of those tagged', '#Gave a line, of those with two years'], ['uk', 'us'].flatMap((c) => [['off the paper', run[c]], ['the same print, before', run[c].first], ['the web page itself', run[c].web]].map(([what, x], i) => { const t = totals(x), of = (a, b) => `${i === 0 ? '<b>' : ''}${pct(a, b)}${i === 0 ? '</b>' : ''}<br>${many(a)} of ${many(b)}`; return [i === 0 ? `<b>${WHOSE[c]}, ${what}</b>` : `${WHOSE[c]}, ${what}`, of(t.right, t.judged), of(t.found, t.there), of(x.read, x.two)]; })), how);
/** off(run) → the filings with a page that runs off the paper, with a sheet that could not be read, or that would not print, in words */
export const off = ({ uk, us }) => {
  const all = (k) => uk[k].length + us[k].length, [wide, blind, none] = [all('cut'), all('unread'), all('unprinted')], have = (n, one, more) => `${many(n)} ${n === 1 ? one : more}`;
  return `${have(wide, 'filing has', 'filings have')} a page wider than the paper it was printed on. That page is named and not read, because half a figure looks like a whole one. Print it smaller, or drop the web page itself.${blind ? ` ${have(blind, 'has', 'have')} a sheet that could not be read, and it is named too.` : ''}${none ? ` ${have(none, 'filing', 'filings')} would not print, and the record names ${none === 1 ? 'it' : 'them'}.` : ''}`;
};
const PRINTS = 'These are prints that a browser makes. A glossy report that a designer laid out in columns was not counted here.';

/** fifth(d, REPO, rows) → the fold's text; rows are the rulings, already written out */
export const fifth = ({ run, seal }, REPO, rows) => `
  <p>The fourth run read each filing as the web page it was filed as. Most people keep accounts as PDFs, and nobody had counted what a PDF gives. So ${FIRST.filings} British filings that had been used already were printed and read again. Of the ${FIRST.there} lines their filers had tagged for both years, the web pages gave all ${FIRST.there} and the prints gave ${FIRST.found}.</p>
  <p>Paper takes a page apart: <a href="#failed">names wrap, sentences come in pieces, this year and last year change places</a>. So a new organ puts each page back together before the reader sees it. The reader itself was not touched.</p>
  <p>Then every set of accounts Companies House published for ${long(run.uk.day)} and every annual report the SEC listed for ${long(run.us.day)} was printed to PDF by Chrome, and read off the paper as this page reads a PDF you drop on it: ${many(run.uk.filings)} British filings and ${many(run.us.filings)} American, on ${many(run.uk.sheets + run.us.sheets)} sheets. None had been opened here before, and none was left out.</p>
  <div class="stack">${rows}</div>
  ${three(run)}
  <p>Each line is found on the web page by its words and its figures, and is judged there by its filer’s own tag. One that stands nowhere on the web page counts against the reader, whatever its figures are.</p>
  <p>${off(run)} ${PRINTS}</p>
  <p>Sealed at ${T.day(seal.at)} UTC in commit <a href="${REPO}/commit/${seal.commit}">${seal.commit.slice(0, 7)}</a>, ${seal.files} files, then <a href="${seal.run}">run in public</a>. <a href="CLAIMS-5.md">Its claims</a>, <a href="SEAL-5.json">its seal</a> and <a href="data/run-5.json">its record</a> are as they were sealed and as they fell.</p>`;

/** torn(d, where) → the failure our own count found, told as the others are */
export const torn = ({ run }, where = '<a href="#fifth">The fifth run</a> has every count.') => { const [uk, us] = ['uk', 'us'].map((c) => ({ now: totals(run[c]), was: totals(run[c].first), web: totals(run[c].web) })), share = (x) => pct(x.found, x.there); return `<h3>Found by our own count. A filing dropped as a PDF: <span class="fail">${FIRST.found} of ${FIRST.there} lines</span></h3><p>That is what ${FIRST.filings} printed British filings gave of the lines their filers had tagged. Read as web pages, the same filings gave every one.</p><p><b>Cause.</b> ${WHY}</p><p><b>Fixed.</b> Each page is put back together before the reader sees it, and that was tried on prints of filings nobody here had opened. Off paper it now finds <b>${share(uk.now)}</b> of the lines British filers tagged, where it found ${share(uk.was)}, and <b>${share(us.now)}</b> of the American ones, where it found ${share(us.was)}. The web pages themselves give ${share(uk.web)} and ${share(us.web)}. ${where}</p>`; };

/** section(d) → the paper's section on it; rules and kinds are the paper's own tables */
export const section = ({ run, seal }, rules, kinds) => `
<p>The fourth run read filings as the web pages they were filed as. Most people keep accounts as PDFs, and nobody had counted what one gives. ${FIRST.filings} British filings that had been used already were printed and read again: their filers had tagged ${FIRST.there} lines for both years, the web pages gave all ${FIRST.there}, and the prints gave ${FIRST.found}. ${WHY}</p>
<p>So a new organ, src/printed.mjs, puts a page back together before the line reader sees it. A name is joined to its row only where its next word had no room, or where the page would make no sense otherwise. A sentence is one line again, and so is a heading that wraps: where its two years stand on different lines, its words are dealt out to the two columns in every way there is, and only a way that leaves two whole dates counts. The pages are one run of lines, so a statement is not cut where the paper ends. The line reader is the one the fourth run sealed, to the byte.</p>
<p>The filers’ tags are on the web page and not on the print. So each line read off the paper is first found on the web page, by its words and its figures, and is judged there by the fourth run’s judge. A line that stands nowhere on the web page counts against the reader, whatever its figures are.</p>
<p>The organ, the judge on paper, the claims and the runner were hashed into SEAL-5.json (SHA-256 <code>${seal.sha}</code>, ${seal.files} files) and pushed as commit <code>${seal.commit.slice(0, 7)}</code> at ${T.day(seal.at)} UTC. Then every set of accounts in Companies House’s file for ${long(run.uk.day)} and every annual report on form 10-K in the SEC’s index for ${long(run.us.day)} was printed to PDF by Chrome, on A4 and on Letter, and read: ${many(run.uk.filings)} and ${many(run.us.filings)} filings on ${many(run.uk.sheets + run.us.sheets)} sheets, in public: <a href="${seal.run}">${seal.run.slice(8)}</a>. None had been opened here before. The British file is ${many(run.uk.bytes)} bytes, SHA-256 <code>${run.uk.sha256.slice(0, 16)}…</code>.</p>
${rules}
${three(run, 'wide')}
${kinds}
<p>${off(run)} ${PRINTS}</p>`;
