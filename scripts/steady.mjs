// steady.mjs — does the answer hold still? A desk reads a series again at every new bar, and an answer that comes and goes is
// worth little. So every series of the three sealed runs is read here as it stood at each of its last twenty bars, by the
// same rules, and every reading is held against the one a bar later. It is made after the runs and changes nothing in them.
//   node scripts/steady.mjs list            the thirty-six, as JSON: .github/workflows/steady.yml gives each a machine
//   node scripts/steady.mjs series <id>     one of them, shared between this machine's cores → data/steady/<id>.json
//   node scripts/steady.mjs merge           → data/steady.json
//   node scripts/steady.mjs --check         the record is of the sealed kernels and files, its counts are its own rows', its
//                                           newest readings are the sealed runs', and the shortest series comes out the same here
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { RULES2 as rule } from '../src/rules2.mjs';
import { open } from '../src/open.mjs';
import { start } from '../src/enough.mjs';
import { open as pulse } from '../src/pulse.mjs';
import { whole } from './reading.mjs';
import { beats } from './reading2.mjs';

const BACK = 20, load = (f) => JSON.parse(readFileSync(f, 'utf8')), sha = (b) => createHash('sha256').update(b).digest('hex'), RUNS = [['data/sources.json', 'data/run.json'], ['data/sources-2.json', 'data/run-2.json'], ['data/sources-3.json', 'data/run-3.json']];
const list = RUNS.flatMap(([f], k) => load(f).series.filter((s) => s.role === 'sealed').map((s) => ({ id: s.id, file: s.file, run: k + 1 })));

/** upto(series, back) → the series as it stood that many bars ago */
const upto = (s, back) => { const part = (l) => (l ? l.slice(0, s.values.length - back) : l); return { ...s, ms: part(s.ms), values: part(s.values), volume: part(s.volume), side: part(s.side) }; };
/** at(id, back) → what the instrument said then: the cycles that lived, longest first, and the hands of the calendar that did */
function at(id, back) {
  const s = upto(open(readFileSync(list.find((x) => x.id === id).file, 'utf8'), id), back), job = start(s, rule), result = whole(job, rule), R = beats(pulse(s, job, rule), rule);
  return { back, moves: job.size, sigma: job.dial.sigma, tried: job.found.length, cycles: result.peaks.filter((p) => p.alive).map((p) => p.period).sort((a, b) => b - a), hands: R === null ? [] : R.hands.filter((h) => h.alive).map((h) => h.name) };
}
/** told(rows) → how often a series' answer changed from one bar to the next, and at how many of its readings each kind lived */
const told = (rows) => {
  const turns = (says) => rows.slice(1).filter((r, k) => says(r) !== says(rows[k])).length, lived = (says) => rows.filter(says).length, cycle = (r) => r.cycles.length > 0, rhythm = (r) => r.hands.length > 0;
  return { cycle: { lived: lived(cycle), turns: turns(cycle) }, rhythm: { lived: lived(rhythm), turns: turns(rhythm) } };
};

const [mode, id, part, of] = process.argv.slice(2);
if (mode === 'list') console.log(JSON.stringify(list.map((s) => s.id)));
else if (mode === 'part') process.stdout.write(JSON.stringify(Array.from({ length: BACK + 1 }, (_, k) => k).filter((k) => k % Number(of) === Number(part)).map((back) => at(id, back))));
else if (mode === 'series') {
  const t0 = Date.now(), n = Math.min(4, availableParallelism()), parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((done, fail) => {
    const p = spawn(process.execPath, ['scripts/steady.mjs', 'part', id, i, n].map(String), { stdio: ['ignore', 'pipe', 'inherit'] }); let out = '';
    p.stdout.on('data', (d) => { out += d; }); p.on('close', (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`part ${i} ended with ${code}`))));
  }))), rows = parts.flat().sort((a, b) => a.back - b.back);
  mkdirSync('data/steady', { recursive: true }); writeFileSync(`data/steady/${id}.json`, JSON.stringify({ id, run: list.find((s) => s.id === id).run, ...told(rows), rows }) + '\n');
  console.log(`${id}: ${rows.length} readings in ${Math.round((Date.now() - t0) / 1000)} s; a cycle lived at ${told(rows).cycle.lived} and the answer changed ${told(rows).cycle.turns} times; a rhythm at ${told(rows).rhythm.lived}, changed ${told(rows).rhythm.turns}`);
} else if (mode === 'merge') {
  const series = list.map((s) => load(`data/steady/${s.id}.json`)), sum = (f) => series.reduce((n, s) => n + f(s), 0);
  const record = { what: 'every series of the three sealed runs, read as it stood at each of its last twenty bars, each reading held against the one a bar later', seal: sha(readFileSync('SEAL-3.json')), rules: rule, back: BACK, steps: BACK * series.length, cycle: { turns: sum((s) => s.cycle.turns), changed: series.filter((s) => s.cycle.turns > 0).map((s) => s.id) }, rhythm: { turns: sum((s) => s.rhythm.turns), changed: series.filter((s) => s.rhythm.turns > 0).map((s) => s.id) }, series };
  writeFileSync('data/steady.json', JSON.stringify(record) + '\n');
  console.log(`${series.length} series, ${record.steps} steps from one bar to the next. Whether a cycle lives changed at ${record.cycle.turns} of them, in ${record.cycle.changed.length} series: ${record.cycle.changed.join(', ')}. Whether a rhythm does changed at ${record.rhythm.turns}, in ${record.rhythm.changed.length}: ${record.rhythm.changed.join(', ')}`);
} else if (mode === '--check') {
  const kept = load('data/steady.json'), wrong = [], check = (ok, why) => { if (!ok) wrong.push(why); }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  check(kept.seal === sha(readFileSync('SEAL-3.json')) && same(kept.rules, rule), 'it was made by other kernels or rules'); check(same(kept.series.map((s) => s.id), list.map((s) => s.id)), 'it is of other series');
  for (const s of kept.series) {
    const t = told(s.rows), was = load(RUNS[s.run - 1][1]).series.find((x) => x.id === s.id), down = (l) => [...l].sort((a, b) => b - a);
    check(same(t.cycle, s.cycle) && same(t.rhythm, s.rhythm) && s.rows.length === BACK + 1, `${s.id}: its counts are not its rows'`);
    check(same(s.rows[0].cycles, down(was.arms.instrument.periods)), `${s.id}: its newest reading has other cycles than the sealed run`);
    if (was.pulse) check(same(s.rows[0].hands, was.pulse.pinned.hands.filter((h) => h.alive).map((h) => h.name)), `${s.id}: its newest reading has other rhythms than the sealed run`);
  }
  for (const k of ['cycle', 'rhythm']) check(kept[k].turns === kept.series.reduce((n, s) => n + s[k].turns, 0) && same(kept[k].changed, kept.series.filter((s) => s[k].turns > 0).map((s) => s.id)), `the ${k} totals are not the series'`);
  const short = kept.series.reduce((a, b) => (b.rows[0].moves < a.rows[0].moves ? b : a)); for (const back of [0, 7]) check(same(at(short.id, back), short.rows[back]), `${short.id}, ${back} bars back, comes out otherwise here`);
  console.log(wrong.length ? `data/steady.json: ${wrong.join('; ')}` : `steady: ${kept.steps} steps on ${kept.series.length} series are as recorded, and ${short.id} comes out the same here`); process.exit(wrong.length ? 1 : 0);
} else { console.error('node scripts/steady.mjs list | series <id> | merge | --check'); process.exit(2); }
