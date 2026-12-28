// run2.mjs — round two's sealed run. It reads a sealed series only when SEAL-2.json is committed and every sealed file
// still has the bytes it froze. Each part is its own process and writes its own file under data/run-2/, so the parts can
// run side by side.
//   node scripts/run2.mjs series <id>                      the reading, round one's rivals, the engine's own layer, the gate
//   node scripts/run2.mjs pulse <id>                       the same series' pulse with no pin, and with the running average
//   node scripts/run2.mjs again <id> <name>                the same reading in a fresh process: only its hashes are kept
//   node scripts/run2.mjs chrome <id>                      the same reading in Chrome
//   node scripts/run2.mjs noise <id> <shuffle|walk|storm> <from> <to>       both views of it
//   node scripts/run2.mjs digits <id> <every> <k> <of>     alter every <every>-th character of that receipt; share k of of
//   node scripts/run2.mjs reach <share> <runs>             how strong a rhythm must be before the pulse sees it
//   node scripts/run2.mjs tape                             the trade tape, counted again by hand
//   node scripts/run2.mjs merge                            the record, and the eighteen rulings worked out from it
//   --rehearse <folder>   the same on series already seen, written to that folder: how this script was tried out
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { RULES2 } from '../src/rules2.mjs';
import { series as open } from '../src/series.mjs';
import { begin, aim, quick } from '../src/instrument.mjs';
import { wrong } from '../src/dial.mjs';
import { scan, peaks } from '../src/spectrum.mjs';
import { searched, blind, scramble } from '../src/control.mjs';
import { rigidity } from '../src/rigid.mjs';
import { READERS, PAIRS, vector, silent, refuses, decide } from '../src/gate.mjs';
import { letter, unletter } from '../src/receipt.mjs';
import { sign, verify } from '../src/receipt2.mjs';
import { open as pulse, rival, quick as quickPulse } from '../src/pulse.mjs';
import { hands } from '../src/calendar.mjs';
import { storm, beat } from '../src/storm.mjs';
import { rulings2, BOUNDS2 } from '../src/rulings2.mjs';
import { whole } from './reading.mjs';
import { reading, beats, bars } from './reading2.mjs';
import { check } from './seal.mjs';

const args = process.argv.slice(2), re = args.indexOf('--rehearse'), rehearse = re >= 0 ? args.splice(re, 2)[1] : null, [part, ...given] = args;
const out = rehearse || 'data/run-2', sha = (b) => createHash('sha256').update(b).digest('hex'), sources = JSON.parse(readFileSync(rehearse ? 'data/sources.json' : 'data/sources-2.json', 'utf8')), rule = rehearse ? { ...RULES2, draws: 399, beats: 199 } : RULES2;
const TAPE = rehearse ? 'gb-power' : 'gb-trades', kept = (dir) => (existsSync(`${out}/${dir}`) ? readdirSync(`${out}/${dir}`).sort().map((f) => JSON.parse(readFileSync(`${out}/${dir}/${f}`, 'utf8'))) : []);
const ids = rehearse ? kept('series').map((s) => s.id) : sources.series.filter((s) => s.role === 'sealed').map((s) => s.id);
if (!rehearse) {
  const why = check(2) || (execFileSync('git', ['status', '--porcelain', '--', 'SEAL-2.json'], { encoding: 'utf8' }).trim() ? 'SEAL-2.json is not committed' : null);
  if (why) { console.error(`refused: ${why}`); process.exit(1); }
}
const save = (path, v) => { const p = `${out}/${path}`; mkdirSync(p.slice(0, p.lastIndexOf('/')), { recursive: true }); writeFileSync(p, JSON.stringify(v, null, 1) + '\n'); };
const pathOf = (id) => { const s = sources.series.find((x) => x.id === id); if (!s) throw new Error(`${id} is not in this round's list`); return s.file; };
const load = (id) => open(readFileSync(pathOf(id), 'utf8'), id), read = (id) => reading(new Uint8Array(readFileSync(pathOf(id))), id, rule);
const arm = (P, R) => ({ pin: P.chosen.pin, own: P.own, clocks: P.clocks, hands: R.hands.map((h) => ({ name: h.name, carried: h.carried, alive: h.alive, p: Object.fromEntries(Object.entries(h.trial).map(([k, t]) => [k, t.p])) })), alive: R.alive, share: R.share });
const NONE = { pin: null, own: null, clocks: null, hands: [], alive: 0, share: 0 };

