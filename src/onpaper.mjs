// onpaper.mjs — the judge at work on paper. A filer's tags are on the web page and not on a print of it, so a line taken off
// the paper is first found on the web page it was printed from, and is then judged there by tagged.mjs as any other line is.
//   places(web, paper)   → for each line of the paper, which row of the web page says the same, counted from 1, or 0 where none does.
//                          Where several do, the first on the paper is the first on the page, and so on
//   judged(text, paper, taken, reader, every) → what judge() says of the lines taken off the paper. One that stands nowhere on the
//                          web page was put together wrongly, whatever its amounts are
//   alike(web, paper)    → { of, same }: the lines taken off the web page, and how many of them were taken off the paper too
import { judge } from './tagged.mjs';
import { calm } from './calm.mjs';

/** what a print may change is the spaces, the money signs and the kind of dash; and a raised mark, (1) or (a), it may lift off its line */
const said = (line) => line.toLowerCase().replace(/(?<=[a-z]) \((?:\d|[a-z])\)(?= .*\d)/, '').replace(/[^a-z\d()]/g, '');

export const places = calm((web, paper) => {
  const rows = new Map(), met = new Map();
  web.forEach((line, i) => { const k = said(line); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(i + 1); });
  return paper.map((line) => { const k = said(line), at = rows.get(k), n = met.get(k) || 0; met.set(k, n + 1); return at === undefined ? 0 : at[Math.min(n, at.length - 1)]; });
});

export const judged = calm((text, paper, taken, reader, every) => {
  const at = places(reader.rows(text), paper), row = (l) => at[l.row - 1], stands = taken.filter((l) => row(l) > 0);
  const r = judge(text, { rows: reader.rows, items: () => stands, evidence: (list) => ({ lines: list.map((l) => ({ ...l, row: row(l) })) }) }, every);
  const lost = taken.filter((l) => row(l) === 0).map(({ what, label, now, before }) => ({ what, label, now, before, by: 'nowhere on the web page', verdict: 'other', tags: [] }));
  return { ...r, lines: r.lines === null ? null : [...r.lines, ...lost] };
});

export const alike = calm((web, paper) => ({ of: web.length, same: web.filter((w) => paper.some((l) => l.what === w.what && l.now === w.now && l.before === w.before)).length }));
