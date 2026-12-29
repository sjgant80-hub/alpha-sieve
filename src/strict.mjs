// strict.mjs — the check the page, the replay and verify.mjs make on a receipt, whichever round it is from: the sealed
// verifier of its own round first, and then what the sealed runs found those two did not ask.
//   strict(text, { signer }) → { receipt, valid, why, signer, checks }. After round two's sealed verifier:
//     size              how much of the promised size arrived is what the two usual moves beside it make it
//   after round one's, whose sealed run found (ruling 11) that the name written beside its signature is under neither hash, so
//   that a digit changed in it was accepted, and a note added there would have been too:
//     signature label   the signature is marked ML-DSA-44, and carries its key, its value and nothing else
//     written once      no field is in the file twice, and nothing in it is written any way but the receipt's own
import { verify } from './receipt.mjs';
import { VERSION, bare, verify as second } from './receipt2.mjs';
import { follows } from './size.mjs';
import { calm } from './calm.mjs';

const LABEL = 'ML-DSA-44';
const parsed = calm((text) => JSON.parse(text));

export const strict = calm((text, expect) => {
  const receipt = parsed(text), two = receipt !== null && receipt.v === VERSION, sealed = two ? second(text, expect) : verify(receipt, expect), checks = [...sealed.checks];
  const step = (name, f, why) => { if (checks.every((c) => c.ok)) { const ok = f(); checks.push({ name, ok, why: ok ? null : why }); } };
  if (two) step('size', () => follows(receipt), 'how much arrived is not what the two usual moves make it');
  else {
    step('signature label', () => receipt.signature.by === LABEL && Object.keys(receipt.signature).length === 3, 'the signature is marked as something it is not, or carries a note that nobody signed');
    step('written once', () => bare(text) === JSON.stringify(receipt), 'something in the file is there twice, or is not written the way the receipt was saved');
  }
  const bad = checks.find((c) => !c.ok);
  return { receipt, valid: bad === undefined, why: bad === undefined ? null : `${bad.name}: ${bad.why}`, signer: sealed.signer, checks };
});
