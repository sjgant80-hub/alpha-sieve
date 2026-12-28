// when.mjs — reading a column of dates the way the file's author wrote them. The whole column is read under one
// pattern: the first that fits every filled cell. Day-first and month-first are settled by the column itself (a 25 can
// only be a day; failing that, the reading that keeps time moving one way, then the one with the more even spacing).
//   when(cells, named) → { how, ms: [milliseconds UTC, or null for an empty cell] }, or null when it is not a column of dates
//     named: the heading says it is a date, so bare numbers (a year, 20240131, seconds since 1970) may be read as one
import { calm } from './calm.mjs';

const MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec';
const month = (word) => MONTHS.indexOf(word.slice(0, 3).toLowerCase()) / 3;
const CLOCK = String.raw`(?:(?:T|,? +)(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)? ?(am|pm)?(?: ?(z|utc|gmt|[+-]\d{2}:?\d{2}))?)?`;
const year = (text) => (text.length === 2 ? (Number(text) < 70 ? 2000 : 1900) + Number(text) : Number(text));

function at(y, m, d, clock) {
  const [h = 0, min = 0, s = 0, part = 0, half = '', zone = ''] = clock, day = Date.UTC(y, m, d), back = new Date(day);
  if (back.getUTCMonth() !== m || back.getUTCDate() !== Number(d)) return NaN;  // the 31st of February
  const hour = half ? (Number(h) % 12) + (half.toLowerCase() === 'pm' ? 12 : 0) : Number(h), z = /([+-])(\d{2}):?(\d{2})/.exec(zone);
  return day + hour * 3600000 + min * 60000 + s * 1000 + Math.floor(Number(`0.${part}`) * 1000) - (z ? Number(`${z[1]}1`) * (z[2] * 3600000 + z[3] * 60000) : 0);
}

const rule = (how, pattern, read, bare = false) => ({ how, pattern: new RegExp(`^${pattern}$`, 'i'), read, bare });
const THREE = String.raw`(\d{1,2})[-/ ](\d{1,2})[-/ ](\d{4}|\d{2})`, DOTTED = String.raw`(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})`;
export const PATTERNS = [
  rule('year, month, day', String.raw`(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})${CLOCK}`, ([y, m, d, ...c]) => at(year(y), m - 1, d, c)),
  rule('day.month.year', DOTTED + CLOCK, ([d, m, y, ...c]) => at(year(y), m - 1, d, c)),
  rule('month, day, year', THREE + CLOCK, ([m, d, y, ...c]) => at(year(y), m - 1, d, c)),
  rule('day, month, year', THREE + CLOCK, ([d, m, y, ...c]) => at(year(y), m - 1, d, c)),
  rule('day, month name, year', String.raw`(\d{1,2})[- ]([a-z]{3})[a-z]*[-, ]+(\d{4}|\d{2})${CLOCK}`, ([d, m, y, ...c]) => at(year(y), month(m), d, c)),
  rule('month name, day, year', String.raw`([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})${CLOCK}`, ([m, d, y, ...c]) => at(year(y), month(m), d, c)),
  rule('year, month', String.raw`(\d{4})[-/ ](\d{1,2})`, ([y, m]) => at(year(y), m - 1, 1, [])),
  rule('year, month name', String.raw`(\d{4})[- ]([a-z]{3})[a-z]*`, ([y, m]) => at(year(y), month(m), 1, [])),
  rule('month name, year', String.raw`([a-z]{3})[a-z]*[- ](\d{4}|\d{2})`, ([m, y]) => at(year(y), month(m), 1, [])),
  rule('year, quarter', String.raw`(\d{4})[- ]?q([1-4])`, ([y, q]) => at(year(y), 3 * q - 3, 1, [])),
  rule('quarter, year', String.raw`q([1-4])[- ]?(\d{4})`, ([q, y]) => at(year(y), 3 * q - 3, 1, [])),
  rule('yyyymmdd', String.raw`((?:19|20)\d{2})(\d{2})(\d{2})`, ([y, m, d]) => at(year(y), m - 1, d, []), true),
  rule('yyyymm', String.raw`((?:19|20)\d{2})(\d{2})`, ([y, m]) => at(year(y), m - 1, 1, []), true),
  rule('year', String.raw`(1[6-9]\d{2}|20\d{2})`, ([y]) => at(year(y), 0, 1, []), true),
  rule('seconds since 1970', String.raw`(\d{9,10}(?:\.\d+)?)`, ([s]) => Math.round(s * 1000), true),
  rule('milliseconds since 1970', String.raw`(\d{12,13})`, ([s]) => Number(s), true),
  rule('microseconds since 1970', String.raw`(\d{15,16})`, ([s]) => Math.floor(s / 1000), true),
  rule('nanoseconds since 1970', String.raw`(\d{18,19})`, ([s]) => Math.floor(s / 1000000), true),
];

/** turns(ms) → how many runs in one direction time falls into: one, in a file that is in order either way up */
const turns = (ms) => { let way = 0, runs = 0; ms.slice(1).forEach((x, i) => { const d = Math.sign(x - ms[i]); if (d !== 0 && d !== way) { way = d; runs++; } }); return runs; };
/** ragged(ms) → the widest gap over the usual one: a month read as a day leaves a hole at every year's end */
const ragged = (ms) => { const g = Float64Array.from(ms.slice(1), (x, i) => Math.abs(x - ms[i])).sort(); return g[g.length - 1] / g[g.length >> 1] || 0; };

export const when = calm((cells, named) => {
  const filled = cells.filter((c) => c !== '');
  if (filled.length === 0) return null;
  const fits = [];
  for (const p of PATTERNS) {
    if (p.bare && !named) continue;
    const ms = filled.map((c) => { const m = p.pattern.exec(c); return m ? p.read(m.slice(1)) : NaN; });
    if (!ms.some(Number.isNaN)) fits.push({ how: p.how, ms, turns: turns(ms), ragged: ragged(ms) });
  }
  if (fits.length === 0) return null;
  const best = fits.reduce((a, b) => ((b.turns - a.turns || b.ragged - a.ragged) < 0 ? b : a));
  let i = 0;
  return { how: best.how, ms: cells.map((c) => (c === '' ? null : best.ms[i++])) };
});
