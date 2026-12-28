// series.mjs — what the stranger dropped, as one series: which column is time, which is the price, whether there is
// volume and a side, and, when the file is ticks, the bars they make.
//   series(text, name, choice) → { ok, name, column, columns, dates, ms, values, volume, side, how, rows, skipped, bar }
//                                or { ok: false, why }
//     choice.column  the column to read (a name from columns); choice.how 'log' | 'diff' | 'asis'
import { table, number } from './table.mjs';
import { when } from './when.mjs';
import { calm } from './calm.mjs';

const TIME = /date|time|period|month|quarter|year|stamp|day|week/i, VOLUME = /vol|qty|quantity|size|amount/i, SIDE = /side|direction|aggressor|taker|maker/i;
const PRICE = [/^(adj|adjusted)?[ _.]*close/i, /close|settle|last/i, /price|mid|rate|yield|value|index/i], RETURN = /\bret\b|returns?\b|\bchg\b|change/i;
const SIGNS = { buy: 1, b: 1, bid: 1, 1: 1, '+1': 1, up: 1, sell: -1, s: -1, ask: -1, '-1': -1, down: -1 };
const no = (why) => ({ ok: false, why });

/** BARS: seconds. A tick file is read in the shortest bar that, at least half the time, is followed straight on by another */
export const BARS = [1, 5, 15, 30, 60, 300, 900, 1800, 3600, 14400, 86400];
export const bars = calm((ms, values, volume, side) => {
  const made = (seconds) => {
    const out = new Map();
    ms.forEach((t, i) => {
      const slot = Math.floor(t / (1000 * seconds)), size = volume ? volume[i] : 1, tick = side ? side[i] : Math.sign(i === 0 ? 0 : values[i] - values[i - 1]);
      const bar = out.get(slot) || { ms: slot * 1000 * seconds, value: 0, volume: 0, net: 0 };
      bar.value = values[i]; bar.volume += size; bar.net += tick * size; out.set(slot, bar);
    });
    const list = [...out.values()], runs = list.filter((b, i) => i !== 0 && b.ms - list[i - 1].ms === 1000 * seconds).length;
    return { seconds, list, steady: runs * 2 >= list.length };
  };
  let best = null;
  for (const seconds of BARS) { best = made(seconds); if (best.steady) break; }
  return { seconds: best.seconds, ms: best.list.map((b) => b.ms), values: best.list.map((b) => b.value), volume: best.list.map((b) => b.volume), side: best.list.map((b) => b.net / (b.volume || 1)) };
});

const usual = (ms) => { const s = Float64Array.from(ms.slice(1), (x, i) => x - ms[i]).sort(); return s[s.length >> 1]; };

export const series = calm((text, name, choice = {}) => {
  const t = typeof text === 'string' ? table(text) : null;
  if (t === null) return no('no table of numbers was found in this file');
  const col = (k) => t.rows.map((r) => r[k]), share = (k) => col(k).filter((c) => !Number.isNaN(number(c, t.comma))).length / t.rows.length;
  let clock = null;
  const timeAt = t.header.length === 1 ? -1 : t.header.findIndex((h, k) => { clock = when(col(k), k === 0 || TIME.test(h)); return clock !== null; });   // a lone column is the numbers
  const beside = timeAt + 1, hours = col(beside), second = timeAt >= 0 && hours.every((c) => /^\d{1,2}:\d{2}/.test(c)) ? beside : -1;
  if (second >= 1) clock = when(col(timeAt).map((c, i) => `${c} ${hours[i]}`), true);
  if (second >= 1 && clock === null) return no(`the times of day in the column “${t.header[second]}” could not be read`);
  const find = (test) => t.header.findIndex((h, k) => k !== timeAt && k !== second && test.test(h) && share(k) > 0.5), volumeAt = find(VOLUME), sideAt = t.header.findIndex((h) => SIDE.test(h));
  const numeric = t.header.map((_, k) => k).filter((k) => k !== timeAt && k !== second && k !== volumeAt && k !== sideAt && share(k) > 0.5);
  if (numeric.length === 0) return no('no column of numbers was found beside the dates');
  const named = numeric.find((k) => t.header[k] === choice.column), guess = PRICE.map((p) => numeric.find((k) => p.test(t.header[k]))).find((k) => k !== undefined), at = named ?? guess ?? numeric[0];
  const all = t.rows.map((r, i) => ({ ms: clock === null ? null : clock.ms[i], value: number(r[at], t.comma), volume: volumeAt < 0 ? 1 : number(r[volumeAt], t.comma), side: sideAt < 0 ? 0 : SIGNS[r[sideAt].toLowerCase()] ?? 0 }));
  const kept = all.filter((r) => !Number.isNaN(r.value) && !Number.isNaN(r.volume) && (clock === null || r.ms !== null));
  if (clock !== null) kept.sort((a, b) => a.ms - b.ms);
  if (kept.length < 2) return no('fewer than two rows hold both a date and a number');
  const pick = (k) => kept.map((r) => r[k]), base = { ok: true, name, column: t.header[at], columns: numeric.map((k) => t.header[k]), dates: clock === null ? null : clock.how, how: choice.how || (RETURN.test(t.header[at]) ? 'asis' : null), rows: t.rows.length, skipped: t.rows.length - kept.length };
  const ms = pick('ms'), values = pick('value'), volume = volumeAt < 0 ? null : pick('volume'), side = sideAt < 0 ? null : pick('side');
  if (clock === null || usual(ms) >= 30000) return { ...base, ms, values, volume, side, bar: null };
  const b = bars(ms, values, volume, side);
  return { ...base, ms: b.ms, values: b.values, volume: b.volume, side: b.side, bar: b.seconds };
});
