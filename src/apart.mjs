// apart.mjs — a file as a stranger has it, laid out as the series reader wants it: one row a date, one column a series.
// Offices and banks put several series into one column, years over quarters over months, the hour beside the date, or the
// dates across the page. Read as it stands, such a file gives a series that never was, and its reading looks like any other.
//   open(text, name, choice)  → open.mjs's answer, with laid: null when the file stood right already, or { way, held, kinds }:
//                               its columns are the series the file holds, and the one with the most numbers is read first
//   apart(text)               → { way, how, head, kinds, held: [{ label, kind, rows }] } or null for a file that stands right
//     way 'apart' several series in one column · 'across' a date to a column · 'joined' a date in parts, or a name put right
//         'alone' a column read by itself: it has gaps, or commas between its thousands
import { open as plain } from './open.mjs';
import { table, cells, number } from './table.mjs';
import { when } from './when.mjs';
import { calm } from './calm.mjs';

const TIME = /date|time|period|month|quarter|year|stamp|day|week/i, CLOCK = /^(date|time|time[ _]?period|timestamp|datetime)$/i, SIDE = /side|direction|aggressor|taker|maker/i, WAY = /^(buy|sell|b|s|bid|ask|up|down|[-+]?1|)$/i, WHO = /symbol|ticker|instrument|isin/i;
const MONTH = /^(month|mon|mm|period|quarter|qtr)$/i, DATE = /^(day|dd)$/i, PART = /hour|period|interval|slot/i, RETURN = /\bret\b|returns?\b|\bchg\b|change/i;
const VOLUME = /vol|qty|quantity|size|amount/i, PRICE = [/^(adj|adjusted)?[ _.]*close/i, /close|settle|last/i, /price|mid|rate|yield|value|index/i];               // as series.mjs has them
const COUNTED = /\b(trades|count|open|high|low|bid|ask)\b/i;
const NONE = /^(n\/?a|n\.a\.|nan|null|none|\.+|:|-+|x|c)?$/i, VALUE = /^(obs_?value|value|valor)$/i;                                                      // how a gap is written; the one column that holds the values
const MARKS = ['|', '\t', ';', ',', ' '], DAY = 86400000, NAMES = 'janfebmaraprmayjunjulaugsepoctnovdec';
/** two numbers are no series, and two dates in a row no heading; a heading stands among the first lines of a file */
const FEW = 3, TOP = 100;
const count = (list) => new Set(list).size, iso = (ms) => new Date(ms).toISOString().replace('T00:00:00.000Z', ''), share = (list, test) => list.filter(test).length / list.length, is = (n) => !Number.isNaN(n), lined = (text) => text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
/** what stands most often in a list, and how often */
const usual = (list) => { const seen = new Map(); for (const x of list) seen.set(x, (seen.get(x) ?? 0) + 1); return [...seen].sort((a, b) => b[1] - a[1])[0] ?? [0, 0]; };
/** a number, whichever way the file writes its decimals */
const figure = (c) => is(number(c, true)) || is(number(c, false));

