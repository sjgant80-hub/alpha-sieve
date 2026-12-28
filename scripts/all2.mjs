// all2.mjs — the whole of round two's run with one command: every part of scripts/run2.mjs, a few at a time and at low
// priority, then the record and its rulings. A part whose file is already there is not made again, so it can be stopped and
// started. How many of each there are is what CLAIMS-2.md says, and this file is sealed with it.
//   AS_KEY=<32-byte file> node scripts/all2.mjs [--at <processes>]
//   --only <group>        one group of parts and no record: a series, the tape (with the four strengths), or windows, which
//                         is every reading made once more on that system. .github/workflows/run-2.yml gives each a machine
//   --list                the groups, as JSON, but for windows
//   --rehearse <folder>   a small one of the same shape, on series already seen
import { readFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { setPriority, constants } from 'node:os';

const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; }, folder = opt('--rehearse'), at = Number(opt('--at') || 5), out = folder || 'data/run-2';
const list = JSON.parse(readFileSync(folder ? 'data/sources.json' : 'data/sources-2.json', 'utf8')).series, small = folder ? 'jpmorgan-deposits' : 'usbank-deposits', tape = folder ? 'gb-power' : 'gb-trades', ids = folder ? [small, 'uk-retail'] : list.filter((s) => s.role === 'sealed').map((s) => s.id);
const PLAN = folder ? { noise: [[0, 9]], every: 4001, whole: [997, 2], spread: 1, reach: [[0.02, 4], [0.2, 4]] } : { noise: [[0, 14], [14, 28], [28, 41]], every: 97, whole: [1, 6], spread: 1, reach: [[0.01, 40], [0.02, 40], [0.05, 40], [0.1, 40]] };

const job = (group, words, file, after = null) => ({ group, words: words.map(String), file: `${out}/${file}.json`, after: after && `${out}/${after}.json` }), three = (n) => String(n).padStart(3, '0'), only = opt('--only');
const all = [
  ...ids.flatMap((id) => [job(id, ['series', id], `series/${id}`), job(id, ['pulse', id], `pulse/${id}`)]),
  job('tape', ['tape'], 'tape/tape'),
  ...ids.concat(tape).flatMap((id) => [job(id === tape ? 'tape' : id, ['again', id, 'node'], `again/${id}-node`), job(id === tape ? 'tape' : id, ['chrome', id], `again/${id}-chrome`), job('windows', ['again', id, 'windows'], `again/${id}-windows`)]),
  ...ids.flatMap((id) => (id === small ? Array.from({ length: PLAN.whole[1] }, (_, k) => [PLAN.whole[0], k, PLAN.whole[1]]) : [[PLAN.every, 0, PLAN.spread]]).map(([every, k, of]) => job(id, ['digits', id, every, k, of], `digits/${id}-${k}`, `series/${id}`))),
  ...PLAN.reach.map(([share, runs]) => job('tape', ['reach', share, runs], `reach/${share}`)),
  ...['storm', 'walk', 'shuffle'].flatMap((kind) => PLAN.noise.flatMap(([from, to]) => ids.map((id) => job(id, ['noise', id, kind, from, to], `noise/${id}-${kind}-${three(from)}`)))),
];
if (args.includes('--list')) { console.log(JSON.stringify([...ids, 'tape'])); process.exit(0); }
const jobs = all.filter((j) => (only ? j.group === only : j.group !== 'windows' || process.platform === 'win32'));
if (!jobs.length) { console.error(`there is no group called ${only}`); process.exit(2); }
const run = (words) => new Promise((ok) => {
  const p = spawn(process.execPath, ['scripts/run2.mjs', ...words, ...(folder ? ['--rehearse', folder] : [])], { stdio: ['ignore', 'pipe', 'pipe'] }); let said = '';
  try { setPriority(p.pid, constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* it has ended already */ }
  p.stdout.on('data', (d) => { said += d; }); p.stderr.on('data', (d) => { said += d; }); p.on('close', (code) => ok({ code, said: said.trim() }));
});
const t0 = Date.now(), left = jobs.filter((j) => !existsSync(j.file)), bad = []; let done = jobs.length - left.length, chromes = 0;
console.log(`${jobs.length} parts, ${done} of them made already`);
await Promise.all(Array.from({ length: at }, async () => {
  while (left.length) {
    const k = left.findIndex((j) => (j.after === null || existsSync(j.after)) && !(j.words[0] === 'chrome' && chromes));      // one Chrome at a time
    if (k < 0) { if (bad.length && left.every((j) => j.after && !existsSync(j.after))) return; await new Promise((r) => setTimeout(r, 1000)); continue; }
    const [j] = left.splice(k, 1), browser = j.words[0] === 'chrome'; if (browser) chromes++;
    const { code, said } = await run(j.words); if (browser) chromes--;
    if (code !== 0) bad.push(j.words.join(' ')); done++;
    console.log(`${String(done).padStart(4)}/${jobs.length} ${((Date.now() - t0) / 60000).toFixed(1).padStart(6)} min  ${code === 0 ? said.split('\n').pop() : `FAILED ${j.words.join(' ')}: ${said.slice(-600)}`}`);
  }
}));
if (bad.length) { console.error(`${bad.length} parts failed: ${bad.join(', ')}. Run this again and only they are made`); process.exit(1); }
if (only) process.exit(0);
const last = await run(['merge']); console.log(last.said); process.exit(last.code);
