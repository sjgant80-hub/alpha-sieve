// even.mjs — the rigidity layer, rebuilt. Round one let the engine's pin move a market's points, and the calendar lost its
// beat with them. Here every move stays where the market put it. The pin's stretch is read as a pace, how quiet the market
// was just then, and each move's size is weighed by it. The calendar's own shape is lifted out before the pin runs, so the
// pin cannot take it for drift, and it is all still there afterwards.
//   shapes(a, hands)     → for each hand, how big the moves at each of its places are against the usual move (1 is usual),
//                          measured on what the hands before it left
//   lift(a, hands, by)   → the sizes a with the shapes of by (a itself, if by is left out) taken out of them
//   pace(a, pin)         → { pace, clock }: how far the engine's pin stretches the time around each move, and the ticks of
//                          the evened clock, to ten digits: they are counted next, and two machines that differ in the
//                          sixteenth must not count a tick on the edge of a window two ways
//   own(a, hands)        → the ticks of the market's own clock, with nothing done to it but the calendar's shape lifted out
//   average(a, wide)     → the pin's strong rival in its place, what any desk would do first: each move against the mean of
//                          the moves within wide of it, on both sides. It has no clock
//   even(a, hands, pin)  → { a, clock, pace }: the sizes with the busy and quiet spells weighed out of them. pin is a
//                          setting of the pin { W, gamma }, or of its rival { wide }, or null, which changes nothing
//   spread(clock)        → how unevenly the clock ticks: the variance of its count over twenty ticks (0 a metronome, 20 chance)
//   apart(one, other)    → how far apart two clocks' laws of spacing are: the widest gap between the two (0 the same, 1 disjoint)
import { pinCounting } from '../vendor/fifth-number/src/pin.mjs';
import { numberVariance } from '../vendor/fifth-number/src/numvar.mjs';
import { events } from './rigid.mjs';
import { calm } from './calm.mjs';

export const SPAN = 20, LOOKS = 300, FLOOR = 0.2;                              // FLOOR: no place of a hand is taken to be quieter than a fifth of usual
const mean = (l) => l.reduce((s, x) => s + x, 0) / l.length, settled = (x) => Number(x.toPrecision(10));

export const shapes = calm((a, hands) => {
  let rest = Array.from(a);
  return hands.map((h) => {
    const whole = mean(rest), sum = new Array(h.bins).fill(0), count = new Array(h.bins).fill(0);
    rest.forEach((x, j) => { sum[h.at[j]] += x; count[h.at[j]]++; });
    const shape = sum.map((s, b) => (count[b] >= 2 ? s / count[b] / whole : 1));
    rest = rest.map((x, j) => x / Math.max(FLOOR, shape[h.at[j]]));
    return shape;
  });
});

export const lift = calm((a, hands, by = a) => { const own = shapes(by, hands); return a.map((x, j) => hands.reduce((r, h, k) => r / Math.max(FLOOR, own[k][h.at[j]]), x)); });

const tick = (a) => events(a.map((_, j) => j), a, 1);
export const own = calm((a, hands) => tick(lift(a, hands)).map(settled));

export const pace = calm((a, pin) => {
  const ticks = tick(a), clock = pinCounting(ticks, pin);
  const stretch = ticks.slice(1).map((t, i) => (t - ticks[i]) / (clock[i + 1] - clock[i])), middle = ticks.slice(1).map((t, i) => (t + ticks[i]) / 2);
  let i = 0;
  return { clock: Array.from(clock, settled), pace: a.map((_, j) => {
    const at = j - 0.5;                                                         // a move fills the bar that ends at its own row
    while (i !== middle.length - 2 && Math.sign(at - middle[i + 1]) === 1) i++;
    const f = Math.min(1, Math.max(0, (at - middle[i]) / (middle[i + 1] - middle[i])));
    return stretch[i] + f * (stretch[i + 1] - stretch[i]);
  }) };
});

export const average = calm((a, wide) => {
  const upTo = [0], usual = mean(a);
  for (const x of a) upTo.push(upTo[upTo.length - 1] + x);
  return { clock: null, pace: a.map((_, j) => {
    const from = Math.max(0, j - wide), to = Math.min(a.length, j + wide + 1), here = (upTo[to] - upTo[from]) / (to - from);
    return here > 0 ? usual / here : 1;
  }) };
});

export const even = calm((a, hands, pin) => {
  if (pin === null) return { a, clock: null, pace: null };
  const go = (sizes) => (pin.wide ? average(sizes, pin.wide) : pace(sizes, pin));
  const first = go(lift(a, hands)), again = go(lift(a, hands, a.map((x, j) => x * first.pace[j])));   // the second time round the calendar's shape is read with the spells already out
  return { a: a.map((x, j) => x * again.pace[j]), clock: again.clock, pace: again.pace };
});

export const spread = calm((clock) => numberVariance(clock, SPAN, LOOKS));

export const apart = calm((one, other) => {
  const law = (clock) => { const g = clock.slice(1).map((t, i) => t - clock[i]), m = mean(g); return Float64Array.from(g, (x) => x / m).sort(); };
  const A = law(one), B = law(other);
  let i = 0, j = 0, widest = 0;
  for (const next of Float64Array.from([...A, ...B]).sort()) {
    while (A[i] === next) i++;
    while (B[j] === next) j++;
    widest = Math.max(widest, Math.abs(i / A.length - j / B.length));
  }
  return widest;
});