const first = (y, m) => (m >= 1 && m <= 12 ? Date.UTC(y, m - 1, 1) : NaN), named = (word) => NAMES.indexOf(word.toLowerCase()) / 3 + 1;
const monday = (y, w) => { const d = Date.UTC(y, 0, 4); return d - ((new Date(d).getUTCDay() + 6) % 7) * DAY + (w - 1) * 7 * DAY; };   // the week with 4 January in it is the first
/** how a period is written, what it is, and the day it begins */
const KINDS = [
  ['years', /^(\d{4})$/, (y) => first(y, 1)],
  ['years', /^(\d{4})[-/](\d{4})$/, (y, z) => (z - y === 1 ? first(y, 1) : NaN)],
  ['half-years', /^(\d{4})[- ]?[BHS]([12])$/i, (y, h) => first(y, 6 * h - 5)],
  ['quarters', /^(\d{4})[- ]?Q([1-4])$/i, (y, q) => first(y, 3 * q - 2)],
  ['quarters', /^Q([1-4])[- ]?(\d{4})$/i, (q, y) => first(y, 3 * q - 2)],
  ['months', /^(\d{4})[- ]?M(\d{1,2})$/i, first],
  ['months', /^(\d{4})[-/ ](\d{1,2})$/, first],
  ['months', /^((?:19|20)\d{2})(\d{2})$/, first],
  ['months', /^(\d{4})[- ]([a-z]{3})[a-z]*$/i, (y, m) => first(y, named(m))],
  ['months', /^([a-z]{3})[a-z]*[- ](\d{4})$/i, (m, y) => first(y, named(m))],
  ['weeks', /^(\d{4})[- ]?W(\d{1,2})$/i, monday],
];
const period = (cell) => { for (const [kind, pattern, day] of KINDS) { const m = pattern.exec(cell); if (m !== null) return { kind, ms: day(...m.slice(1)) }; } return null; };
/** when.mjs on a whole column, once: it tries every pattern there is on every cell */
const SEEN = { true: new WeakMap(), false: new WeakMap() }, stamped = (list, sure) => { const seen = SEEN[sure]; if (!seen.has(list)) seen.set(list, when(list, sure)); return seen.get(list); };
/** a year that ends in the next, 2010-11 or 2010/11, all the way down a column: by itself such a cell reads as a month */
const taxed = (c) => c === '' || (/^\d{4}[-/]\d\d$/.test(c) && (c.slice(0, 4) - c.slice(5) + 1) % 100 === 0);
/** dated(cells, sure) → the date of every cell and what kind of period it is, or null when one of them is none. An empty cell has none.
 *  The first cell says at once whether the rest are worth reading */
const dated = (given, sure) => {
  const tax = given.every(taxed), list = tax ? given.map((c) => c.slice(0, 4)) : given, read = (c) => (sure ? period(c) : null), one = list.find((c) => c !== '') ?? '';
  if (read(one) === null && when([one], sure) === null) return null;
  const own = list.map(read), days = stamped(own.find(Boolean) ? list.map((c, i) => (own[i] ? '' : c)) : list, sure) ?? { how: null, ms: [] };
  const all = list.map((c, i) => own[i] ?? (c === '' ? { kind: '', ms: null } : { kind: 'days', ms: days.ms[i] ?? NaN }));
  return all.some((d) => Number.isNaN(d.ms)) ? null : { all, how: days.how, tax };
};
const day = (cell) => cell !== '' && dated([cell], true) !== null;

/** the fewest of these columns that still tell the rows of one date apart; what reads as words is kept before what reads as a code */
const telling = (rows, labels, date) => {
  const apart = (ks) => count(rows.map((r, i) => [date(i), ...ks.map((k) => r[k].replace(/\s+/g, ' '))].join('\n'))) === rows.length, words = (k) => share(rows, (r) => /[a-z]{3}/.test(r[k]));
  if (!apart(labels)) return null;
  let keep = labels;
  for (const k of [...labels].sort((a, b) => words(a) - words(b) || b - a)) { const less = keep.filter((x) => x !== k); if (apart(less)) keep = less; }
  return keep;
};
const gather = (rows, name) => { const out = new Map(); rows.forEach((r, i) => { const k = name(r, i); if (!out.has(k)) out.set(k, []); out.get(k).push(i); }); return [...out.values()]; };

