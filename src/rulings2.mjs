// rulings2.mjs — round two's rule book. The thirteen questions of round one are put again to twelve series nobody here had
// read, by round one's own code; the two that went red get what was rebuilt for them; and five are new. Every bound is
// here, fixed before any sealed number of this round existed.
//   layer(arm)         → the five rules a layer is held to on one series, its targets learned in the earlier window. A layer
//                        that does nothing is held to the same five, beside it
//   beside(one, other) → { gap, word } between two ways of evening the same series, in the share of the later sizes' variance
//                        foretold, over the hands that live in either; null when none does
//   rulings2(record)   → [{ id, says, predicted, verdict, count, of, need, detail }] for the eighteen, in order
import { rulings, atLeast, BOUNDS } from './rulings.mjs';
import { calm } from './calm.mjs';

export const BOUNDS2 = Object.freeze({
  ...BOUNDS,
  rigid: 2,           // over twenty ticks the later clock's count varies by a tenth of what chance would give (20), or less
  even: 2,            // the later clock ticks no more than twice and no less than half as unevenly as the earlier one
  alike: 0.1,         // the engine's own bound on how far apart two laws of spacing may be ...
  luck: 1.63,         // ... or, in a short window, what luck alone reaches one time in a hundred (Kolmogorov-Smirnov)
});

export const layer = calm(({ moves, pinned, bare }) => {
  const { early, late, apart } = pinned.clocks || { early: 0, late: Infinity, apart: 1 }, floor = (h) => Math.max(0, h.carried);
  const rules = {
    rigid: late <= BOUNDS2.rigid,
    even: late <= BOUNDS2.even * early && late >= early / BOUNDS2.even,
    alike: apart <= Math.max(BOUNDS2.alike, BOUNDS2.luck * Math.sqrt(2 / moves)),
    kept: bare.hands.every((h, k) => !h.alive || pinned.hands[k].alive),
    carried: pinned.hands.every((h, k) => floor(h) >= floor(bare.hands[k]) - 1 / Math.sqrt(moves)),
  };
  return { ...rules, holds: Object.values(rules).every(Boolean) };
});

export const beside = calm((one, other) => {
  const live = one.hands.map((h, k) => h.alive || other.hands[k].alive), share = (arm) => arm.hands.reduce((s, h, k) => s + (live[k] ? Math.max(0, h.carried) ** 2 : 0), 0);
  if (!live.includes(true)) return null;
  const gap = share(one) - share(other);
  return { gap, word: gap > BOUNDS2.tie ? 'WINS' : gap < -BOUNDS2.tie ? 'LOSES' : 'TIES' };
});

const total = (list, f) => list.reduce((s, x) => s + f(x), 0), count = (list, test) => list.filter(test).length;
const duel = (series, other) => {
  const met = series.map((s) => beside(s.pulse.pinned, s.pulse[other])).filter((d) => d !== null), of = (word) => count(met, (d) => d.word === word);
  return { met: met.length, wins: of('WINS'), ties: of('TIES'), losses: of('LOSES'), mean: met.length ? total(met, (d) => d.gap) / met.length : 0, unpaired: series.length - met.length };
};

export const rulings2 = calm((r) => {
  const n = r.series.length, first = rulings(r), need = atLeast(n, r.alpha, BOUNDS2.chance), row = (id, says, predicted, verdict, hits, of, needed, detail) => ({ id, says, predicted, verdict, count: hits, of, need: needed, detail });
  const alive = (s) => s.pulse.pinned.hands.some((h) => h.alive), rules = r.series.map((s) => ({ alive: alive(s), ...layer(s.pulse) })), living = rules.filter((x) => x.alive), held = count(rules, (x) => x.holds), heldAlive = count(living, (x) => x.holds);
  const each = ['rigid', 'even', 'alike', 'kept', 'carried'].map((k) => [k, count(rules, (x) => x[k])]), nothing = count(r.series, (s) => layer({ ...s.pulse, pinned: { ...s.pulse.bare, clocks: s.pulse.bare.own } }).holds);
  const quiet = Object.fromEntries(['shuffle', 'walk', 'storm'].map((kind) => { const runs = total(r.noise, (s) => s.beats[kind].runs), alarms = total(r.noise, (s) => s.beats[kind].alarms); return [kind, { runs, alarms, limit: atLeast(runs, r.alpha, BOUNDS2.chance) - 1 }]; }));
  const kinds = Object.values(quiet), runs = total(kinds, (q) => q.runs), bare = duel(r.series, 'bare'), average = duel(r.series, 'average'), t = r.tape;
  return [
    ...first.slice(0, 10),
    { ...first[10], says: 'the receipt rejects a single altered digit, the signature’s own label included' },
    row(12, 'the rebuilt rigidity layer holds on market series', 'MEASURED', 2 * held > n && 2 * heldAlive > living.length && living.length >= BOUNDS2.pairs ? 'MEASURED' : 'VOID', held, n, Math.floor(n / 2) + 1, { ...Object.fromEntries(each), living: living.length, livingHeld: heldAlive, nothing, engine: first[11].count }),
    first[12],
    row(14, 'the calendar’s rhythm in the size of the moves arrives in later time', 'MEASURED', living.length >= need ? 'MEASURED' : 'VOID', living.length, n, need, {}),
    row(15, 'noise has no rhythm: shuffled, walked at random, or in busy spells laid by dice', 'MET', kinds.every((q) => q.runs >= 1 && q.alarms <= q.limit) ? 'MET' : 'NOT MET', runs - total(kinds, (q) => q.alarms), runs, runs - total(kinds, (q) => q.limit), quiet),
    row(16, 'with the pin the calendar foretells more than with no pin', 'MEASURED', bare.met >= BOUNDS2.pairs && 2 * bare.wins > bare.met && bare.mean > BOUNDS2.tie ? 'MEASURED' : 'VOID', bare.wins, bare.met, Math.floor(bare.met / 2) + 1, bare),
    row(17, 'the pin against a running average, the way a desk would even a series first', null, average.mean > BOUNDS2.tie ? 'WINS' : average.mean < -BOUNDS2.tie ? 'LOSES' : 'TIES', average.wins, average.met, null, average),
    row(18, 'a real trade tape goes in whole: every trade once, in its own bar, and one answer everywhere', 'MET', t.trades >= 1 && t.counted === t.trades && t.right === t.bars && t.same === t.of && t.of >= 1 ? 'MET' : 'NOT MET', t.counted, t.trades, t.trades, t),
  ];
});
