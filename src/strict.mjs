// strict.mjs — the check the page, the replay and verify.mjs make on a receipt, whichever round it is from. Round two's
// receipt has a verifier that leaves nothing out (receipt2.mjs). Round one's gets its sealed verifier, and then two checks
// more: the sealed run found (ruling 11) that the name written beside its signature is under neither hash, so a digit
// changed in it was accepted, and a note added there would have been too.
//   strict(text, { signer }) → { receipt, valid, why, signer, checks }. For round one's, after the sealed verifier's checks:
//     signature label   the signature is marked ML-DSA-44, and carries its key, its value and nothing else
//     written once      no field is in the file twice, and nothing in it is written any way but the receipt's own
import { verify } from './receipt.mjs';
import { VERSION, bare, verify as second } from './receipt2.mjs';
import { calm } from './calm.mjs';

const LABEL = 'ML-DSA-44';
const parsed = calm((text) => JSON.parse(text));

export const strict = calm((text, expect) => {
  const receipt = parsed(text);
  if (receipt !== null && receipt.v === VERSION) return second(text, expect);
  const sealed = verify(receipt, expect), checks = [...sealed.checks];
  const step = (name, f, why) => { if (checks.every((c) => c.ok)) { const ok = f(); checks.push({ name, ok, why: ok ? null : why }); } };
  step('signature label', () => receipt.signature.by === LABEL && Object.keys(receipt.signature).length === 3, 'the signature is marked as something it is not, or carries a note that nobody signed');
  step('written once', () => bare(text) === JSON.stringify(receipt), 'something in the file is there twice, or is not written the way the receipt was saved');
  const bad = checks.find((c) => !c.ok);
  return { receipt, valid: bad === undefined, why: bad === undefined ? null : `${bad.name}: ${bad.why}`, signer: sealed.signer, checks };
});