/** the dates stand in one row, a column to each: every row under it is a series */
const across = (all, comma) => {
  const ends = (r) => r.findLastIndex((c) => c !== '') + 1, starts = (r) => r.findIndex((_, k) => dated(r.slice(k, ends(r)), true) !== null);
  const at = all.slice(0, TOP).findIndex((r, j) => { const from = starts(r), below = all.slice(j + 1, j + TOP); return from > 0 && ends(r) - from >= FEW && share(below, (b) => !is(number(b[0], comma))) > 0.5; });
  if (at < 0) return null;
  const top = all[at], from = starts(top), dates = dated(top.slice(from, ends(top)), true).all, rows = all.slice(at + 1), kinds = [...new Set(dates.map((d) => d.kind))];
  const keys = telling(rows, top.slice(0, from).map((_, k) => k), () => ''), name = (r, i) => (keys === null ? `row ${i + 1}` : keys.map((k) => r[k]).join(' · '));
  const ms = [], values = [], held = [];
  rows.forEach((r, i) => kinds.forEach((kind) => {
    const at = []; dates.forEach((d, k) => { const v = number(r[from + k].replace(/^(\S*\d) ?[a-z]{1,3}$/i, '$1'), comma); if (d.kind === kind && is(v)) { at.push(ms.length); ms.push(d.ms); values.push(v); } });
    if (at.length >= FEW) held.push({ label: name(r, i), kind: kinds.length > 1 ? kind : '', at });
  }));
  return { way: 'across', how: kinds.join(' and '), kinds, ms, held, cols: [{ name: 'value', values, said: (i) => String(values[i]) }] };
};

/** the numbers of a column. Beside a semicolon a comma is a decimal one, unless it always has three digits after it and the file shows it is not: a whole number without it, a second comma, a point after it, or its own count of decimals */
const numbers = (list, comma, decimals) => {
  const some = list.filter((c) => c.includes(',')), grouped = comma && some.length !== 0 && some.every((c) => /^[-+]?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(c)) && (!['', '3'].includes(decimals) || list.some((c) => /^[-+]?\d{1,3}$/.test(c) || /,.*[,.]/.test(c)));
  return { grouped, values: list.map((c) => number(grouped ? c.replace(/,/g, '') : c, comma && !grouped)) };
};
/** the rows of a table's width that stand over its first one: its names, and whatever else was put there */
const above = (text, [top]) => {
  const same = (r) => r.length === top.length && r.every((c, k) => c === top[k]), over = [];
  for (const l of lined(text).filter((x) => x.trim() !== '' && !x.startsWith('#'))) { const mark = MARKS.find((m) => same(cells(l, m))); if (mark !== undefined) return over.map((x) => cells(x, mark)).filter((r) => r.length === top.length); over.push(l); }
};

