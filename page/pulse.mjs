// pulse.mjs — when it moves: the hands of the calendar as the page shows them. Cyan bars are the later window, the gold
// line is the shape the earlier one taught, and 1 is the usual move. The build writes these into the page and the browser
// works them out again, so they cannot differ.
import { esc, chance, share, and, missed } from './tell.mjs';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], two = (x) => String(x).padStart(2, '0');
const nth = (x) => `${x}${x % 100 >= 11 && x % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][x % 10] || 'th'}`;
/** HAND → what a hand is called, how one of its places is said, and the few letters under the chart */
export const HAND = {
  minute: { title: 'Minute of the hour', short: 'the minute', place: (b) => `minute ${two(b)}`, mark: (b) => (b % 15 === 0 ? two(b) : '') },
  hour: { title: 'Hour of the day', short: 'the hour', place: (b) => `${two(b)}:00`, mark: (b) => (b % 6 === 0 ? two(b) : '') },
  weekday: { title: 'Day of the week', short: 'the weekday', place: (b) => DAYS[b], mark: (b) => DAYS[b][0] },
  monthday: { title: 'Day of the month', short: 'the day of the month', place: (b) => `the ${nth(b + 1)}`, mark: (b) => ([0, 9, 19, 30].includes(b) ? String(b + 1) : '') },
  month: { title: 'Month of the year', short: 'the month', place: (b) => MONTHS[b], mark: (b) => MONTHS[b][0] },
  quarter: { title: 'Quarter of the year', short: 'the quarter', place: (b) => `the ${['first', 'second', 'third', 'fourth'][b]} quarter`, mark: (b) => `Q${b + 1}` },
};
const size = (x) => `${x.toFixed(x >= 9.95 ? 0 : x >= 0.095 ? 1 : 2)}×`;
/** ends(hand) → the places where the earlier window taught the biggest and the smallest moves */
export const ends = (h) => { const by = h.shape.map((x, b) => [x, b]).sort((a, b) => a[0] - b[0]); return { most: by.at(-1)[1], least: by[0][1] }; };
/** heading(receipt) → the line over the panel: which hands live, and how much they foretold */
export const heading = (r) => {
  if (!r.pulse) return r.v === 'alpha-sieve/2' ? 'When it moves: there is no calendar to try here' : 'When it moves: this receipt is from round one, before the calendar was tried';
  const up = r.pulse.hands.filter((h) => h.alive);
  return up.length ? `When it moves: <b>${and(up.map((h) => HAND[h.name].short))}</b> ${up.length === 1 ? 'lives' : 'live'}, ${share(r.pulse.share)} of the size of its moves, foretold` : `When it moves: <b class="none">none</b> of ${r.pulse.hands.length === 1 ? 'one hand' : `${r.pulse.hands.length} hands`} of the calendar lives`;
};
/** says(hand, alpha) → what became of it, in a sentence */
export const says = (h, alpha) => {
  const { most, least } = ends(h), P = HAND[h.name].place, cap = (s) => s[0].toUpperCase() + s.slice(1);
  if (!h.trial) return 'On trial';
  if (!h.alive) return `Dead: beaten by ${missed(h, alpha)}.`;
  return `${cap(P(most))}: ${size(h.shape[most])} the usual move, and ${size(h.later[most])} later. ${cap(P(least))}: ${size(h.shape[least])}, then ${size(h.later[least])}.`;
};
/** point(hand, b) → one place of a hand, read out */
export const point = (h, b) => `<b>${esc(HAND[h.name].place(b))}</b> · earlier <span class="gd">${size(h.shape[b])}</span> · later <span class="cy">${size(h.later[b])}</span> the usual move`;
const worst = (h) => Math.max(...Object.values(h.trial).map((t) => t.p));
/** charts(hands, alpha) → one chart a hand, as HTML */
export const charts = (hands, alpha) => hands.map((h, k) => {
  const top = Math.max(1.6, ...h.shape, ...h.later) * 1.04, up = (x) => ((100 * Math.max(0, x)) / top).toFixed(1), state = !h.trial ? '' : h.alive ? ' live' : ' dead';
  return `<figure class="hand${state}" style="--w:${Math.max(7, h.shape.length)}"><figcaption><b>${HAND[h.name].title}</b><span>${!h.trial ? 'on trial' : `${h.alive ? 'lives' : 'dead'}, p ${chance(worst(h))}`}</span></figcaption><div class="bars" data-k="${k}" style="--one:${up(1)}%" role="img" aria-label="${esc(HAND[h.name].title)}: ${esc(says(h, alpha))}">${h.shape.map((x, b) => `<i data-b="${b}" style="--a:${up(x)}%;--b:${up(h.later[b])}%"><s>${HAND[h.name].mark(b)}</s></i>`).join('')}</div><p>${esc(says(h, alpha))}</p></figure>`;
}).join('');
/** rows(hands) → the same numbers as a table to save */
export const rows = (hands) => hands.flatMap((h) => h.shape.map((x, b) => [h.name, `"${HAND[h.name].place(b)}"`, x, h.later[b], h.alive ? 'lives' : 'dead']));
