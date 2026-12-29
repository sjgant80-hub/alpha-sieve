// lamp.mjs — is the lamp worth anything? RISING says that what the three readers have allows a rise and nothing else, FALLING a
// fall. So here is every series of the three sealed runs as it stood at each of its last twenty bars, what the lamp said then,
// and which way the next move went, which nothing in that reading could know. Beside it stands the plainest rival there is: to say,
// every time, whichever way most of the moves until then had gone. A next move of nothing at all is right for neither.
// Which cycles lived at each of those readings is data/steady.json's: there every one had its full trial. This rule was written
// and pushed before the count was made. It is made after the sealed runs, and changes nothing in them.
//   node scripts/lamp.mjs list            the series, as JSON: .github/workflows/lamp.yml gives each a machine
//   node scripts/lamp.mjs series <id>     one of them → data/lamp/<id>.json
//   node scripts/lamp.mjs merge           → data/lamp.json
//   node scripts/lamp.mjs --check         the record is of the sealed kernels and of that steadiness, its counts are its own rows',
//                                         its newest readings are the sealed runs', and the shortest that lit comes out the same here
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { RULES2 as rule } from '../src/rules2.mjs';
import { open } from '../src/open.mjs';
import { start } from '../src/enough.mjs';
import { readers } from '../src/readers.mjs';
import { along } from '../src/gate.mjs';

const OUT = 'data/lamp.json', load = (f) => JSON.parse(readFileSync(f, 'utf8')), sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex'), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), sum = (l, f) => l.reduce((n, x) => n + f(x), 0);
const RUNS = [['data/sources.json', 'data/run.json'], ['data/sources-2.json', 'data/run-2.json'], ['data/sources-3.json', 'data/run-3.json']], steady = load('data/steady.json');
const files = RUNS.flatMap(([f]) => load(f).series.filter((s) => s.role === 'sealed')), WORDS = ['RISING', 'FALLING', 'OPEN', 'NO READ'];

/** at(id, row) → what the lamp said at that reading, which way its own last move had gone, and which way most of its moves had */
function at(id, row) {
  const all = open(readFileSync(files.find((s) => s.id === id).file, 'utf8'), id), upto = (l) => (l ? l.slice(0, all.values.length - row.back) : l), job = start({ ...all, ms: upto(all.ms), values: upto(all.values), volume: upto(all.volume), side: upto(all.side) }, rule);
  const lives = job.waves.filter((_, k) => row.cycles.includes(job.found[k].period)); if (job.dial.sigma !== row.sigma || job.found.length !== row.tried || lives.length !== row.cycles.length) throw new Error(`${id}, ${row.back} bars back, is not the reading in data/steady.json`);
  const strip = along(readers({ t: job.x, v: job.v, volume: job.volume, side: job.side, step: job.step, wall: job.size }, lives, rule)), ways = job.v.map(Math.sign);
  return { row: { back: row.back, lamp: strip.at(-1), went: ways.at(-1), usual: ways.filter((w) => w < 0).length > ways.filter((w) => w > 0).length ? -1 : 1 }, counts: Object.fromEntries(WORDS.map((w) => [w, strip.filter((x) => x === w).length])) };
}
/** told(rows) → over every reading but the newest: how often the lamp was lit, how often the next move went its way, and how often it went the usual way */
const told = (rows) => {
  const lit = rows.filter((r) => r.back > 0 && (r.lamp === 'RISING' || r.lamp === 'FALLING')), next = (r) => rows.find((x) => x.back === r.back - 1).went;
  return { read: rows.length - 1, lit: lit.length, right: lit.filter((r) => next(r) === (r.lamp === 'RISING' ? 1 : -1)).length, usual: lit.filter((r) => next(r) === r.usual).length, still: lit.filter((r) => next(r) === 0).length };
};

const [mode, id] = process.argv.slice(2);
if (mode === 'list') console.log(JSON.stringify(files.map((s) => s.id)));
else if (mode === 'series') {
  const made = steady.series.find((s) => s.id === id).rows.map((r) => at(id, r)), rows = made.map((m) => m.row);
  mkdirSync('data/lamp', { recursive: true }); writeFileSync(`data/lamp/${id}.json`, JSON.stringify({ id, ...told(rows), newest: made[0].counts, rows }) + '\n'); console.log(id, JSON.stringify(told(rows)));
} else if (mode === 'merge') {
  const series = files.map((s) => load(`data/lamp/${s.id}.json`)), record = { what: 'every series of the three sealed runs as it stood at each of its last twenty bars: what the lamp said, and which way the next move went', seal: sha('SEAL-3.json'), steady: sha('data/steady.json'), ...Object.fromEntries(['read', 'lit', 'right', 'usual', 'still'].map((k) => [k, sum(series, (s) => s[k])])), series };
  writeFileSync(OUT, JSON.stringify(record) + '\n'); console.log(`${record.read} readings, each with the move that came after it. The lamp said RISING or FALLING at ${record.lit}, and the next move went that way at ${record.right}. Most of the moves until then had gone the way the next one went at ${record.usual} of the same ${record.lit}. ${record.still} of the next moves were nothing.`);
  for (const s of series.filter((x) => x.lit > 0)) console.log(`  ${s.id}: lit ${s.lit}, right ${s.right}, the usual way ${s.usual}`);
} else if (mode === '--check') {
  const kept = load(OUT), wrong = [], check = (ok, why) => { if (!ok) wrong.push(why); };
  check(kept.seal === sha('SEAL-3.json') && kept.steady === sha('data/steady.json'), 'it is of other kernels or other readings'); check(same(kept.series.map((s) => s.id), files.map((s) => s.id)), 'it is of other series');
  for (const s of kept.series) {
    const was = RUNS.map(([, f]) => load(f).series.find((x) => x.id === s.id)).find(Boolean), { read, lit, right, usual, still } = s;
    check(same({ read, lit, right, usual, still }, told(s.rows)) && s.rows.length === steady.back + 1, `${s.id}: its counts are not its rows'`); check(WORDS.every((w) => s.newest[w] === was.counts[w]) && s.rows[0].lamp === was.last, `${s.id}: its newest reading is not the sealed run's`);
  }
  for (const k of ['read', 'lit', 'right', 'usual', 'still']) check(kept[k] === sum(kept.series, (s) => s[k]), `the total of ${k} is not the series'`);
  const short = kept.series.filter((s) => s.lit > 0).reduce((a, b) => (sum(Object.values(b.newest), Number) < sum(Object.values(a.newest), Number) ? b : a)); for (const back of [0, 7]) check(same(at(short.id, steady.series.find((s) => s.id === short.id).rows[back]).row, short.rows[back]), `${short.id}, ${back} bars back, comes out otherwise here`);
  console.log(wrong.length ? `${OUT}: ${wrong.join('; ')}` : `lamp: lit at ${kept.lit} of ${kept.read} readings, right about the next move at ${kept.right}, as recorded, and ${short.id} comes out the same here`); process.exit(wrong.length ? 1 : 0);
} else { console.error('node scripts/lamp.mjs list | series <id> | merge | --check'); process.exit(2); }