/** a file with no names at all, whose rows begin with a year, a month and a day, and then the hour where a day has several */
const christened = ({ header, rows }) => {
  if (!header.every((h, k) => h === `column ${k + 1}`) || !rows.every((r) => /^\d{4}$/.test(r[0]) && when([r.slice(0, 3).join('-')], true) !== null)) return header;
  return header.map((h, k) => ['year', 'month', 'day', count(rows.map((r) => r.slice(0, 3).join())) * 2 <= rows.length ? 'hour' : h][k] ?? h);
};
const standing = (text, t) => {
  const { comma } = t, over = above(text, t.rows), header = christened(t), columns = header.map((_, k) => t.rows.map((r) => r[k])), sure = (k) => k === 0 || TIME.test(header[k]);
  const tally = (cs) => cs.map((c) => (c === null ? 0 : count(c.all.map((d) => d.ms)))); let clocks = columns.map((c, k) => dated(c, sure(k)));
  // the day a file was made may stand on every row of it: the first column with three dates in it is the date, or with two in a short file, and one that is called just that comes before a date of something else
  const many = tally(clocks), least = (n) => { const good = many.map((_, k) => k).filter((k) => many[k] >= n); return good.find((k) => CLOCK.test(header[k])) ?? good[0]; };
  let at = least(3) ?? least(2); const alone = at === undefined;
  if (alone) {                                                                                                                             // or they stand across the page, or it is one year or one day in all, or a column whose name does not say so
    const wide = across([...over, ...t.rows], comma); if (wide !== null) return wide;
    at = least(1); if (at === undefined) { clocks = columns.map((c) => dated(c, true)); at = tally(clocks).findIndex((d, k) => d >= FEW && clocks[k].all.every((x) => /^(1[7-9]|2[01])\d\d-/.test(iso(x.ms ?? 0)))); }
  }
  // table.mjs begins at two rows of numbers one under the other: a date with a number that stands alone above them belongs to the series too
  const early = over.filter((r) => day(r[at]) && r.some((c, k) => k !== at && figure(c))), more = early.length === 0 ? null : dated([...early.map((r) => r[at]), ...columns[at]], true), all = more === null ? t.rows : [...early, ...t.rows];
  let date = (more ?? clocks[at]).all, used = [at], joined = more !== null || clocks[at].tax; const of = (k) => all.map((r) => r[k]);
  // the name of a column is lost when its first rows hold dates and no numbers: the row before them has it
  const says = (c) => !day(c) && !is(number(c, comma)), names = header.every(says) ? [] : over.filter((r) => r.every(says) && r.some((c, k) => k !== at && c !== '')), head = names.findLast((r) => r[at] === '') ?? names.findLast((r) => TIME.test(r[at])) ?? names[0] ?? header;
  // the rest of the date in columns of its own: the time of day, the month of a year, the number of the hour
  const hours = of(at + 1), month = head.findIndex((h, k) => k !== at && MONTH.test(h)), dd = head.findIndex((h, k) => k !== at && DATE.test(h));
  if (hours.every((c) => /^\d{1,2}:\d{2}/.test(c))) { const both = when(of(at).map((c, i) => `${c} ${hours[i]}`), true); if (both !== null) { date = both.ms.map((ms) => ({ kind: 'days', ms })); used = [at, at + 1]; } }
  if (month >= 0 && date.every((d) => d.kind === 'years')) {
    const quarter = /^q/i.test(head[month]) ? 'Q' : '', parts = all.map((r) => period(`${r[at]}-${/^\d$/.test(r[month]) ? quarter : ''}${r[month]}`)), days = dd >= 0 ? of(dd).map((c) => (Number(c) - 1) * DAY) : null;
    date = parts.map((p, i) => (p === null || !is(p.ms) ? { kind: '', ms: null } : days === null ? p : { kind: 'days', ms: p.ms + days[i] })); used = days === null ? [at, month] : [at, month, dd]; joined = true;
  }
  const parts = head.map((_, k) => k).filter((k) => !used.includes(k) && PART.test(head[k]) && of(k).every((c) => /^\d{1,3}$/.test(c)));
  if (parts.length !== 0 && date.every((d) => d.kind === 'days') && count(date.map((d) => d.ms)) * 2 <= date.length) {
    const spans = parts.map((k) => { const n = of(k).map(Number), low = n.reduce((a, b) => Math.min(a, b)); return { n, low, wide: n.reduce((a, b) => Math.max(a, b)) - low + 1 }; });
    const slot = date.map((_, i) => spans.reduce((s, p) => s * p.wide + p.n[i] - p.low, 0)), longest = new Map(); date.forEach((d, i) => longest.set(d.ms, Math.max(longest.get(d.ms) ?? 0, slot[i] + 1)));
    const most = [...longest.values()].sort((a, b) => a - b)[longest.size >> 1];                                                       // the day the clocks go back has an hour more
    date = date.map((d, i) => ({ kind: 'days', ms: d.ms + Math.round((slot[i] * DAY) / Math.max(most, longest.get(d.ms))) })); used = [...used, ...parts]; joined = true;
  }
  if (alone && count(date.map((d) => d.ms)) === 1) return null;
  const kept = date.map((d, i) => (d.ms === null ? -1 : i)).filter((i) => i >= 0), rows = kept.map((i) => all[i]), stamps = kept.map((i) => `${date[i].kind} ${date[i].ms}`), kind = (i) => date[kept[i]].kind;
  // whose numbers they are: words that tell the rows of a date apart, or a symbol, or as many codes as it takes, where they have half of the dates or more. What a trade was worth is no code, nor how many there were
  const sided = (k) => SIDE.test(head[k]) && rows.every((r) => WAY.test(r[k])), free = head.map((_, k) => k).filter((k) => count(rows.map((r) => r[k])) > 1), digits = (k) => share(rows, (r) => is(number(r[k], comma))) > 0.5;
  const labels = free.filter((k) => !digits(k) && !sided(k)), who = labels.filter((k) => WHO.test(head[k])), code = free.filter((k) => ![VOLUME, COUNTED, ...PRICE].some((p) => p.test(head[k])) && rows.every((r) => /^\d+$/.test(r[k])));
  const tell = (ks) => telling(rows, ks, (i) => stamps[i]), groups = (ks) => count(rows.map((r) => ks.map((k) => r[k]).join('\n'))), full = (ks) => ks !== null && groups(ks) * count(stamps) <= rows.length * 2;
  const found = tell(labels) ?? (who.length !== 0 ? who : code.map((_, i) => tell([...labels, ...code.slice(0, i + 1)])).find(full)) ?? [], keys = groups(found) * 3 > rows.length ? [] : [...found].sort((a, b) => a - b);      // a name to every row or so names no series
  const kinds = [...new Set(rows.map((_, i) => kind(i)))], places = head.findIndex((h) => /^decimals$/i.test(h)), mixed = kinds.length > 1;
  // the date once more, in seconds since 1970 or as 20240131, is no series: it is never a week from the date
  const echo = (k) => clocks[k] !== null && clocks[k].all.every((d, i) => d.ms === null || Math.trunc((d.ms - clocks[at].all[i].ms) / (7 * DAY)) === 0);
  const cols = head.map((_, k) => k).filter((k) => !used.includes(k) && !keys.includes(k) && !echo(k) && rows.some((r) => r[k] !== '')).map((k) => { const n = numbers(rows.map((r) => r[k]), comma, rows[0][places] ?? ''); return { ...n, name: head[k], side: sided(k), said: (i) => (is(n.values[i]) ? String(n.values[i]) : NONE.test(rows[i][k]) ? '' : rows[i][k].replace(/\t/g, ' ')) }; });
  const held = gather(rows, (r, i) => [...keys.map((k) => r[k]), mixed ? kind(i) : ''].join('\n')).map((at) => ({ label: keys.map((k) => rows[at[0]][k]).join(' · '), kind: mixed ? kind(at[0]) : '', at }));
  // it stands right when the sealed reader would take this column for the date, and every cell of it as it is
  const reads = (c, k) => when([c.find((x) => x !== '') ?? ''], sure(k)) !== null && stamped(c, sure(k)) !== null, right = () => !joined && head === t.header && columns.findIndex(reads) === at;
  return { way: held.length > 1 ? 'apart' : right() ? 'whole' : 'joined', how: kinds.map((k) => (k === 'days' ? clocks[at].how ?? 'year, month, day' : k)).join(' and '), kinds, ms: kept.map((i) => date[i].ms), held, cols };
};
/** a table that table.mjs cannot see, for it wants two rows of numbers one under the other: the rows that hold a date and a number, wherever they stand, and the last line of words above the first of them */
const picked = (text) => {
  const lines = lined(text), dates = (c) => /\d{4}/.test(c) && day(c);
  const [best] = ['\t', ';', ','].map((mark) => {
    const all = lines.map((l) => cells(l, mark)), good = all.map((r) => dates(r[0]) && r.slice(1).some(figure)), [width, n] = usual(all.filter((_, i) => good[i]).map((r) => r.length)), at = all.findIndex((r, i) => good[i] && r.length === width);
    const words = all.slice(0, Math.max(0, at)).filter((r) => r.length === width && r.slice(1).some((c) => c !== '') && r.every((c) => !day(c) && !figure(c)));
    const lost = all.slice(at).filter((r) => r.length === width && !dates(r[0]) && r.slice(1).some(figure)).length;
    return lost * 20 > n ? { n: 0 } : { n, rows: [words.findLast((r) => r[0] === '' || TIME.test(r[0])) ?? words[0] ?? new Array(width).fill('value'), ...all.filter((r, i) => good[i] && r.length === width)] };
  }).sort((a, b) => b.n - a.n);
  return best.n < FEW ? null : best.rows.map((r, i) => r.map((c, k) => (i === 0 && k === 0 ? 'date' : c.replace(/\t/g, ' '))).join('\t')).join('\n');
};
/** or a table of dates across the page in which every number carries a letter: that is how an office flags an estimate, and table.mjs sees no number there */
const flagged = (text) => {
  for (const mark of ['\t', ';', ',']) {
    const all = lined(text).map((l) => cells(l, mark)), [width] = usual(all.map((r) => r.length)), rows = all.filter((r) => r.length === width), has = (test) => rows.some((r) => r.some((c) => test.test(c)));
    const a = across(rows, mark !== ',' && has(/^-?\d+,\d+\b/) && !has(/^-?\d+\.\d+\b/)); if (a !== null && a.held.length !== 0) return a;
  }
  return null;
};
/** the last file laid out: its series are chosen one after the other, and the file is the same */
const LAST = { text: null, a: null };
const laidOut = (text) => { if (text !== LAST.text) { LAST.a = spread(text); LAST.text = text; } return LAST.a; };
const spread = calm((text) => {
  const seen = calm((x) => { const t = table(x); return t.rows.length < 2 ? null : standing(x, t); }), a = seen(text);
  if (a !== null && a.held.some((h) => h.at.length >= FEW)) return a;
  const b = calm(() => seen(picked(text)))(); return b === null ? calm(flagged)(text) ?? a : { ...b, way: b.way === 'whole' ? 'joined' : b.way };
});
export const apart = calm((text) => {
  const a = laidOut(text); if (a === null || a.way === 'whole') return null;
  return { way: a.way, how: a.how, head: ['date', ...a.cols.map((c) => c.name)], kinds: a.kinds, held: a.held.map(({ label, kind, at }) => ({ label, kind, rows: at.map((i) => [iso(a.ms[i]), ...a.cols.map((c) => c.said(i))]) })) };
});

