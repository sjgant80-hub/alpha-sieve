// feeds.mjs — the answer key for a file of numbers: the same office's feed for machines, read here by code that the instrument has
// no part in. The sixth sealed run holds what the page makes of an office's file against what that office's feed says is in it.
//   began(text)               → the first day of a period, as the offices write one, or null
//   key(kind, feed)           → [{ names, points: [[ms, value], …] }], every series the feed holds: what the office calls it, one list of
//                               words to a dimension in the feed's own order, and its numbers by the day each period begins. null for a
//                               feed with a period in it that no calendar knows
//   fits(label, names, loose) → is this label made of that series' names, in the office's own order, and of nothing else? loose: a month
//                               may stand in the file as its first day
//   same(s, points)           → has a series the feed's dates and numbers, every one of them and no others?
//   judged(open, tables, truth, draw, most) → what one file came to. open(text, name, choice) is the reader on trial, tables what was in
//                               the file, [{ name, text }], more than one where it was an archive; draw(list, n) takes n of a list blind
import { calm } from './calm.mjs';

const DAY = 86400000, MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec';
/** a day the calendar has, or null */
const on = (y, m, d = 1) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === Number(d) ? t.getTime() : null; };
const monday = (y, w) => { const d = Date.UTC(y, 0, 4); return d - ((new Date(d).getUTCDay() + 6) % 7) * DAY + (w - 1) * 7 * DAY; };       // the week with 4 January in it is the first
const WAYS = [
  ['years', /^(\d{4})(?:-?A1?)?$/, (y) => on(y, 1)],
  ['years', /^(\d{4})[-/](\d{4})$/, (y, z) => (z - y === 1 ? on(y, 1) : null)],
  ['half-years', /^(\d{4})[- ]?[SHB]([12])$/, (y, h) => on(y, 6 * h - 5)],
  ['quarters', /^(\d{4})[- ]?Q([1-4])$/, (y, q) => on(y, 3 * q - 2)],
  ['weeks', /^(\d{4})[- ]?W(0[1-9]|[1-4]\d|5[0-3])$/, monday],
  ['months', /^(\d{4})(?:-?M|-)?(\d\d)$/, (y, m) => on(y, m)],
  ['months', /^(\d{4}) ([A-Za-z]{3})[a-z]*$/, (y, m) => on(y, MONTHS.indexOf(m.toLowerCase()) / 3 + 1)],
  ['days', /^(\d{4})-(\d\d)-(\d\d)(?:T00:00:00(?:\.000)?Z?)?$/, on],
  ['days', /^(\d{4})(\d\d)(\d\d)$/, on],
  ['days', /^(\d\d)\/(\d\d)\/(\d{4})$/, (d, m, y) => on(y, m, d)],
];
const way = (text) => WAYS.find(([, pattern]) => pattern.test(String(text).trim()));
export const began = calm((text) => { const w = way(text); return w === undefined ? null : w[2](...w[1].exec(String(text).trim()).slice(1)); });

