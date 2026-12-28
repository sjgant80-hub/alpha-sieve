// receipt2.mjs — round two's receipt: everything round one's holds, and the pulse. Round one's sealed run altered 88,112
// digits and two got through, both in the name written beside the signature, which was under neither hash. Here the
// signature is made over that name and over the key as well as over the hash, so there is nothing in the file that nobody
// signed; and a receipt is checked as the text it was saved as, so there is nothing in it that nobody looked at.
//   second(body, P, R)         → round one's body as round two's, with the pulse P and its trial R when there is one
//   sign(receipt, seed)        → the sealed receipt (round one's seal), signed with the key that 32-byte seed makes
//   derive(receipt)            → what is wrong with what it decides, as [text]; [] when all of it follows
//   bare(text)                 → the text without the white space between its fields, which means nothing. All the rest does
//   verify(text, { signer })   → { receipt, valid, why, signer, checks }: the checks in turn, stopping at the first that fails
import { canon, sha256 } from '../vendor/dual-map/hash.mjs';
import { ML_DSA_44 } from '../vendor/ai-sovereign-identity/mldsa44.mjs';
import { seal, signer, derive as before } from './receipt.mjs';
import { judge } from './instrument.mjs';
import { pick, foretells } from './pulse.mjs';
import { HANDS } from './calendar.mjs';
import { sig } from './round.mjs';
import { calm } from './calm.mjs';

export const VERSION = 'alpha-sieve/2';
const LABEL = 'ML-DSA-44', BINS = Object.fromEntries(HANDS.map((h) => [h.name, h.bins]));

const short = (clocks) => (clocks === null ? null : Object.fromEntries(Object.entries(clocks).map(([k, x]) => [k, sig(x)])));
const beat = (P, R) => ({
  pin: P.chosen.pin, none: P.chosen.none, tried: P.chosen.tried, own: short(P.own), clocks: short(P.clocks),
  hands: R.hands.map((h) => ({ ...h, shape: h.shape.map(sig), later: h.later.map(sig) })), nulls: R.crowds, alive: R.alive, share: R.share,
});
export const second = calm((body, P, R) => ({ ...body, v: VERSION, ...(P ? { pulse: beat(P, R) } : {}) }));

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const bytes = (text) => Uint8Array.from(text.match(/../g), (h) => parseInt(h, 16));
const CONTEXT = { context: new TextEncoder().encode(VERSION) }, message = (r) => new TextEncoder().encode(`receipt ${r.receiptHash} signed ${r.signature.by} by ${r.signature.key}`);

export const sign = calm((receipt, seed) => {
  const key = ML_DSA_44.keygen(seed), signature = { by: LABEL, key: hex(key.publicKey) };
  return { ...receipt, signature: { ...signature, value: hex(ML_DSA_44.sign(message({ ...receipt, signature }), key.secretKey, { ...CONTEXT, extraEntropy: false })) } };
});

const same = (a, b) => canon(a) === canon(b);
export const derive = calm((r) => {
  const wrong = before(r), p = r.pulse, check = (ok, text) => { if (!ok) wrong.push(text); };
  if (p === undefined) return wrong;
  const again = judge(p.hands, p.nulls, r.rules.alpha), living = p.hands.filter((h) => h.alive);
  check(p.hands.every((h) => h.shape.length === BINS[h.name] && h.later.length === BINS[h.name]), 'a hand of the calendar has the wrong number of places');
  check(Object.values(p.nulls).every((c) => c.tallest.length === r.rules.beats), 'the calendar was tried against the wrong number of copies');
  check(same(pick(p.none, p.tried, r.windows.moves / 2), p.pin), 'the pin is not the one its own table picks');
  check(same(again, p.hands), 'a hand of the calendar does not get this trial from these copies');
  check(p.alive === living.length && p.share === foretells(living), 'what the calendar foretells is not what its living hands add up to');
  return wrong;
});

const parsed = calm((text) => JSON.parse(text));
export const bare = calm((text) => text.replace(/("[^"\\]*(?:\\.[^"\\]*)*")|\s+/g, '$1'));

export const verify = calm((text, expect = {}) => {
  const receipt = parsed(text), r = receipt === null || typeof receipt !== 'object' ? {} : receipt, checks = [], step = (name, f) => {
    if (checks.some((c) => !c.ok)) return;
    let why;
    try { why = f(); } catch { why = 'it cannot be read'; }
    checks.push({ name, ok: why === null, why });
  };
  step('form', () => (r.v === VERSION && ['series', 'filing'].includes(r.kind) ? null : 'this is not a receipt from round two of Alpha Sieve'));
  step('written once', () => (bare(text) === JSON.stringify(r) ? null : 'something in the file is there twice, or is not written the way the receipt was saved'));
  step('hashes', () => { const { derivationHash, receiptHash, signature, ...body } = r, again = seal(body); return again.derivationHash === derivationHash && again.receiptHash === receiptHash ? null : 'something in the receipt has been changed'; });
  step('signature', () => { const { by, key, value } = r.signature; return by === LABEL && same(r.signature, { by, key, value }) && ML_DSA_44.verify(bytes(value), message(r), bytes(key), CONTEXT) && hex(bytes(key)) === key && hex(bytes(value)) === value ? null : 'the signature does not belong to this receipt'; });
  if (expect.signer) step('signer', () => (signer(r) === expect.signer ? null : `signed by ${signer(r)}, not by ${expect.signer}`));
  step('derivation', () => derive(r)[0] ?? null);
  const bad = checks.find((c) => !c.ok);
  return { receipt, valid: bad === undefined, why: bad === undefined ? null : `${bad.name}: ${bad.why}`, signer: checks[0].ok ? signer(r) : null, checks };
});
