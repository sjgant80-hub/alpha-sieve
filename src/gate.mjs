// gate.mjs — the refusal. Each reader's evidence is two whole numbers, for a rise and for a fall, and it takes a seat in
// the sixteen-dimensional numbers (the sedenions) at two of their units:
//        x = (rise + fall) e_i  +  (rise - fall) e_j          macro (1, 10) · order flow (4, 15) · risk (6, 13)
// These three seats are one of the fourteen triples in which opposite one-sided readings multiply to exactly zero for
// EVERY pair, and like readings never do. So two readers share support if and only if their product is not zero, and a
// contradiction is a fact about the algebra: there is no threshold anywhere in this file. The products, the shadow
// projector and the voter are the engine's (fifth-number: cd, seam, zerodiv, value).
//   vector(who, [rise, fall])  → the reader's sixteen numbers
//   shadow(who, evidence)      → the exact projector onto everything that reader's vector destroys, and that subspace
//   decide(evidence)           → { verdict, vectors, pairs, value }     evidence: { macro, flow, risk }, each [rise, fall]
//   along(evidence)            → the verdict at every bar: evidence { macro, flow, risk }, each a list of [rise, fall]
//     verdict  RISING · FALLING · OPEN (neither side is excluded) · NO READ
//     pairs    [{ who: [a, b], silent, why, space }]: silent when the product is zero; why 'opposed' or 'empty'
import * as cd from '../vendor/fifth-number/src/cd.mjs';
import { annihilator } from '../vendor/fifth-number/src/zerodiv.mjs';
import { shadowProjector, gateVerdict } from '../vendor/fifth-number/src/seam.mjs';
import { dv, combine, verdict } from '../vendor/fifth-number/src/value.mjs';
import { calm } from './calm.mjs';

export const READERS = Object.freeze(['macro', 'flow', 'risk']);
export const SEATS = Object.freeze({ macro: Object.freeze([1, 10]), flow: Object.freeze([4, 15]), risk: Object.freeze([6, 13]) });
export const PAIRS = Object.freeze([['macro', 'flow'], ['macro', 'risk'], ['flow', 'risk']]);
const WORDS = Object.freeze({ ANSWER: 'OPEN', LIT: 'RISING', SHADOW: 'FALLING', ABSTAIN: 'NO READ' });

export const vector = calm((who, [rise, fall]) => {
  const x = new Array(16).fill(0), [i, j] = SEATS[who];
  x[i] = rise + fall; x[j] = rise - fall;
  return x;
});

export const product = calm((a, b) => cd.mul(a, b));
export const silent = calm((a, b) => cd.isZero(cd.mul(a, b)));
/** refuses(a, b) → the same question asked the engine's other way: does b lie wholly in the space a destroys? */
export const refuses = calm((a, b) => gateVerdict(shadowProjector(a), b) === 'ABSTAIN');
export const space = calm((a) => annihilator(a).basis);

const none = ([rise, fall]) => rise + fall === 0;

export const decide = calm((evidence) => {
  const vectors = Object.fromEntries(READERS.map((who) => [who, vector(who, evidence[who])]));
  const pairs = PAIRS.map(([a, b]) => {
    const quiet = silent(vectors[a], vectors[b]);
    return { who: [a, b], silent: quiet, why: quiet ? (none(evidence[a]) || none(evidence[b]) ? 'empty' : 'opposed') : null, product: product(vectors[a], vectors[b]) };
  });
  const value = combine(READERS.map((who) => dv(evidence[who][0], evidence[who][1])));
  return { verdict: pairs.some((p) => p.silent) ? 'NO READ' : WORDS[verdict(value)], vectors, pairs, value };
});

export const along = calm((evidence) => {
  const known = new Map();                                                     // the readers have few distinct things to say: each is decided once
  return evidence.macro.map((m, j) => {
    const now = { macro: m, flow: evidence.flow[j], risk: evidence.risk[j] }, key = READERS.map((who) => now[who].join()).join(' ');
    if (!known.has(key)) known.set(key, decide(now).verdict);
    return known.get(key);
  });
});