const dull = (v) => v.every((x, i) => i < 2 || x - v[i - 1] === v[1] - v[0]), still = (v) => count(v) <= 1;
/** what changed hands stands beside a price under a short name; “Annual amounts outstanding of …” is a series like any other */
const traded = (x) => VOLUME.test(x.name) && x.name.length <= 24 && !/amounts/i.test(x.name);
/** the columns of a file that are series. One that only counts is none, while there is another, nor one that says the date over again: it begins with the year, or on every date it is the same for all the series there are. Where one column is there for the values, the others are notes on them; in a stack one that never moves is a note, and in a table with a column to a series it is a series that stood still */
const worth = (a) => {
  const stack = a.held.length > 1, cols = a.cols.map((c) => ({ ...c, of: a.held.map((h) => h.at.map((i) => c.values[i]).filter(is)) })).filter((x) => x.side !== true && x.of.some((v) => v.length !== 0)), moves = (x) => !x.of.every(dull);
  const again = (x) => {
    const said = a.held.flatMap((h) => h.at.filter((i) => is(x.values[i]))), on = new Map(); let shared = 0;
    return said.every((i) => x.said(i).startsWith(iso(a.ms[i]).slice(0, 4))) || (stack && said.every((i) => { const d = a.ms[i]; if (on.has(d)) shared++; else on.set(d, x.values[i]); return on.get(d) === x.values[i]; }) && shared * 3 > on.size);
  };
  const most = cols.filter((x) => a.held.reduce((s, h, j) => s + x.of[j].length * 2 - h.at.filter((i) => x.said(i) !== '').length, 0) > 0 && (moves(x) || (!stack && x.of.every(still)))), only = cols.filter((x) => VALUE.test(x.name));
  const real = only.length === 1 ? only : [most.filter((x) => !again(x)), most, cols].find((l) => l.length !== 0) ?? [], prices = real.filter((x) => !traded(x)), value = prices.length !== 0 ? prices : real.slice(0, 1), beside = real.filter((x) => !value.includes(x));
  // a day's volume is a series as well, and stands last; the size of one trade is none
  return { value, moving: value.filter(moves), volume: prices.length !== 0 ? beside[0] : undefined, beside: a.held.every((h) => count(h.at.map((i) => a.ms[i])) === h.at.length) ? beside : [], side: a.cols.find((c) => c.side === true) };
};
/** one series as the sealed reader wants it: its dates, its numbers without the gaps, and what changed hands where every row says it */
const lay = (a, { h, x }, volume, side) => {
  const at = h.at.filter((i) => is(x.values[i])), put = [['value', x], ...(volume !== undefined && at.every((i) => is(volume.values[i])) ? [['volume', volume]] : []), ...(side !== undefined ? [['side', side]] : [])];
  return [['date', ...put.map(([name]) => name)], ...at.map((i) => [iso(a.ms[i]), ...put.map(([, c]) => c.said(i))])].map((r) => r.join('\t')).join('\n');
};
/** a column called “Exchange rate” holds no changes */
const way = (choice, name) => choice.how || (RETURN.test(name.replace(/exchange/gi, '')) ? 'asis' : null);

