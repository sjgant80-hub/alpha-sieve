// reading2.mjs — round two's whole reading of one file, start to finish, with nothing in it that only Node has: round one's
// reading, and then the pulse. The sealed run makes every reading here in Node, and then again, from the same bytes, in Chrome.
//   reading(bytes, id, rule)  → { series, job, result, P, R, receipt, was }: the receipt is sealed and not yet signed, and was
//                               is the receipt round one would have given the same file
//   beats(P, rule)            → the trial of a pulse, with every copy drawn on this machine
import { series as open } from '../src/series.mjs';
import { begin } from '../src/instrument.mjs';
import { kinds } from '../src/nulls.mjs';
import { ofSeries, seal } from '../src/receipt.mjs';
import { second } from '../src/receipt2.mjs';
import { open as pulse, sheet, close } from '../src/pulse.mjs';
import { whole, bars, sha } from './reading.mjs';

export { bars, sha };
export const beats = (P, rule) => (P === null ? null : close(P, Object.fromEntries(kinds(P.size).map((name) => [name, sheet(P, name, 0, rule.beats, rule)])), rule));
export function reading(bytes, id, rule) {
  const series = open(new TextDecoder().decode(bytes), id), job = begin(series, rule), result = whole(job, rule), P = pulse(series, job, rule), R = beats(P, rule), file = { name: `${id}.csv`, bytes: bytes.length, sha256: sha(bytes) }, { beats: _, ...first } = rule;
  return { series, job, result, P, R, receipt: seal(second(ofSeries(file, series, job, result, rule), P, R)), was: seal(ofSeries(file, series, job, result, first)).receiptHash };
}
