// tell.mjs — what the page says about a reading, in words, from the numbers in it and nothing else. The build writes these
// words into the page and the browser works them out again, so they cannot differ.
import { READERS, PAIRS } from '../src/gate.mjs';

/** dial(rows, sigma) → what the earlier window made of the setting it chose: how often a real cycle stands above a copy of itself */
export const dial = (rows, sigma) => `scored <b>${rows.find((r) => r.sigma === sigma).auc.toFixed(3)}</b>, a coin toss is 0.5`;

export const NAMES = { macro: 'macro', flow: 'order flow', risk: 'risk' };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const few = (x) => { const a = Math.abs(x); return a >= 1000 ? Math.round(x).toLocaleString('en-GB') : a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : x.toFixed(2); };
/** period(12.003, 'hour') → '12.0 hours' */
export const period = (x, unit) => `${few(x)} ${unit}s`;
/** cycle(12.003, 'hour') → '12.0-hour' */
export const cycle = (x, unit) => `${few(x)}-${unit}`;
/** calendar(period, unit) → the beat of the calendar a period is, to within one part in a hundred, or null */
const BEATS = { hour: [[24, 'a day'], [12, 'half a day']], day: [[7, 'a week'], [365.25, 'a year']], month: [[12, 'a year'], [6, 'half a year'], [4, 'a third of a year'], [3, 'a quarter'], [2.4, 'a fifth of a year']] };
export const calendar = (p, unit) => { const b = (BEATS[unit] || []).find(([x]) => Math.abs(p / x - 1) < 0.01); return b ? b[1] : null; };
export const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
export const count = (n) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen'][n] ?? String(n);
export const times = (x) => `${few(x)}×`;
export const chance = (p) => (p >= 0.1 ? p.toFixed(2) : p >= 0.01 ? p.toFixed(3) : p.toFixed(4));
export const day = (t) => (typeof t === 'number' ? `row ${t.toLocaleString('en-GB')}` : String(t).replace('T', ' ').replace(/:00Z$|Z$/, ''));
const lift = (s) => s[0].toUpperCase() + s.slice(1);

/** says([rise, fall]) → what one reader supports, in words */
export const says = ([rise, fall]) => (rise + fall === 0 ? 'nothing to say' : rise && fall ? 'both sides open' : rise ? `a rise, ${rise} of 8` : `a fall, ${fall} of 8`);
const side = ([rise, fall]) => (rise && !fall ? 'only a rise' : fall && !rise ? 'only a fall' : rise ? 'either side' : 'nothing');

/** unit(k) → a unit of the sixteen-dimensional numbers by name */
export const unit = (k) => `e${String(k).split('').map((d) => '₀₁₂₃₄₅₆₇₈₉'[d]).join('')}`;
/** vector([0, 4, …]) → '4e₁ + 4e₁₀' */
export const vector = (v) => { const some = v.map((x, k) => [Number(x), k]).filter(([x]) => x !== 0); return some.length === 0 ? '0' : some.map(([x, k], i) => `${i === 0 ? (x < 0 ? '−' : '') : x < 0 ? ' − ' : ' + '}${Math.abs(x) === 1 ? '' : Math.abs(x)}${unit(k)}`).join(''); };

/** why(last, kind) → the reason for a verdict, in a sentence */
export const why = (last, kind) => {
  const quiet = last.pairs.filter((p) => p.silent), empty = READERS.filter((who) => last.evidence[who][0] + last.evidence[who][1] === 0);
  if (quiet.length && empty.length) return `${lift(empty.map((w) => NAMES[w]).join(' and '))} ${empty.length === 1 ? 'has' : 'have'} nothing to stand on${kind === 'filing' ? ': the filing carries no such statement' : empty.includes('macro') ? ': no wave survived its trial' : ''}. A reading needs all three.`;
  if (quiet.length) { const [a, b] = quiet[0].who; return `${lift(NAMES[a])} supports ${side(last.evidence[a])}, ${NAMES[b]} ${side(last.evidence[b])}. Their product is exactly zero, so there is no reading.`; }
  if (last.verdict === 'OPEN') return 'Nothing cancels and nothing is excluded: the three can be read together, and both sides are still open.';
  return `Nothing cancels. The three can be read together, and what they share is a ${last.verdict === 'RISING' ? 'rise' : 'fall'}.`;
};

