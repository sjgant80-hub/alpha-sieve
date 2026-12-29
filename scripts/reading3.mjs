// reading3.mjs — the whole reading of one file as the page makes it now: round two's, opened by the loader that takes a file
// of amounts, started by the check that a series is long enough whichever way it is taken, and with the promise measured in
// each window's own usual move. Nothing in it is only in Node.
//   reading(bytes, id, rule)  → { series, job, result, R, receipt, was }: the receipt is sealed and not yet signed, and was is
//                               the hash round two's receipt of the same file has
import { open } from '../src/open.mjs';
import { start } from '../src/enough.mjs';
import { ofSeries, seal } from '../src/receipt.mjs';
import { second } from '../src/receipt2.mjs';
import { sized } from '../src/size.mjs';
import { open as pulse } from '../src/pulse.mjs';
import { whole, sha } from './reading.mjs';
import { beats } from './reading2.mjs';

export function reading(bytes, id, rule) {
  const series = open(new TextDecoder().decode(bytes), id), job = start(series, rule), result = whole(job, rule), P = pulse(series, job, rule), R = beats(P, rule), file = { name: `${id}.csv`, bytes: bytes.length, sha256: sha(bytes) }, body = second(ofSeries(file, series, job, result, rule), P, R);
  return { series, job, result, R, receipt: seal(sized(body, job)), was: seal(body).receiptHash };
}
