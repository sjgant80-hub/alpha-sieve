// run3.mjs — the third sealed run. Two rulings fell in round two, each to a cause that could be put right. Both are tried here
// again, put right, on twelve series nobody here had read, and what the instrument finds in them is counted beside it. It
// reads a sealed series only when SEAL-3.json is committed and every sealed file still has the bytes it froze.
//   node scripts/run3.mjs series <id>     one series: its signed receipt and its part of the record, under data/run-3/
//   node scripts/run3.mjs merge           the record, and the six rulings worked out from it
//   node scripts/run3.mjs list            the twelve, as JSON: .github/workflows/run-3.yml gives each a machine
//   --rehearse <folder>   the same on round two's twelve, all read by now, written to that folder: how this script was tried
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { RULES2 as rule } from '../src/rules2.mjs';
import { begin } from '../src/instrument.mjs';
import { start } from '../src/enough.mjs';
import { sign } from '../src/receipt2.mjs';
import { strict } from '../src/strict.mjs';
import { BOUNDS } from '../src/rulings.mjs';
import { rulings3 } from '../src/rulings3.mjs';
import { reading } from './reading3.mjs';
import { check } from './seal.mjs';

const args = process.argv.slice(2), re = args.indexOf('--rehearse'), rehearse = re >= 0 ? args.splice(re, 2)[1] : null, [part, id] = args, out = rehearse || 'data/run-3';
const list = JSON.parse(readFileSync(rehearse ? 'data/sources-2.json' : 'data/sources-3.json', 'utf8')).series.filter((s) => s.role === 'sealed');
if (part === 'list') { console.log(JSON.stringify(list.map((s) => s.id))); process.exit(0); }
if (!rehearse) {
  const why = check(3) || (execFileSync('git', ['status', '--porcelain', '--', 'SEAL-3.json'], { encoding: 'utf8' }).trim() ? 'SEAL-3.json is not committed' : null);
  if (why) { console.error(`refused: ${why}`); process.exit(1); }
}
const save = (path, v) => { const p = `${out}/${path}`; mkdirSync(p.slice(0, p.lastIndexOf('/')), { recursive: true }); writeFileSync(p, JSON.stringify(v, null, 1) + '\n'); };

/** short(series) → every length too short, tried every way its moves can be taken, and then every stretch of 128 rows anywhere in
 *  it, taken the way its numbers say: how many there were, how many were refused, how many ways there were and in how many of them
 *  one move more was answered. before is how many of the same ones round two's own start answers */
function short(series) {
  const ways = [null, 'diff', 'asis', ...(series.values.every((x) => x > 0) ? ['log'] : [])], c = { of: 0, refused: 0, ways: ways.length, answered: 0, before: 0 }, most = 2 * rule.least;
  const cut = (from, rows, how) => { const part = (l) => l.slice(from, from + rows); return { ...series, how, ms: part(series.ms), values: part(series.values), volume: series.volume && part(series.volume), side: null }; };
  const tried = (s) => { c.of++; if (start(s, rule).refused === 'TOO SHORT') c.refused++; if (begin(s, rule).refused === undefined) c.before++; };
  for (const how of ways) {
    const enough = most + (how === 'asis' ? 0 : 1);
    for (let rows = 1; rows !== enough; rows++) tried(cut(0, rows, how));
    if (start(cut(0, enough, how), rule).refused === undefined) c.answered++;
  }
  for (let from = 1; from + most <= series.values.length; from++) tried(cut(from, most, null));
  return c;
}

if (part === 'series') {
  const t0 = Date.now(), { series, job, result, R, receipt, was } = reading(new Uint8Array(readFileSync(list.find((s) => s.id === id).file)), id, rule), signed = sign(receipt, process.env.AS_KEY ? new Uint8Array(readFileSync(process.env.AS_KEY)) : new Uint8Array(randomBytes(32))), v = strict(JSON.stringify(signed));
  if (!v.valid) throw new Error(`its own receipt does not verify: ${v.why}`);
  save(`receipts/${id}.json`, signed);
  save(`series/${id}.json`, {
    id, unit: job.unit, moves: job.size, windows: receipt.windows, dial: receipt.dial, size: receipt.size, was,
    arms: { instrument: { sigma: job.dial.sigma, tried: job.found.length, alive: result.alive, foretold: receipt.forward.foretold, arrived: receipt.forward.arrived, periods: result.peaks.filter((p) => p.alive).map((p) => p.period) } },
    peaks: receipt.peaks.map((p) => ({ period: p.period, early: p.early, later: p.later, carried: p.carried, phase: p.trial.phase.p, iaaft: p.trial.iaaft.p, block: p.trial.block.p, alive: p.alive })),
    pulse: { pinned: R === null ? { hands: [], alive: 0, share: 0 } : { pin: receipt.pulse.pin, hands: R.hands.map((h) => ({ name: h.name, carried: h.carried, alive: h.alive, p: Object.fromEntries(Object.entries(h.trial).map(([k, t]) => [k, t.p])) })), alive: R.alive, share: R.share } },
    counts: receipt.gate.counts, last: receipt.gate.last.verdict, short: short(series), receiptHash: receipt.receiptHash, seconds: Math.round((Date.now() - t0) / 1000),
  });
  console.log(`${id}: written, ${Math.round((Date.now() - t0) / 1000)} s`);
} else if (part === 'merge') {
  const made = readdirSync(`${out}/series`), series = list.map((s) => JSON.parse(readFileSync(`${out}/series/${made.find((f) => f === `${s.id}.json`)}`, 'utf8'))), record = { alpha: rule.alpha, series }, table = rulings3(record);
  writeFileSync(rehearse ? `${out}/run.json` : 'data/run-3.json', JSON.stringify({ v: 'alpha-sieve-run/3', rehearsal: Boolean(rehearse), seal: rehearse ? null : createHash('sha256').update(readFileSync('SEAL-3.json')).digest('hex'), rules: rule, bounds: BOUNDS, rulings: table, ...record }, null, 1) + '\n');
  for (const r of table) console.log(String(r.id).padStart(2), r.says.padEnd(98), `predicted ${r.predicted}`.padEnd(20), r.verdict.padEnd(9), `${r.count} of ${r.of} (needs ${r.need})`, JSON.stringify(r.detail));
  // round two's twelve have been read before: with both fixes in, each must give the receipt it gave then, but for the size
  if (rehearse) { const two = JSON.parse(readFileSync('data/run-2.json', 'utf8')).series, same = series.filter((s) => two.find((t) => t.id === s.id).receiptHash === s.was).length; console.log(`the same receipt as round two’s sealed run, but for the size: ${same} of ${series.length}`); if (same !== series.length) process.exit(1); }
} else { console.error('node scripts/run3.mjs series <id> | merge | list  [--rehearse <folder>]'); process.exit(2); }