export const open = calm((text, name, given) => {
  const choice = given ?? {}, a = laidOut(text), stands = a === null || a.way === 'whole', as = (x) => (x === null || !x.ok ? x : { ...x, how: way(choice, x.column), laid: null }), whole = () => as(plain(text, name, choice)), w = a === null ? { value: [] } : worth(a);
  if (w.value.length === 0) return stands ? whole() : { ok: false, why: 'no column of numbers was found beside the dates' };
  const from = w.moving.length !== 0 ? w.moving : w.value, lead = PRICE.map((p) => from.find((x) => p.test(x.name))).find((x) => x !== undefined) ?? from[0], order = [...(stands ? w.value : [lead, ...w.value.filter((x) => x !== lead)]), ...w.beside];
  const offers = order.flatMap((x) => a.held.map((h) => ({ h, x, n: h.at.filter((i) => is(x.values[i])).length, name: [h.label, h.label === '' || x !== lead ? x.name : '', h.kind].filter((c) => c !== '').join(' · ') }))).filter((o) => o.n >= FEW), columns = offers.map((o) => o.name);
  if (offers.length === 0) return stands ? whole() : { ok: false, why: 'fewer than three rows of any series in it hold both a date and a number' };
  const best = offers.filter((o) => o.x === lead).reduce((x, y) => (y.n > x.n ? y : x), { n: 0 }), one = offers.find((o) => o.name === choice.column) ?? (best.n === 0 ? offers[0] : best), apart = w.beside.includes(one.x);
  // a file that stands right is read as it always was, unless the column has gaps, commas between its thousands, or a neighbour taken for what changed hands
  const own = !stands || apart || one.x.grouped ? null : plain(text, name, { ...choice, column: one.name });
  if (own !== null && own.ok && own.column === one.name && (own.bar !== null || (own.values.length === one.n && (own.volume === null || w.volume !== undefined)))) return { ...as(own), columns };
  const r = plain(lay(a, one, apart ? undefined : w.volume, w.side), name, { ...choice, column: 'value' });
  return !r.ok ? r : { ...r, name, column: one.name, columns, rows: one.h.at.length, skipped: one.h.at.length - one.n, how: way(choice, one.name), dates: a.kinds.length > 1 ? one.h.kind : a.how, laid: { way: stands ? 'alone' : a.way, held: a.held.length, kinds: a.kinds } };
});
