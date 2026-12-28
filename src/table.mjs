// table.mjs — any delimited text file as a table: commas, semicolons, tabs, bars or runs of spaces; quoted cells; notes
// above the header; a decimal comma where the file uses one.
//   table(text)          → { header: [names], rows: [[cells]], comma } or null when there is no table in it
//   number(cell, comma)  → the number in a cell, or NaN: 1,234.5 · 1.234,5 · (12.3) · $4 · 5% · 1e-3
import { calm } from './calm.mjs';

const MARKS = ['|', '\t', ';', ','];                                          // on a tie the comma gives way: it may be a decimal one

export const cells = calm((line, mark) => {
  if (mark === ' ') return line.trim().split(/\s+/);
  const out = [];
  let cell = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (quoted && line[i + 1] === '"') { cell += c; i++; } else quoted = !quoted; } else if (c === mark && !quoted) { out.push(cell.trim()); cell = ''; } else cell += c;
  }
  return [...out, cell.trim()];
});

/** number(cell, comma): comma true when the file writes one and a half as 1,5 */
export const number = calm((cell, comma) => {
  const bare = cell.replace(/[\s$£€¥%]/g, ''), plain = comma ? bare.replace(/\./g, '').replace(',', '.') : bare.replace(/,(?=\d{3}(?:\D|$))/g, ''), m = /^\((.+)\)$/.exec(plain);
  const text = m ? `-${m[1]}` : plain;
  return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(text) ? Number(text) : NaN;
});

const most = (counts) => { const seen = new Map(); for (const c of counts) seen.set(c, (seen.get(c) || 0) + 1); return [...seen].reduce((a, b) => (b[1] > a[1] ? b : a)); };

export const table = calm((text) => {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/).filter((l) => l.trim() !== '' && !l.startsWith('#')), some = lines.slice(0, 200);
  if (lines.length < 2) return null;
  let mark = ' ', best = 0;
  for (const m of MARKS) { const [width, times] = most(some.map((l) => cells(l, m).length)); if (width > 1 && times > best) { best = times; mark = m; } }
  const all = lines.map((l) => cells(l, mark)), [width] = most(all.map((r) => r.length)), comma = mark !== ',' && all.some((r) => r.some((c) => /^-?\d+,\d+$/.test(c))) && !all.some((r) => r.some((c) => /^-?\d+\.\d+$/.test(c)));
  const holds = (r) => r.length === width && r.some((c) => !Number.isNaN(number(c, comma))), start = all.findIndex((r, i) => holds(r) && holds(all[Math.min(i + 1, all.length - 1)]));
  if (start < 0) return null;
  const top = /^title$/i.test(all[0][0]) ? all[0] : all[start - 1] || [], above = all[start].map((_, i) => (top.length === width && top[i] !== '' ? top[i] : `column ${i + 1}`));   // a statistics office names the series on its first line
  return { header: above, rows: all.slice(start).filter((r) => r.length === width), comma };
});
