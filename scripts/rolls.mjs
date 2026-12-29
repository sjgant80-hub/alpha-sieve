// rolls.mjs — what a stitched futures price does to a reading. A futures history is made of contracts, one after another, and
// the next contract seldom trades at the last one's price: left as it is, the history steps at every roll, and the rolls stand
// on the calendar. So here are made prices whose moves are pure chance, rolled every month, with a step of none, one, two and
// three usual moves at each roll. None is what a back-adjusted history is.
//   node scripts/rolls.mjs           → data/rolls.json
//   node scripts/rolls.mjs --check   the record is of the sealed kernels, its counts are its own rows', and two of its rows come
//                                    out the same here
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { RULES2 as rule } from '../src/rules2.mjs';
import { open } from '../src/open.mjs';
import { start } from '../src/enough.mjs';
import { open as pulse } from '../src/pulse.mjs';
import { rng } from '../vendor/fifth-number/src/rng.mjs';
import { whole } from './reading.mjs';
import { beats } from './reading2.mjs';

const RUNS = 20, DAYS = 1025, USUAL = 0.01, STEPS = [0, 1, 2, 3], seal = () => createHash('sha256').update(readFileSync('SEAL-3.json')).digest('hex');

/** made(seed, step) → a file of daily prices, Monday to Friday: chance alone moves them, but for a step at the first trading day from the 15th of each month */
export function made(seed, step) {
  const dice = rng(seed), normal = () => Math.sqrt(-2 * Math.log(1 - dice())) * Math.cos(2 * Math.PI * dice()), rows = ['date,price'];
  let price = 100, month = null;
  for (let t = Date.UTC(2022, 11, 1), n = 0; n < DAYS; t += 864e5) {
    const day = new Date(t); if (day.getUTCDay() % 6 === 0) continue;
    const roll = day.getUTCDate() >= 15 && month !== day.getUTCMonth(); if (roll) month = day.getUTCMonth();
    price *= Math.exp(USUAL * (normal() + (roll ? step : 0))); rows.push(`${day.toISOString().slice(0, 10)},${price.toFixed(6)}`); n++;
  }
  return rows.join('\n');
}
/** told(seed, step) → what the instrument finds in it: the cycles that live, and the hands of the calendar that do */
export function told(seed, step) {
  const s = open(made(seed, step), 'made'), job = start(s, rule), result = whole(job, rule), R = beats(pulse(s, job, rule), rule);
  return { seed, step, moves: job.size, cycles: result.peaks.filter((p) => p.alive).map((p) => p.period).sort((a, b) => b - a), hands: R === null ? [] : R.hands.filter((h) => h.alive).map((h) => h.name) };
}
const sum = (rows) => STEPS.map((step) => { const own = rows.filter((r) => r.step === step); return { step, of: own.length, found: own.filter((r) => r.hands.length + r.cycles.length > 0).length, rhythm: own.filter((r) => r.hands.length > 0).length, cycle: own.filter((r) => r.cycles.length > 0).length }; });

const [mode, part, of] = process.argv.slice(2), all = STEPS.flatMap((step) => Array.from({ length: RUNS }, (_, k) => [k + 1, step]));
if (process.argv[1]?.endsWith('rolls.mjs')) {
  if (mode === 'part') process.stdout.write(JSON.stringify(all.filter((_, k) => k % Number(of) === Number(part)).map(([seed, step]) => told(seed, step))));
  else if (mode === '--check') {
    const kept = JSON.parse(readFileSync('data/rolls.json', 'utf8')), wrong = [], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (kept.seal !== seal()) wrong.push('it was made by other kernels'); if (!same(kept.steps, sum(kept.rows)) || !same(kept.rows.map((r) => [r.seed, r.step]), all)) wrong.push('its counts are not its rows’');
    for (const k of [0, all.length - 1]) if (!same(told(...all[k]), kept.rows[k])) wrong.push(`row ${k + 1} comes out otherwise here`);
    console.log(wrong.length ? `data/rolls.json: ${wrong.join('; ')}` : `rolls: ${kept.rows.length} made histories are as recorded, and two of them come out the same here`); process.exit(wrong.length ? 1 : 0);
  } else {
    const n = Math.max(1, Math.min(4, availableParallelism())), parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((done, fail) => {
      const p = spawn(process.execPath, ['scripts/rolls.mjs', 'part', String(i), String(n)], { stdio: ['ignore', 'pipe', 'inherit'] }); let out = '';
      p.stdout.on('data', (d) => { out += d; }); p.on('close', (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`part ${i} ended with ${code}`))));
    }))), rows = parts.flat().sort((a, b) => a.step - b.step || a.seed - b.seed), steps = sum(rows);
    writeFileSync('data/rolls.json', JSON.stringify({ what: 'made daily prices, moved by chance alone and rolled every month, with a step at each roll, in usual moves', seal: seal(), usual: USUAL, days: DAYS, steps, rows }) + '\n');
    for (const s of steps) console.log(`a step of ${s.step} usual moves: found in ${s.found} of ${s.of} (a rhythm in ${s.rhythm}, a cycle in ${s.cycle})`);
  }
}