const number = (v) => (v === null || v === undefined || String(v).trim() === '' ? NaN : Number(v));
/** how often a series comes, by the usual distance between two of its dates */
const SPAN = [[300, 'years'], [150, 'half-years'], [80, 'quarters'], [27, 'months'], [6, 'weeks'], [0, 'days']];
const often = (points) => { const gaps = points.slice(1).map(([ms], i) => (ms - points[i][0]) / DAY).sort((a, b) => a - b); return SPAN.find(([d]) => (gaps[gaps.length >> 1] ?? 0) >= d)[1]; };
/** a series: its names, a list to a dimension, and last how often it comes, as its periods are written and by their distance */
const series = (names, pairs, period) => {
  const points = pairs.map(([p, v]) => [p, number(v)]).filter(([, v]) => !Number.isNaN(v)).sort((a, b) => a[0] - b[0]), written = way(period)?.[0], usual = often(points);
  return { names: [['value', 'obs_value', 'valor'], ...names.map((l) => l.filter((n) => typeof n === 'string').map((n) => n.trim()).filter((n) => n !== '')), [...new Set([written === undefined || written === 'days' ? usual : written, usual])]], points };
};
/** every place in a cube of these sizes */
const places = (sizes) => sizes.reduce((all, n) => all.flatMap((at) => Array.from({ length: n }, (_, i) => [...at, i])), [[]]);
const KEYS = {
  /** JSON-stat 2.0: Eurostat, Ireland's office. A period is known by its label, or by its code */
  stat: (j) => {
    const time = j.id.findIndex((d) => (j.role?.time ?? []).includes(d) || /^time$|^TLIST/i.test(d)), step = j.size.map((_, k) => j.size.slice(k + 1).reduce((a, b) => a * b, 1));
    const cats = j.id.map((d) => { const { index, label, unit } = j.dimension[d].category, ids = Array.isArray(index) ? index : index ? Object.keys(index).sort((a, b) => index[a] - index[b]) : Object.keys(label); return ids.map((id) => ({ id, label: label?.[id], unit: unit?.[id]?.label })); });
    const when = cats[time].map(({ id, label }) => (began(label ?? '') === null ? id : label));
    return places(j.size.map((n, k) => (k === time ? 1 : n))).map((at) => {
      const base = at.reduce((s, i, k) => s + i * step[k], 0), mine = at.map((i, k) => cats[k][i]).filter((_, k) => k !== time), values = when.map((_, i) => j.value[base + i * step[time]]);
      return series([...mine.map((c) => [c.id, c.label]), ...mine.filter((c) => c.unit).map((c) => [c.unit])], when.map((w, i) => [began(w), values[i]]), when.find((_, i) => typeof values[i] === 'number'));
    });
  },
  /** SDMX-JSON 1.0: the European Central Bank, Norway's bank, and the Bundesbank, whose feed writes nought beside a note that nothing exists */
  sdmx: (j) => {
    const d = j.data ?? j, st = d.structure ?? d.structures[0], flow = /dataflow\/[^/]+\/([^/]+)/.exec(st.links?.[0]?.href ?? '')?.[1], { observation: [{ values: periods }], series: dims } = st.dimensions, { series: attrs = [], observation: notes = [] } = st.attributes ?? {};
    const text = (v) => (v ? [v.id, v.name, ...Object.values(v.names ?? {})] : []), none = (v) => Number(v[0]) === 0 && notes.some((a, n) => a.id === 'OBS_STATUS' && a.values?.[v[n + 1]]?.name === 'N');
    return Object.entries(d.dataSets[0].series).map(([k, s]) => {
      const mine = k.split(':').map((i, n) => dims[n].values[i]), codes = mine.map((v) => v.id).join('.'), seen = Object.entries(s.observations);
      return series([[codes, `${flow}.${codes}`], ...mine.map(text), ...(s.attributes ?? []).map((i, n) => text(attrs[n]?.values?.[i]))], seen.map(([i, v]) => [began(periods[i].id) ?? began(String(periods[i].start ?? '').slice(0, 10)), none(v) ? null : v[0]]), periods[seen[0]?.[0]]?.id);
    });
  },
  /** Britain's ONS: the years, the quarters and the months of one figure */
  ons: (j) => ['years', 'quarters', 'months'].map((k) => series([[j.description.title, j.description.cdid]], (j[k] ?? []).map((r) => [began(r.date), r.value]), j[k]?.[0]?.date)).filter((s) => s.points.length !== 0),
  /** the Bank of Canada */
  valet: (j) => Object.entries(j.seriesDetail).map(([id, { label }]) => series([[id, label]], j.observations.map((o) => [began(o.d), o[id]?.v]), j.observations[0]?.d)),
  /** the World Bank: a row to a country and a year */
  bank: ([, rows]) => [...new Set(rows.map((r) => r.country.value))].map((c) => { const mine = rows.filter((r) => r.country.value === c); return series([[c, mine[0].countryiso3code]], mine.map((r) => [began(r.date), r.value])); }),
  /** Statistics Canada: the numbers of each vector, its title, and what its unit is called */
  vectors: ({ data, info, units }) => {
    const good = (list) => list.filter((x) => x.status === 'SUCCESS').map((x) => x.object), about = new Map(good(info).map((o) => [o.vectorId, o]));
    return good(data).map((o) => { const { SeriesTitleEn: title, memberUomCode: unit, coordinate } = about.get(o.vectorId); return series([...title.split(';').map((x) => [x]), [units[unit]], [`v${o.vectorId}`], [coordinate.replace(/(\.0)+$/, '')]], o.vectorDataPoint.map((p) => [began(p.refPer), p.value])); });
  },
  /** Brazil's central bank: one series, with no name */
  sgs: (j) => [series([], j.map((r) => [began(r.data), r.valor]))],
  /** DBnomics, ninety offices under one roof. Its files write NA for a nought, so a nought is no number of theirs */
  nomics: (j) => j.series.docs.map((d) => series([[`${d.series_name} (${d.provider_code}/${d.dataset_code}/${d.series_code})`, d.series_name, d.series_code]], d.period_start_day.map((p, i) => [began(p), ['NA', 0].includes(d.value[i]) ? null : d.value[i]]))),
};
export const key = calm((kind, feed) => { const all = KEYS[kind](feed); return all.some((s) => s.points.some(([ms]) => ms === null)) ? null : all; });

