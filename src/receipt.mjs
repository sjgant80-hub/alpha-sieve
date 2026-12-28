// receipt.mjs — a reading as a file its owner keeps. Everything the verdict rests on is in it: the dial's table, both
// windows, every peak, every scrambled copy's own score, every reader at every bar, and the gate. Two SHA-256 hashes hold
// it still (dual-map's shape and hash), a quantum-safe signature says whose it is (ML-DSA-44), and derive() decides every
// ruling in it again from the numbers it rests on.
//   ofSeries(file, series, job, result, rule)  → the body for a series, read or refused
//   ofFiling(file, pages, found, rule)         → the body for a filing
//   seal(body)                                 → the body with its derivationHash and its receiptHash
//   sign(receipt, seed)                        → the sealed receipt, signed with the key that 32-byte seed makes
//   signer(receipt)                            → the fingerprint of the key that signed it, or null
//   derive(receipt)                            → what is wrong with what it decides, as [text]; [] when all of it follows
//   verify(receipt, expect)                    → { valid, why, signer, checks }
//   bar(receipt, j)                            → test bar j's own receipt, with its own hash
import { canon, sha256 } from '../vendor/dual-map/hash.mjs';
import { ML_DSA_44 } from '../vendor/ai-sovereign-identity/mldsa44.mjs';
import { selectSigma } from '../vendor/fifth-number/src/train.mjs';
import { sig } from './round.mjs';
import { judge } from './instrument.mjs';
import { READERS, decide, along, space } from './gate.mjs';
import { calm } from './calm.mjs';

export const VERSION = 'alpha-sieve/1';
const RISE = 'ABCDEFGH', FALL = 'abcdefgh', LETTER = Object.freeze({ RISING: 'R', FALLING: 'F', OPEN: 'O', 'NO READ': 'N' });
const TAU = 2 * Math.PI;

/** letter([rise, fall]) → a reader's evidence as one letter: A..H a rise, a..h a fall, = both sides open, . nothing */
export const letter = calm(([rise, fall]) => (rise + fall === 0 ? '.' : fall === 0 ? RISE[rise - 1] : rise === 0 ? FALL[fall - 1] : '='));
export const unletter = calm((c) => {
  if (c === '.') return [0, 0];
  if (c === '=') return [1, 1];
  const up = RISE.indexOf(c), down = FALL.indexOf(c);
  return up >= 0 ? [up + 1, 0] : down >= 0 ? [0, down + 1] : null;
});

export const stamp = calm((ms) => (ms === null ? null : new Date(ms).toISOString().replace(/T00:00:00\.000Z$/, '').replace(/\.000Z$/, 'Z')));

/** told(evidence) → a decision with everything needed to check it by hand: the vectors, the products, and for a pair that
 *  cancelled, the space the first of the two destroys */
export const told = calm((evidence) => {
  const d = decide(evidence);
  return { evidence, vectors: d.vectors, verdict: d.verdict, pairs: d.pairs.map((p) => ({ ...p, ...(p.why === 'opposed' ? { space: space(d.vectors[p.who[0]]) } : {}) })) };
});
const tally = (strip) => Object.fromEntries(Object.entries(LETTER).map(([word, c]) => [word, strip.split(c).length - 1]));
const strip = (codes) => along(Object.fromEntries(READERS.map((who) => [who, Array.from(codes[who], unletter)]))).map((word) => LETTER[word]).join('');

export const ofSeries = calm((file, series, job, result, rule) => {
  const base = { v: VERSION, kind: 'series', file, series: { column: series.column, dates: series.dates, rows: series.rows, skipped: series.skipped, bar: series.bar }, rules: rule };
  if (job.refused) return { ...base, refused: { word: job.refused, why: job.why, have: job.have, need: job.need } };
  const at = (j) => { const row = job.at[j]; return stamp(series.ms[row]) ?? row + 1; }, n = job.size;
  const readers = Object.fromEntries(READERS.map((who) => [who, result.evidence[who].map(letter).join('')])), verdicts = result.strip.map((w) => LETTER[w]).join('');
  return {
    ...base,
    series: { ...base.series, moves: job.how, unit: job.unit, step: sig(job.step) },
    windows: { moves: n, segments: job.parts, validation: [at(0), at(n - 1)], test: [at(n), at(2 * n - 1)] },
    dial: { sigma: job.dial.sigma, rows: job.dial.rows.map((r) => ({ sigma: r.sigma, auc: sig(r.auc), leak: sig(r.leak), periods: r.periods })) },
    nulls: result.crowds,
    peaks: result.peaks.map((p) => ({ u: sig(p.u), period: sig(TAU / sig(p.u)), early: sig(p.early), later: sig(p.later), carried: sig(p.carried), trial: p.trial, alive: p.alive })),
    forward: { alive: result.alive, foretold: sig(result.foretold), arrived: result.arrived === null ? null : sig(result.arrived) },
    readers,
    gate: { strip: verdicts, counts: tally(verdicts), last: told(Object.fromEntries(READERS.map((who) => [who, result.evidence[who][n - 1]]))) },
  };
});

