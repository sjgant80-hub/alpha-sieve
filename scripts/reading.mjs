// reading.mjs — one whole reading of one file, start to finish, with nothing in it that only Node has. The sealed run makes
// every reading here in Node, and then makes it again, from the same bytes and the same file, in Chrome.
//   reading(bytes, id, rule) → { series, job, result, receipt }      the receipt is sealed and not yet signed
//   whole(job, rule)         → the result of a job, with every copy drawn on this machine
//   bars(receipt)            → one hash over every test bar's own receipt
//   sha(bytes)               → SHA-256, as 64 letters
import { series as open } from '../src/series.mjs';
import { begin, sheet, end } from '../src/instrument.mjs';
import { kinds } from '../src/nulls.mjs';
import { ofSeries, seal, bar } from '../src/receipt.mjs';
import { sha256, hex } from '../vendor/light/sha256.mjs';

export const sha = (bytes) => hex(sha256(bytes));
export const whole = (job, rule) => end(job, Object.fromEntries(kinds(job.size).map((name) => [name, sheet(job, name, 0, rule.draws, rule)])), rule);
export const bars = (receipt) => sha(new TextEncoder().encode(Array.from({ length: receipt.windows.moves }, (_, j) => bar(receipt, j).hash).join('\n')));
export function reading(bytes, id, rule) {
  const series = open(new TextDecoder().decode(bytes), id), job = begin(series, rule), result = whole(job, rule);
  return { series, job, result, receipt: seal(ofSeries({ name: `${id}.csv`, bytes: bytes.length, sha256: sha(bytes) }, series, job, result, rule)) };
}