const plain = (s) => s.replace(/\s*\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(), GAP = /^[\s,·;|/]+/;
export const fits = calm((label, names, loose) => {
  const all = names.map((l) => l.map(plain)).concat(loose === true ? [['days']] : []);
  const from = (rest, k) => rest === '' || all.slice(k).some((l, n) => l.some((x) => rest.startsWith(x) && (rest === x || GAP.test(rest.slice(x.length))) && from(rest.slice(x.length).replace(GAP, ''), k + n + 1)));
  return label.trim() !== '' && from(plain(label), 0);
});
/** a feed may date a month, a quarter or a year by its last day where the file has its name: both are the one period, and it begins on one day */
const begins = (points) => {
  const days = points.map(([ms]) => new Date(ms)), step = days.every((d) => new Date(d.getTime() + DAY).getUTCDate() === 1) ? [12, 3, 1].find((n) => days.every((d) => (d.getUTCMonth() + 1) % n === 0)) : 0;
  return (ms) => { const d = new Date(ms); return step === 0 ? ms : Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - (d.getUTCMonth() % step), 1); };
};
export const same = calm((s, points) => { const day = begins(points); return s.values.length === points.length && points.every(([ms, v], i) => day(s.ms[i]) === day(ms) && Math.abs(s.values[i] - v) <= 1e-9 * Math.max(1, Math.abs(v))); });

/** two numbers are no series */
const FEW = 3;
export const judged = calm((open, tables, truth, draw, most) => {
  const whole = truth.filter((t) => t.points.length >= FEW), asked = draw(whole, most), called = (t) => t.names.map((l) => l.at(-1) ?? '').slice(1).join(' | '), shown = tables.map((t) => open(t.text, t.name)), ok = (s) => s !== null && s.ok;
  if (!shown.some(ok)) return { read: false, held: whole.length, offered: 0, first: false, asked: asked.length, found: 0, tried: 0, true: 0, lost: asked.map(called), false: [], why: shown[0]?.why ?? null };
  const offers = shown.flatMap((s, i) => (ok(s) ? s.columns.map((label) => ({ label, i })) : [])), theirs = new Map(), got = new Map();
  // whose a label is: with one series in the file it needs no name
  const mine = ({ label }) => { if (!theirs.has(label)) theirs.set(label, truth.length === 1 ? whole : [false, true].map((loose) => whole.filter((t) => fits(label, t.names, loose))).find((l) => l.length !== 0) ?? []); return theirs.get(label); };
  const get = ({ label, i }) => { const k = `${i} ${label}`; if (!got.has(k)) got.set(k, label === shown[i].column ? shown[i] : open(tables[i].text, tables[i].name, { column: label })); return got.get(k); };
  // a label may be that of several series only where all of them are one and the same
  const own = (o) => { const [one, ...more] = mine(o); if (one === undefined || !more.every((t) => JSON.stringify(t.points) === JSON.stringify(one.points))) return false; const s = get(o); return ok(s) && same(s, one.points); };
  const lost = asked.filter((t) => !offers.filter((o) => mine(o).includes(t)).slice(0, FEW).some(own)), tried = draw(offers, most), wrong = tried.filter((o) => !own(o));
  return { read: true, held: whole.length, offered: offers.length, first: shown.every((s, i) => ok(s) && own({ label: s.column, i })), asked: asked.length, found: asked.length - lost.length, tried: tried.length, true: tried.length - wrong.length, lost: lost.map(called), false: wrong.map((o) => o.label), why: null };
});
