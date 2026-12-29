// rulings3.mjs — the third sealed run's rule book: the two rulings that fell in round two, each with its cause put right, and
// what the instrument claims to find, looked for in twelve series more. The bounds are round one's, and none has moved.
//   rulings3(record)   → [{ id, says, predicted, verdict, count, of, need, detail }], under the numbers the rulings already have. In the
//                        first two, detail.before is what round two's own ruler, and its own start, make of the same twelve
import { atLeast, BOUNDS } from './rulings.mjs';
import { calm } from './calm.mjs';

const count = (list, test) => list.filter(test).length, total = (list, f) => list.reduce((s, x) => s + f(x), 0);
const inside = (x) => x >= 1 / BOUNDS.factor && x <= BOUNDS.factor;

export const rulings3 = calm(({ alpha, series }) => {
  const n = series.length, need = atLeast(n, alpha, BOUNDS.chance), row = (id, says, predicted, verdict, hits, of, needed, detail = {}) => ({ id, says, predicted, verdict, count: hits, of, need: needed, detail });
  const again = (id, says, hits) => row(id, says, 'MEASURED', hits >= need ? 'MEASURED' : 'VOID', hits, n, need), beats = (kind) => count(series, (s) => s.peaks.some((p) => p[kind] <= alpha));
  const paired = series.filter((s) => s.arms.instrument.alive >= 1), sizes = paired.map((s) => s.size.arrived), near = count(sizes, inside);
  const short = { of: total(series, (s) => s.short.of), refused: total(series, (s) => s.short.refused), ways: total(series, (s) => s.short.ways), answered: total(series, (s) => s.short.answered), before: total(series, (s) => s.short.before) };
  return [
    row(6, 'what the dial found arrives at its size, in each window’s own usual move', 'MEASURED', paired.length >= BOUNDS.pairs && near === paired.length ? 'MEASURED' : 'VOID', near, paired.length, paired.length, { unpaired: n - paired.length, least: Math.min(...sizes), most: Math.max(...sizes), before: count(paired, (s) => inside(s.arms.instrument.arrived)) }),
    row(13, 'the engine never answers a series too short for its window, whichever way its moves are taken', 'MET', short.of >= 1 && short.refused === short.of && short.answered === short.ways ? 'MET' : 'NOT MET', short.refused, short.of, short.of, short),
    again(1, 'peaks survive phase randomisation', beats('phase')),
    again(2, 'peaks survive IAAFT', beats('iaaft')),
    again(3, 'peaks survive the block bootstrap', beats('block')),
    again(14, 'the calendar’s rhythm in the size of the moves arrives in later time', count(series, (s) => s.pulse.pinned.hands.some((h) => h.alive))),
  ];
});