const PARTS = {
  series([id]) {
    const t0 = Date.now(), { series, job, result, P, R, receipt } = read(id), lived = (r) => r.peaks.filter((p) => p.alive).map((p) => p.period);
    const other = (sigma, found) => { const r = whole({ ...job, ...aim(job, sigma, found, rule) }, rule); return { sigma, tried: found.length, alive: r.alive, foretold: r.foretold, arrived: r.arrived, periods: lived(r) }; };
    const off = wrong(job.dial.sigma, rule.sigmas), arms = {
      instrument: { sigma: job.dial.sigma, tried: job.found.length, alive: result.alive, foretold: result.foretold, arrived: result.arrived, periods: lived(result) },
      wrong: other(off, peaks(scan(job.early.x, job.early.v, off, job.step, rule), rule)), searched: other(job.dial.sigma, searched(job, rule)), blind: other(job.dial.sigma, blind(job, rule)),
    };
    const lives = job.waves.filter((_, k) => result.peaks[k].alive), rigid = rigidity(job, (lives.length ? lives : job.waves).map((w) => w.u), rule);
    const known = new Map(), both = (a, b, x, y) => { const k = `${a}${letter(x)}${b}${letter(y)}`; if (!known.has(k)) { const p = vector(a, x), q = vector(b, y); known.set(k, [silent(p, q), refuses(p, q)]); } return known.get(k); };
    const gate = { bars: job.size, pairs: 0, silent: 0, heard: 0, mismatches: 0 }, contradiction = { of: 0, refused: 0 };
    for (let j = 0; j !== job.size; j++) {
      const now = Object.fromEntries(READERS.map((who) => [who, result.evidence[who][j]]));
      for (const [a, b] of PAIRS) {
        const [quiet, no] = both(a, b, now[a], now[b]);
        gate.pairs++; gate[quiet ? 'silent' : 'heard']++; if (quiet !== no) gate.mismatches++;
        for (const up of [a, b]) { const down = up === a ? b : a, size = (who) => Math.max(1, ...now[who]); contradiction.of++; if (decide({ ...now, [up]: [size(up), 0], [down]: [0, size(down)] }).verdict === 'NO READ') contradiction.refused++; }
      }
    }
    const short = { of: 0, refused: 0, answered: 0 }, start = (rows) => begin({ ...series, ms: series.ms.slice(0, rows), values: series.values.slice(0, rows), volume: series.volume && series.volume.slice(0, rows), side: null }, rule), extra = job.how === 'asis' ? 0 : 1;
    for (let n = 1; n !== 2 * rule.least; n++) { short.of++; if (start(n + extra).refused === 'TOO SHORT') short.refused++; }
    if (start(2 * rule.least + extra).refused === undefined) short.answered++;
    const keyFile = process.env.AS_KEY, seed = keyFile ? new Uint8Array(readFileSync(keyFile)) : new Uint8Array(randomBytes(32));
    save(`receipts/${id}.json`, sign(receipt, seed));
    save(`series/${id}.json`, { id, unit: job.unit, moves: job.size, windows: receipt.windows, dial: receipt.dial, arms, peaks: receipt.peaks.map((p) => ({ period: p.period, early: p.early, later: p.later, carried: p.carried, phase: p.trial.phase.p, iaaft: p.trial.iaaft.p, block: p.trial.block.p, alive: p.alive })), rigid: { ...rigid, overall: rigid.verdicts.overall }, pinned: P === null ? NONE : { ...arm(P, R), shapes: receipt.pulse.hands.map((h) => ({ name: h.name, shape: h.shape, later: h.later })), tried: P.chosen.tried }, counts: receipt.gate.counts, last: receipt.gate.last.verdict, gate, contradiction, short, receiptHash: receipt.receiptHash, bars: bars(receipt), seconds: Math.round((Date.now() - t0) / 1000) });
  },
  pulse([id]) {
    const series = load(id), job = begin(series, rule), all = hands(job.at.map((row) => series.ms[row]), job.unit, job.size, rule), as = (fixed) => { const P = pulse(series, job, rule, fixed); return P === null ? NONE : arm(P, beats(P, rule)); };
    const wide = all.length === 0 ? null : rival(job.early.v.map(Math.abs), all.map((h) => ({ ...h, at: h.at.slice(0, job.size) })));
    save(`pulse/${id}.json`, { id, bare: as(null), average: wide === null ? NONE : as({ wide }) });
  },
  again([id, name]) { const { receipt } = read(id); save(`again/${id}-${name}.json`, { id, by: name, runtime: `Node ${process.version.slice(1)} on ${process.platform}`, receiptHash: receipt.receiptHash, bars: bars(receipt) }); },
  async chrome([id]) {
    const { open: chrome, serve } = await import('./chrome.mjs'), server = await serve(process.cwd()), { page, close } = await chrome('run', { args: ['--disable-gpu'] }), at = JSON.stringify(server.url);
    try {
      const p = await page(`${server.url}/data/sources.json`), got = await p.eval(`(async () => {
        const { reading, bars } = await import(${at} + '/scripts/reading2.mjs'), bytes = new Uint8Array(await (await fetch(${at} + '/${pathOf(id)}')).arrayBuffer()), { receipt } = reading(bytes, '${id}', ${JSON.stringify(rule)});
        return { runtime: navigator.userAgent.match(/Chrome.[0-9.]+/)[0], receiptHash: receipt.receiptHash, bars: bars(receipt) };
      })()`, 3600000);
      save(`again/${id}-chrome.json`, { id, by: 'chrome', ...got });
    } finally { await close(); server.close(); }
  },
  noise([id, kind, from, to]) {
    const series = load(id), own = begin(series, rule), found = [], make = (b) => (kind === 'storm' ? storm(series, own, b, rule) : scramble(series, kind, b, rule));
    for (let b = Number(from); b !== Number(to); b++) { const made = make(b), job = begin(made, rule), P = pulse(made, job, rule), up = (l) => l.filter(Boolean).length; found.push({ b, tried: job.found.length, alive: up(quick(job, rule)), hands: P === null ? 0 : P.hands.length, beats: P === null ? 0 : up(quickPulse(P, rule)) }); }
    save(`noise/${id}-${kind}-${String(from).padStart(3, '0')}.json`, { id, kind, found });
  },
  digits([id, every, k, of]) {
    const text = JSON.stringify(JSON.parse(readFileSync(`${out}/receipts/${id}.json`, 'utf8'))), tally = { digits: { of: 0, rejected: 0 }, others: { of: 0, rejected: 0 } }, accepted = [];
    if (!verify(text).valid) throw new Error('the untouched receipt does not verify');
    for (let i = Number(every) * Number(k); i < text.length; i += Number(every) * Number(of)) {
      const digit = /\d/.test(text[i]), t = tally[digit ? 'digits' : 'others'], v = verify(text.slice(0, i) + (digit ? (Number(text[i]) + 1) % 10 : text[i] === 'x' ? 'y' : 'x') + text.slice(i + 1));
      t.of++; if (v !== null && v.valid) accepted.push(i); else t.rejected++;
    }
    save(`digits/${id}-${k}.json`, { id, every: Number(every), characters: text.length, ...tally, accepted });
  },
  reach([share, runs]) {
    const n = 512, small = { ...rule, cap: n };
    let seen = 0, any = 0;
    for (let b = 0; b !== Number(runs); b++) { const made = beat(2 * n, Number(share), b, small), P = pulse(made, begin(made, small), small), up = quickPulse(P, small); if (up.includes(true)) any++; if (up[P.hands.findIndex((h) => h.name === 'weekday')]) seen++; }
    save(`reach/${share}.json`, { share: Number(share), moves: n, runs: Number(runs), seen, any });
  },
  tape() {
    // the tape again, by hand: every line put in the bar of its own minute, with nothing of the loader's used but its bar width
    const s = load(TAPE), lines = readFileSync(pathOf(TAPE), 'utf8').trim().split('\n'), head = lines[0].split(','), price = head.findIndex((h) => /price/.test(h)), size = head.findIndex((h) => /volume/.test(h)), wide = (s.bar || 0) * 1000, own = new Map();
    for (const l of lines.slice(1)) { const c = l.split(','), t = Date.parse(c[0]), k = wide ? t - (t % wide) : t, bar = own.get(k) || { price: 0, volume: 0, trades: 0 }; bar.price = Number(c[price]); bar.volume += Number(c[size]); bar.trades++; own.set(k, bar); }
    const right = s.ms.filter((t, i) => { const b = own.get(t); return b && b.price === s.values[i] && Math.abs(b.volume - s.volume[i]) <= 1e-6 * Math.max(1, b.volume); }), counted = right.reduce((sum, t) => sum + own.get(t).trades, 0), { job, P, R, receipt } = read(TAPE);
    save('tape/tape.json', { id: TAPE, trades: lines.length - 1, counted, bars: own.size, right: right.length, read: s.ms.length, bar: s.bar, side: Boolean(s.side), unit: job.unit, moves: job.size, windows: receipt.windows, peaks: receipt.peaks.filter((p) => p.alive).map((p) => p.period), pinned: P === null ? NONE : arm(P, R), receiptHash: receipt.receiptHash, bars_hash: bars(receipt) });
  },
  merge() {
    const pulses = new Map(kept('pulse').map((p) => [p.id, p])), list = ids.map((id) => { const { pinned, ...s } = kept('series').find((x) => x.id === id), { bare, average } = pulses.get(id); return { ...s, pulse: { moves: s.moves, pinned, bare, average } }; });
    const again = kept('again'), noise = kept('noise'), digits = kept('digits'), add = (l, f) => l.reduce((s, x) => s + f(x), 0), tape = kept('tape')[0], here = again.filter((a) => a.id !== TAPE), there = again.filter((a) => a.id === TAPE);
    const states = [...'ABCDEFGH', ...'abcdefgh', '=', '.'].map(unletter), space = { pairs: 0, mismatches: 0, silent: 0 };
    for (const [a, b] of PAIRS) for (const x of states) for (const y of states) { const p = vector(a, x), q = vector(b, y), s = silent(p, q); space.pairs++; if (s) space.silent++; if (s !== refuses(p, q)) space.mismatches++; }
    const quiet = (id, kind) => { const all = noise.filter((x) => x.id === id && x.kind === kind).flatMap((x) => x.found), rest = all.filter((x) => x.b !== 0); return { spectrum: { first: all.find((x) => x.b === 0).alive, runs: rest.length, alarms: rest.filter((x) => x.alive >= 1).length }, beats: { runs: all.length, alarms: all.filter((x) => x.beats >= 1).length } }; };
    const loud = ids.map((id) => { const [shuffle, walk, storms] = ['shuffle', 'walk', 'storm'].map((kind) => quiet(id, kind)); return { id, shuffle: shuffle.spectrum, walk: walk.spectrum, storm: storms.spectrum, beats: { shuffle: shuffle.beats, walk: walk.beats, storm: storms.beats } }; }), record = {
      alpha: rule.alpha, series: list, noise: loud, again, reach: kept('reach'), tape: { ...tape, of: there.length, same: there.filter((a) => a.receiptHash === tape.receiptHash && a.bars === tape.bars_hash).length },
      gate: { pairs: add(list, (s) => s.gate.pairs), silent: add(list, (s) => s.gate.silent), heard: add(list, (s) => s.gate.heard), mismatches: add(list, (s) => s.gate.mismatches) + space.mismatches, space },
      repeat: { of: here.length, same: here.filter((a) => { const s = list.find((x) => x.id === a.id); return s.receiptHash === a.receiptHash && s.bars === a.bars; }).length, bars: add(here, (a) => list.find((x) => x.id === a.id).moves) },
      contradiction: { of: add(list, (s) => s.contradiction.of), refused: add(list, (s) => s.contradiction.refused) }, digits: { of: add(digits, (d) => d.digits.of), rejected: add(digits, (d) => d.digits.rejected), others: { of: add(digits, (d) => d.others.of), rejected: add(digits, (d) => d.others.rejected) }, accepted: digits.flatMap((d) => d.accepted.map((i) => [d.id, i])) },
      short: { of: add(list, (s) => s.short.of), refused: add(list, (s) => s.short.refused), answered: add(list, (s) => s.short.answered) },
    };
    const table = rulings2(record);
    writeFileSync(rehearse ? `${out}/run.json` : 'data/run-2.json', JSON.stringify({ v: 'alpha-sieve-run/2', rehearsal: Boolean(rehearse), seal: rehearse ? null : sha(readFileSync('SEAL-2.json')), rules: rule, bounds: BOUNDS2, rulings: table, ...record }, null, 1) + '\n');
    for (const r of table) console.log(String(r.id).padStart(2), r.says.padEnd(96), `predicted ${r.predicted ?? 'nothing'}`.padEnd(20), r.verdict.padEnd(9), `${r.count} of ${r.of}`, r.need === null ? '' : `(needs ${r.need})`);
  },
};
const t = Date.now();
await PARTS[part](given);
if (part !== 'merge') console.log(`${part} ${given.join(' ')}: written, ${Math.round((Date.now() - t) / 1000)} s`);
