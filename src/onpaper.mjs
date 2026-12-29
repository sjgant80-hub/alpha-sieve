// onpaper.mjs — the judge at work on paper. A filer's tags are on the web page and not on a print of it, so a line taken off
// the paper is first found on the web page it was printed from, and is then judged there by tagged.mjs as any other line is.
//   places(web, paper, rows) → for each of those rows of the paper, counted from 1, the row of the web page it stands on, or 0.
//                          It stands there when its words and its figures run on the page in that order, with nothing between
//                          them, and a row of the page ends with them, or with one or two pairs of figures more: a name may take
//                          two rows on the page and one on paper, and a sum in the next columns one row there and two here.
//                          Where that is so more than once, the first on the paper is the first on the page, and so on
//   judged(text, paper, taken, reader, every) → what judge() says of the lines taken off the paper. One that stands nowhere on the
//                          web page was put together wrongly, whatever its amounts are
//   alike(web, paper)    → { of, same }: the lines taken off the web page, and how many of them were taken off the paper too
import { judge } from './tagged.mjs';
import { calm } from './calm.mjs';

/** what a print may change is the spaces, the money signs, the kind of dash and the brackets: a style sheet draws them on the paper that
 *  the page's text has not, or leaves out those it has. Which sign is right the tags say. And a raised mark, 1 or (1) or (a), it may lift
 *  off its line: one between a name and two figures or more is left out. A dash is a figure where no word follows it, and every figure is kept apart from the next */
const said = (line) => line.toLowerCase().replace(/[£$€]/g, ' ').replace(/\( +/g, '(').replace(/ +\)/g, ')').replace(/(?<= )[-–—](?=(?: [^a-z]*)?$)/g, '0').replace(/(?<=[a-z:.)]) +(?:\([a-z\d]\)|[1-9])(?= .*\d\)? .*\d)/, '').replace(/\d[\d,.]*/g, (n) => `|${n.replace(/\D/g, '')}`).replace(/[^a-z\d|]/g, '');

/** the lines of a page as one run of text, and where in it each of them ends */
const run = (lines) => { const ends = new Map(); let text = ''; lines.forEach((l, i) => { const s = said(l); text += s; if (s !== '') ends.set(text.length, i + 1); }); return { text, ends }; };
/** the row that ends there, or one or two pairs of figures further on */
const ending = ({ text, ends }, k) => { const [two, four] = [/^(?:\|\d+){2}/, /^(?:\|\d+){4}/].map((pairs) => (pairs.exec(text.slice(k, k + 199)) || [''])[0].length); return ends.get([k, k + two, k + four].find((e) => ends.has(e))); };
const stands = (run, s) => { const out = []; for (let k = s === '' ? -1 : run.text.indexOf(s); k >= 0; k = run.text.indexOf(s, k + 1)) out.push(ending(run, k + s.length)); return out.filter((row) => row !== undefined); };

export const places = calm((web, paper, rows) => {
  const page = run(web), print = run(paper);
  return rows.map((row) => { const s = said(paper[row - 1]), at = stands(page, s); return at.length === 0 ? 0 : at[Math.min(stands(print, s).indexOf(row), at.length - 1)]; });
});

export const judged = calm((text, paper, taken, reader, every) => {
  const at = places(reader.rows(text), paper, taken.map((l) => l.row)), on = taken.map((l, i) => ({ ...l, row: at[i] })), found = on.filter((l) => l.row > 0);
  const r = judge(text, { rows: reader.rows, items: () => found, evidence: (list) => ({ lines: list }) }, every);
  const lost = on.filter((l) => l.row === 0).map(({ what, label, now, before }) => ({ what, label, now, before, by: 'nowhere on the web page', verdict: 'other', tags: [] }));
  return { ...r, lines: r.lines === null ? null : [...r.lines, ...lost] };
});

export const alike = calm((web, paper) => ({ of: web.length, same: web.filter((w) => paper.some((l) => l.what === w.what && l.now === w.now && l.before === w.before)).length }));