export const ofFiling = calm((file, pages, found, rule) => {
  const { lines, ...readers } = found;
  return {
    v: VERSION, kind: 'filing', file, pages: { count: pages.length, unread: pages.filter((p) => p.state !== 'text').map((p) => ({ page: p.n, state: p.state })) },
    lines, readers, gate: { last: told(readers) }, refused: { word: 'TOO SHORT', why: 'a filing holds this year and last year: the gate reads it, the spectrum has nothing to read', have: 1, need: 2 * rule.least },
  };
});

const hash = (v) => sha256(canon(v)).hash;
const derivation = ({ file, series, rules, windows, dial, nulls, pages, lines }) => ({ file, series, rules, windows, dial, nulls, pages, lines });
const plain = (o) => JSON.parse(JSON.stringify(o));

export const seal = calm((body) => {
  const b = plain(body), first = { ...b, derivationHash: hash(plain(derivation(b))) };
  return { ...first, receiptHash: hash(first) };
});

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const bytes = (text) => Uint8Array.from(text.match(/../g) || [], (h) => parseInt(h, 16));
const CONTEXT = { context: new TextEncoder().encode(VERSION) }, message = (receipt) => new TextEncoder().encode(`receipt ${receipt.receiptHash}`);
const print = (key) => sha256(key).hash.slice(0, 16);

export const sign = calm((receipt, seed) => {
  const key = ML_DSA_44.keygen(seed);
  return { ...receipt, signature: { by: 'ML-DSA-44', key: hex(key.publicKey), value: hex(ML_DSA_44.sign(message(receipt), key.secretKey, { ...CONTEXT, extraEntropy: false })) } };
});
export const signer = calm((receipt) => (receipt.signature ? print(receipt.signature.key) : null));

const same = (a, b) => canon(plain(a)) === canon(plain(b));
export const derive = calm((r) => {
  const wrong = [], check = (ok, text) => { if (!ok) wrong.push(text); };
  if (r.kind === 'filing') {
    for (const [who, [rise, fall]] of Object.entries(r.readers)) check(['rise', 'fall'].every((_, side) => r.lines.filter((l) => l.reader === who && l.way === 1 - 2 * side).length === [rise, fall][side]), `the ${who} reader does not count what its lines say`);
    check(same(r.gate.last, told(r.readers)), 'the gate does not follow from the readers');
    return wrong;
  }
  if (r.refused) return wrong;
  const again = judge(r.peaks, r.nulls, r.rules.alpha), last = Object.fromEntries(READERS.map((who) => [who, unletter(r.readers[who][r.windows.moves - 1])])), verdicts = strip(r.readers);
  check(selectSigma(r.dial.rows.map((x) => ({ sigma: x.sigma, bands: [{ auc: x.auc, maxCompositeOverBg: x.leak }] })), 0).sigma === r.dial.sigma, 'the dial is not the setting its own table picks');
  check(r.peaks.every((p) => p.period === sig(TAU / p.u)), 'a period does not match its frequency');
  check(Object.values(r.nulls).every((c) => c.tallest.length === r.rules.draws), 'a null has the wrong number of copies');
  check(same(again, r.peaks), 'a peak does not get this trial from these copies');
  check(r.forward.alive === again.filter((p) => p.alive).length, 'the count of surviving peaks is wrong');
  check(READERS.every((who) => r.readers[who].length === r.windows.moves), 'a reader is missing bars');
  check(r.gate.strip === verdicts && same(r.gate.counts, tally(verdicts)), 'the verdicts do not follow from the readers');
  check(same(r.gate.last, told(last)), 'the last bar does not follow from the readers');
  return wrong;
});

/** verify(receipt, { signer }) → the checks in turn, stopping at the first that fails, which says why. It never throws */
export const verify = calm((receipt, expect = {}) => {
  const checks = [], step = (name, f) => {
    if (checks.some((c) => !c.ok)) return;
    let why;
    try { why = f(); } catch { why = 'it cannot be read'; }
    checks.push({ name, ok: why === null, why });
  };
  const r = receipt === null || typeof receipt !== 'object' ? {} : receipt;
  step('form', () => (r.v === VERSION && ['series', 'filing'].includes(r.kind) ? null : 'this is not an alpha-sieve receipt'));
  step('derivation hash', () => (hash(plain(derivation(r))) === r.derivationHash ? null : 'something the reading was worked out from has been changed'));
  step('receipt hash', () => { const { receiptHash, signature, ...body } = r; return hash(plain(body)) === receiptHash ? null : 'something in the receipt has been changed'; });
  step('signature', () => (ML_DSA_44.verify(bytes(r.signature.value), message(r), bytes(r.signature.key), CONTEXT) && hex(bytes(r.signature.value)) === r.signature.value && hex(bytes(r.signature.key)) === r.signature.key ? null : 'the signature does not belong to this receipt'));
  if (expect.signer) step('signer', () => (signer(r) === expect.signer ? null : `signed by ${signer(r)}, not by ${expect.signer}`));
  step('derivation', () => derive(r)[0] ?? null);
  const bad = checks.find((c) => !c.ok);
  return { valid: bad === undefined, why: bad === undefined ? null : `${bad.name}: ${bad.why}`, signer: checks[0].ok ? signer(r) : null, checks };
});

export const bar = calm((receipt, j) => {
  const body = { of: receipt.derivationHash, bar: j, ...told(Object.fromEntries(READERS.map((who) => [who, unletter(receipt.readers[who][j])]))) };
  return { ...body, hash: hash(plain(body)) };
});
