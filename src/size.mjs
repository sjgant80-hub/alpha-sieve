// size.mjs — what was promised, and how much of it came. The earlier window gives every cycle a size, and round two's sealed
// run held the later window to that size as it stood. On the US Treasury's cash a quarter of it came. The balance had grown,
// so every move of it was a third of what it had been, the cycles' with the rest. What the earlier window can promise is how
// much of its market's movement a cycle is; so it is measured in each window's own usual move.
//   usual(v)                  → a window's usual move: the mean size of its moves about their mean
//   promise(job, came)        → { early, late, arrived }: the usual move in each window, and how much of the promised size came
//                               once the later one is allowed for: 1 is all of it. came is that as it stood, or null when
//                               nothing lives
//   sized(body, job)          → the body of a receipt with its promise in it. A refusal promises nothing
//   follows(receipt)          → true when what arrived is what the receipt's own numbers make it. A receipt made before this
//                               was measured has nothing to follow from
import { sig } from './round.mjs';
import { calm } from './calm.mjs';

export const usual = calm((v) => { const m = v.reduce((s, x) => s + x, 0) / v.length; return sig(v.reduce((s, x) => s + Math.abs(x - m), 0) / v.length); });
const met = (came, early, late) => (came === null ? null : sig((came * early) / late));
export const promise = calm((job, came) => { const early = usual(job.early.v), late = usual(job.late.v); return { early, late, arrived: met(came, early, late) }; });
export const sized = calm((body, job) => (body.forward ? { ...body, size: promise(job, body.forward.arrived) } : body));
export const follows = calm(({ size, forward }) => size === undefined || size.arrived === met(forward.arrived, size.early, size.late));
