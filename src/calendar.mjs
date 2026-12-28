// calendar.mjs — the hands of the calendar: which hour it was, which weekday, which day of the month, which month. They are
// read off the date itself, so a month is as long as it is. A hand is tried only when the earlier window sees it go round
// often enough to be learned from.
//   hands(ms, unit, size, rule) → [{ name, bins, at }]: at is the place of the hand at every move, bins how many it has.
//                                 size is how many of the moves are the earlier window's
import { calm } from './calm.mjs';

const HOUR = 3600000, DAY = 24 * HOUR, YEAR = 365.25 * DAY, date = (ms) => new Date(ms);
export const HANDS = Object.freeze([
  { name: 'minute', bins: 60, turn: HOUR, units: ['second', 'minute'], of: (ms) => date(ms).getUTCMinutes() },
  { name: 'hour', bins: 24, turn: DAY, units: ['second', 'minute', 'hour'], of: (ms) => date(ms).getUTCHours() },
  { name: 'weekday', bins: 7, turn: 7 * DAY, units: ['minute', 'hour', 'day'], of: (ms) => (date(ms).getUTCDay() + 6) % 7 },     // Monday first
  { name: 'monthday', bins: 31, turn: YEAR / 12, units: ['day'], of: (ms) => date(ms).getUTCDate() - 1 },
  { name: 'month', bins: 12, turn: YEAR, units: ['day', 'week', 'month'], of: (ms) => date(ms).getUTCMonth() },
  { name: 'quarter', bins: 4, turn: YEAR, units: ['quarter'], of: (ms) => Math.floor(date(ms).getUTCMonth() / 3) },
].map(Object.freeze));

export const hands = calm((ms, unit, size, rule) => {
  const seen = ms[size - 1] - ms[0];
  return HANDS.filter((h) => h.units.includes(unit) && seen >= rule.cycles * h.turn).map((h) => ({ name: h.name, bins: h.bins, at: ms.map(h.of) }));
});
