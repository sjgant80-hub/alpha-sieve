// make-example.mjs — the reading the page opens with: the British power price, read by the sealed kernels at every rung of
// the device ladder. The page shows the laptop's at once, then reads the same file on the visitor's own machine and holds
// its hash against the one here.
//   AS_KEY=<32-byte file> node scripts/make-example.mjs     data/example/gb-power.sieve and data/example/hashes.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { reading } from './reading2.mjs';
import { signer } from '../src/receipt.mjs';
import { sign } from '../src/receipt2.mjs';
import { curve, path, pack } from '../src/export.mjs';
import { rung } from '../src/ladder.mjs';

const seed = new Uint8Array(readFileSync(process.env.AS_KEY)), bytes = new Uint8Array(readFileSync('data/series/gb-power.csv')), rungs = JSON.parse(readFileSync('vendor/konomi-colony/vendor/konomi-mesh/rungs.json', 'utf8'));
const machines = { laptop: { touch: false, cores: 8, memory: 8, small: false }, phone: { touch: true, cores: 8, memory: 4, small: true }, node: { touch: false, cores: 2, memory: 2, small: false } };
const hashes = {};
let by = null;
for (const [id, machine] of Object.entries(machines)) {
  const { rule } = rung(rungs, machine), { series, job, R, receipt, was } = reading(bytes, 'gb-power', rule), signed = sign(receipt, seed);
  hashes[id] = { receiptHash: receipt.receiptHash, moves: job.size, draws: rule.draws, beats: rule.beats, alive: receipt.forward.alive, sigma: receipt.dial.sigma, hands: R.hands.filter((h) => h.alive).map((h) => h.name), was };
  by = signer(signed);
  if (id === 'laptop') { mkdirSync('data/example', { recursive: true }); writeFileSync('data/example/gb-power.sieve', pack(signed, curve(job), path(series, job))); }
  console.log(id, hashes[id]);
}
writeFileSync('data/example/hashes.json', JSON.stringify({ file: 'data/series/gb-power.csv', signer: by, rungs: hashes }, null, 1) + '\n');
