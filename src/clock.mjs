// clock.mjs — the series' own units. Years, quarters and months are counted as they are named, so twelve months is twelve,
// whatever their lengths; everything shorter is measured on the true clock, so a weekend is two days wide.
//   clock(ms) → { unit, step, x }: the axis the periods are read on, and the usual spacing on it. Rows are counted instead
//               when there are no dates, or when the gaps between them would swamp the clock
import { calm } from './calm.mjs';

const HOUR = 3600000, DAY = 24 * HOUR;
const date = (ms) => new Date(ms);
const LADDER = [                                                               // the longest spacing first: [at least, unit, position]
  [360 * DAY, 'year', (ms) => date(ms).getUTCFullYear()],
  [85 * DAY, 'quarter', (ms) => date(ms).getUTCFullYear() * 4 + Math.floor(date(ms).getUTCMonth() / 3)],
  [27 * DAY, 'month', (ms) => date(ms).getUTCFullYear() * 12 + date(ms).getUTCMonth()],
  [6 * DAY, 'week', (ms) => ms / (7 * DAY)],
  [DAY / 2, 'day', (ms) => ms / DAY],
  [HOUR / 4, 'hour', (ms) => ms / HOUR],
  [HOUR / 240, 'minute', (ms) => ms / 60000],
  [0, 'second', (ms) => ms / 1000],
];
const WIDEST = 16;                                                             // a trading day's bars, nights and weekends out, need about 5
const middle = (list) => { const s = Float64Array.from(list).sort(); return s[s.length >> 1]; };
const gaps = (list) => list.slice(1).map((x, i) => x - list[i]);

export const clock = calm((ms) => {
  const rows = { unit: 'row', step: 1, x: ms.map((_, i) => i) };
  if (ms.some((x) => x === null)) return rows;
  const usual = middle(gaps(ms)), [, unit, place] = LADDER.find(([least]) => usual >= least), x = ms.map(place), step = middle(gaps(x));
  return x[x.length - 1] - x[0] > WIDEST * step * x.length ? rows : { unit, step, x };
});