/** landing(a, b) → the two units a pair's product lands on: the seats' numbers, exclusive-or'd */
export const landing = ([a, b], seats) => [...new Set(seats[a].flatMap((i) => seats[b].map((j) => i ^ j)))];

/** share(0.171) → '17%', share(1.174) → '117%', and 'none' when what lived pointed the wrong way */
export const share = (x) => (x > 0 ? `${x >= 1 ? Math.round(100 * x) : Number((100 * x).toPrecision(2))}%` : 'none');
/** heading(receipt) → the line over the spectrum */
export const heading = (r) => {
  if (r.kind === 'filing') return `${plural(r.pages.count, 'page')}, ${plural(r.lines.length, 'line')} the readers stand on`;
  if (r.refused) return `${r.refused.have} moves, and it needs ${r.refused.need}`;
  const n = r.peaks.length, a = r.forward.alive;
  return `${plural(n, 'cycle')} in the earlier window. ${a === 0 ? 'None lives' : a === 1 ? '1 lives' : `${a} live`} in the later one${a === 0 ? '' : `: ${share(r.forward.foretold)} of its movement, foretold`}`;
};

/** came(receipt) → how much of the size the earlier window promised arrived, each window held against its own usual move. Empty
 *  when nothing lives, and in a receipt made before this was measured */
export const came = (r) => (r.size && r.size.arrived !== null ? `${share(r.size.arrived)} of the promised size arrived` : '');
/** from(receipt) → the small line beside the heading: the file, the column, the windows, and how much of the promise came */
export const from = (r) => [r.file.name, ...(r.series && !r.refused ? [r.series.column, `${r.windows.moves.toLocaleString('en-GB')} moves in each window`, came(r)] : [])].filter(Boolean).join(' · ');

/** missed(peak, alpha) → which copies killed it, in words, or null when it lives */
export const KINDS = { phase: 'phase-randomised copies', iaaft: 'IAAFT copies', block: 'shuffled blocks' };
export const missed = (p, alpha) => { const by = Object.keys(KINDS).filter((k) => p.trial[k].p > alpha); return by.length === 0 ? null : by.map((k) => KINDS[k]).join(', '); };
export const bar = (p) => Math.max(...Object.keys(KINDS).map((k) => p.trial[k].bar));
export const worst = (p) => Math.max(...Object.keys(KINDS).map((k) => p.trial[k].p));

const dollars = (x) => (x >= 100 ? `$${Math.round(x).toLocaleString('en-US')}` : x >= 1 ? `$${x.toFixed(2)}` : `${Math.max(0, x * 100).toFixed(x < 0.01 ? 1 : 0)} cents`);
export { dollars, plural, PAIRS };

/** laid(l) → what was done to a table that did not stand one row a date and one column a series, said beside the box its series are chosen in */
export const laid = (l) => (!l ? '' : l.held > 1 ? `, one of ${l.held.toLocaleString('en-GB')} series ${l.way === 'across' ? 'with their dates across the page' : 'in one column'}` : l.way === 'across' ? ', its dates across the page' : l.way === 'joined' ? ', its table put in order first' : '');
/** broken(months) → what a set of accounts was not asked, because the year was changed in it; a length nobody could work out is null */
export const broken = ([now, before]) => `${now && before ? `This year’s column covers ${now} months and last year’s ${before}` : 'This year’s column and last year’s do not cover the same length of time'}: what came in and went out is not compared`;
