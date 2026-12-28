// rulings.mjs — the rule book of the sealed run, as code. Every bound is here, fixed before any sealed number existed; each
// ruling is worked out from the run's record and from nothing else.
//   atLeast(n, p, chance)  → the smallest count, out of n, that luck at rate p reaches less often than chance
//   rulings(record)        → [{ id, says, predicted, verdict, count, of, need, detail }] for the thirteen, in order
//     record: { alpha, series: [...], noise: [...], gate, repeat, contradiction, digits, short }   (scripts/run.mjs writes it)
import { calm } from './calm.mjs';

export const BOUNDS = Object.freeze({
  chance: 0.001,      // a count of series means something when luck alone reaches it less often than this
  factor: 3,          // a surviving wave must arrive at between a third of its promised size and three times it
  pairs: 3,           // fewer series than this with a surviving peak, and ruling 6 has nothing to stand on
  tie: 0.01,          // two shares foretold closer than this are a tie
});

export const atLeast = calm((n, p, chance) => {
  let term = (1 - p) ** n, tail = 1, m = 0;
  while (tail >= chance && m <= n) { tail -= term; term *= ((n - m) / (m + 1)) * (p / (1 - p)); m++; }
  return m;
});

const count = (list, test) => list.filter(test).length;
const total = (list, f) => list.reduce((s, x) => s + f(x), 0);
const inside = (x) => x >= 1 / BOUNDS.factor && x <= BOUNDS.factor;
/** against(series) → the instrument beside the stronger low-discrepancy control: null when neither has a surviving peak */
export const against = calm(({ arms }) => {
  if (['instrument', 'searched', 'blind'].every((a) => arms[a].alive === 0)) return null;
  const rival = arms.searched.foretold >= arms.blind.foretold ? 'searched' : 'blind', gap = arms.instrument.foretold - arms[rival].foretold;
  return { rival, gap, word: gap > BOUNDS.tie ? 'WINS' : gap < -BOUNDS.tie ? 'LOSES' : 'TIES' };
});

export const rulings = calm((r) => {
  const n = r.series.length, need = atLeast(n, r.alpha, BOUNDS.chance), all = (hits, of) => hits === of && of >= 1;
  const beats = (kind) => count(r.series, (s) => s.peaks.some((p) => p[kind] <= r.alpha));
  const quiet = (kind) => {
    const first = count(r.noise, (s) => s[kind].first === 0), more = total(r.noise, (s) => s[kind].alarms), runs = total(r.noise, (s) => s[kind].runs), limit = atLeast(runs, r.alpha, BOUNDS.chance) - 1;
    return { ok: all(first, r.noise.length) && more <= limit, first, more, runs, limit };
  };
  const paired = r.series.filter((s) => s.arms.instrument.alive >= 1), near = count(paired, (s) => inside(s.arms.instrument.arrived));
  const duels = r.series.map(against), met = duels.filter((d) => d !== null), mean = met.length ? total(met, (d) => d.gap) / met.length : 0;
  const rigid = count(r.series, (s) => s.rigid.overall === 'HOLDS'), shuffle = quiet('shuffle'), walk = quiet('walk');
  const measured = (ok) => (ok ? 'MEASURED' : 'VOID'), met2 = (ok) => (ok ? 'MET' : 'NOT MET');
  const row = (id, says, predicted, verdict, hits, of, needed, detail = {}) => ({ id, says, predicted, verdict, count: hits, of, need: needed, detail });
  return [
    ...[['phase', 'peaks survive phase randomisation'], ['iaaft', 'peaks survive IAAFT'], ['block', 'peaks survive the block bootstrap']].map(([kind, says], i) => row(i + 1, says, 'MEASURED', measured(beats(kind) >= need), beats(kind), n, need)),
    row(4, 'a shuffled series yields no surviving peak', 'MET', met2(shuffle.ok), shuffle.first, r.noise.length, r.noise.length, shuffle),
    row(5, 'a matched random walk yields no surviving peak', 'MET', met2(walk.ok), walk.first, r.noise.length, r.noise.length, walk),
    row(6, 'what the dial found in the earlier window arrives in the later one', 'MEASURED', measured(paired.length >= BOUNDS.pairs && near === paired.length), near, paired.length, paired.length, { unpaired: n - paired.length }),
    row(7, 'against a low-discrepancy search with the same number of looks', null, mean > BOUNDS.tie ? 'WINS' : mean < -BOUNDS.tie ? 'LOSES' : 'TIES', count(met, (d) => d.word === 'WINS'), met.length, null, { wins: count(met, (d) => d.word === 'WINS'), ties: count(met, (d) => d.word === 'TIES'), losses: count(met, (d) => d.word === 'LOSES'), mean, unpaired: n - met.length }),
    row(8, 'the seam refuses if and only if the product vanishes', 'MET', met2(r.gate.mismatches === 0 && r.gate.silent >= 1 && r.gate.heard >= 1), r.gate.pairs - r.gate.mismatches, r.gate.pairs, r.gate.pairs, r.gate),
    row(9, 'the same readers on the same bar give the same verdict and the same hash', 'MET', met2(all(r.repeat.same, r.repeat.of)), r.repeat.same, r.repeat.of, r.repeat.of, r.repeat),
    row(10, 'two readers set in contradiction always give NO READ', 'MET', met2(all(r.contradiction.refused, r.contradiction.of)), r.contradiction.refused, r.contradiction.of, r.contradiction.of),
    row(11, 'the receipt rejects a single altered digit', 'MET', met2(all(r.digits.rejected, r.digits.of)), r.digits.rejected, r.digits.of, r.digits.of),
    row(12, 'the rigidity layer holds on market series', 'VOID', measured(2 * rigid > n), rigid, n, Math.floor(n / 2) + 1),
    row(13, 'the engine never answers a series too short for its window', 'MET', met2(all(r.short.refused, r.short.of) && r.short.answered === n), r.short.refused, r.short.of, r.short.of, r.short),
  ];
});
