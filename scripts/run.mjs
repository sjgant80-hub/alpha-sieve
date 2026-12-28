// run.mjs — the sealed run. It reads a sealed series only when SEAL.json is committed and every sealed file still has the
// bytes it froze. Each part is its own process and writes its own file under data/run/, so the parts can run side by side.
//   node scripts/run.mjs series <id>                      the instrument, its rivals, the rigidity layer, the gate, the receipt
//   node scripts/run.mjs again <id> <name>                the same reading in a fresh process: only its hashes are kept
//   node scripts/run.mjs chrome <id>                      the same reading in Chrome
//   node scripts/run.mjs noise <id> <shuffle|walk> <from> <to>
//   node scripts/run.mjs digits <id> <every>              alter one digit in every <every>-th place of that receipt
//   node scripts/run.mjs filings                          the real filings, read and gated
//   node scripts/run.mjs limits <planted|drifting> <strength> <runs>
//   node scripts/run.mjs merge                            the record, and the thirteen rulings worked out from it
//   --rehearse <folder>   the same on the development series, written to that folder: how this script was tried out
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { RULES } from '../src/rules.mjs';
import { series as open } from '../src/series.mjs';
import { begin, aim, quick } from '../src/instrument.mjs';
import { wrong } from '../src/dial.mjs';
import { scan, peaks } from '../src/spectrum.mjs';
import { searched, blind, scramble, planted, drifting } from '../src/control.mjs';
import { rigidity } from '../src/rigid.mjs';
import { READERS, PAIRS, vector, silent, refuses, decide } from '../src/gate.mjs';
import { ofFiling, seal, sign, verify, letter, unletter } from '../src/receipt.mjs';
import { items, evidence } from '../src/filing.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';
import { rulings, BOUNDS } from '../src/rulings.mjs';
import { openChrome, serve } from '../vendor/konomi-colony/scripts/chrome.mjs';
import { reading, whole, bars } from './reading.mjs';
import { check } from './seal.mjs';

const args = process.argv.slice(2), re = args.indexOf('--rehearse'), rehearse = re >= 0 ? args.splice(re, 2)[1] : null, [part, ...given] = args;
const out = rehearse || 'data/run', sha = (b) => createHash('sha256').update(b).digest('hex'), sources = JSON.parse(readFileSync('data/sources.json', 'utf8'));
const role = rehearse ? 'development' : 'sealed', rule = rehearse ? { ...RULES, draws: 399 } : RULES, ids = sources.series.filter((s) => s.role === role).map((s) => s.id);
if (!rehearse) {
  const why = check() || (execFileSync('git', ['status', '--porcelain', '--', 'SEAL.json'], { encoding: 'utf8' }).trim() ? 'SEAL.json is not committed' : null);
  if (why) { console.error(`refused: ${why}`); process.exit(1); }
}
const save = (path, v) => { const p = `${out}/${path}`; mkdirSync(p.slice(0, p.lastIndexOf('/')), { recursive: true }); writeFileSync(p, JSON.stringify(v, null, 1) + '\n'); };
const kept = (dir) => (existsSync(`${out}/${dir}`) ? readdirSync(`${out}/${dir}`).sort().map((f) => JSON.parse(readFileSync(`${out}/${dir}/${f}`, 'utf8'))) : []);
const pathOf = (id) => { if (!ids.includes(id)) throw new Error(`${id} is not a ${role} series`); return sources.series.find((s) => s.id === id).file; };
const load = (id) => open(readFileSync(pathOf(id), 'utf8'), id), read = (id) => reading(new Uint8Array(readFileSync(pathOf(id))), id, rule);

const PARTS = {
  series([id]) {
    const t0 = Date.now(), { series, job, result, receipt } = read(id);
    const arm = (sigma, found) => { const r = whole({ ...job, ...aim(job, sigma, found, rule) }, rule); return { sigma, tried: found.length, alive: r.alive, foretold: r.foretold, arrived: r.arrived, periods: r.peaks.filter((p) => p.alive).map((p) => p.period) }; };
    const off = wrong(job.dial.sigma, rule.sigmas), arms = {
      instrument: { sigma: job.dial.sigma, tried: job.found.length, alive: result.alive, foretold: result.foretold, arrived: result.arrived, periods: result.peaks.filter((p) => p.alive).map((p) => p.period) },
      wrong: arm(off, peaks(scan(job.early.x, job.early.v, off, job.step, rule), rule)), searched: arm(job.dial.sigma, searched(job, rule)), blind: arm(job.dial.sigma, blind(job, rule)),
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
    const short = { of: 0, refused: 0, answered: 0 }, first = (rows) => begin({ ...series, ms: series.ms.slice(0, rows), values: series.values.slice(0, rows), volume: series.volume && series.volume.slice(0, rows), side: null }, rule), extra = job.how === 'asis' ? 0 : 1;
    for (let n = 1; n !== 2 * rule.least; n++) { short.of++; if (first(n + extra).refused === 'TOO SHORT') short.refused++; }
    if (first(2 * rule.least + extra).refused === undefined) short.answered++;
    const keyFile = process.env.AS_KEY, seed = keyFile ? new Uint8Array(readFileSync(keyFile)) : new Uint8Array(randomBytes(32));
    save(`receipts/${id}.json`, sign(receipt, seed));
    save(`series/${id}.json`, { id, unit: job.unit, moves: job.size, windows: receipt.windows, dial: receipt.dial, arms, peaks: receipt.peaks.map((p) => ({ period: p.period, early: p.early, later: p.later, carried: p.carried, phase: p.trial.phase.p, iaaft: p.trial.iaaft.p, block: p.trial.block.p, alive: p.alive })), rigid: { ...rigid, overall: rigid.verdicts.overall }, counts: receipt.gate.counts, last: receipt.gate.last.verdict, gate, contradiction, short, receiptHash: receipt.receiptHash, bars: bars(receipt), seconds: Math.round((Date.now() - t0) / 1000) });
  },
  again([id, name]) { const { receipt } = read(id); save(`again/${id}-${name}.json`, { id, by: name, runtime: `node ${process.version}`, receiptHash: receipt.receiptHash, bars: bars(receipt) }); },
  async chrome([id]) {
    const server = await serve(process.cwd()), { page, close } = await openChrome({ args: ['--disable-gpu'] }), at = JSON.stringify(server.url);
    try {
      const p = await page(`${server.url}/data/sources.json`), got = await p.eval(`(async () => {
        const { reading, bars } = await import(${at} + '/scripts/reading.mjs'), bytes = new Uint8Array(await (await fetch(${at} + '/${pathOf(id)}')).arrayBuffer()), { receipt } = reading(bytes, '${id}', ${JSON.stringify(rule)});
        return { runtime: navigator.userAgent.match(/Chrome.[0-9.]+/)[0], receiptHash: receipt.receiptHash, bars: bars(receipt) };
      })()`, 3600000);
      save(`again/${id}-chrome.json`, { id, by: 'chrome', ...got });
    } finally { await close(); server.close(); }
  },
  noise([id, kind, from, to]) {
    const series = load(id), found = [];
    for (let b = Number(from); b !== Number(to); b++) { const job = begin(scramble(series, kind, b, rule), rule); found.push({ b, tried: job.found.length, alive: quick(job, rule).filter(Boolean).length }); }
    save(`noise/${id}-${kind}-${String(from).padStart(3, '0')}.json`, { id, kind, found });
  },
  digits([id, every]) {
    const text = JSON.stringify(JSON.parse(readFileSync(`${out}/receipts/${id}.json`, 'utf8'))), at = [];
    for (let i = 0; i !== text.length; i++) if (/\d/.test(text[i])) at.push(i);
    const tried = at.filter((_, k) => k % Number(every) === 0), accepted = [];
    if (!verify(JSON.parse(text)).valid) throw new Error('the untouched receipt does not verify');
    for (const i of tried) { let r = null; try { r = JSON.parse(text.slice(0, i) + ((Number(text[i]) + 1) % 10) + text.slice(i + 1)); } catch { /* no longer a receipt at all */ } if (r !== null && verify(r).valid) accepted.push(i); }
    save(`digits/${id}.json`, { id, digits: at.length, of: tried.length, rejected: tried.length - accepted.length, accepted });
  },
  filings() {
    save('filings/filings.json', sources.filings.map((f) => {
      const bytes = readFileSync(f.file), doc = extract(new Uint8Array(bytes)), found = evidence(items(doc.pages)), receipt = seal(ofFiling({ name: f.file.split('/').pop(), bytes: bytes.length, sha256: sha(bytes) }, doc.pages, found, rule)), now = Object.fromEntries(READERS.map((who) => [who, found[who]]));
      const pairs = PAIRS.map(([a, b]) => { const p = vector(a, now[a]), q = vector(b, now[b]); return { who: [a, b], silent: silent(p, q), refuses: refuses(p, q) }; });
      return { id: f.id, pages: doc.pages.length, readers: now, verdict: receipt.gate.last.verdict, pairs, why: receipt.gate.last.pairs.filter((p) => p.silent).map((p) => ({ who: p.who, why: p.why })), receiptHash: receipt.receiptHash };
    }));
  },
  limits([what, strength, runs]) {
    const n = 512, small = { ...rule, cap: n }, make = { planted: (b) => planted(2 * n, 23, Number(strength), b, rule), drifting: (b) => drifting(2 * n, 23, Number(strength) * n, b, rule) }[what];
    let near = 0, any = 0;
    for (let b = 0; b !== Number(runs); b++) { const values = make(b), job = begin({ ms: values.map(() => null), values, volume: null, side: null, how: 'asis' }, small), up = quick(job, small); if (up.includes(true)) any++; if (job.found.some((p, k) => up[k] && Math.abs(Math.log(p.period / 23)) <= 0.1)) near++; }
    save(`limits/${what}-${strength}.json`, { what, strength: Number(strength), moves: n, period: 23, runs: Number(runs), any, near });
  },
  merge() {
    const list = kept('series'), again = kept('again'), noise = kept('noise'), digits = kept('digits'), filings = kept('filings').flat(), add = (l, f) => l.reduce((s, x) => s + f(x), 0);
    if (list.length !== ids.length) throw new Error(`${list.length} of ${ids.length} series have been read`);
    const states = [...'ABCDEFGH', ...'abcdefgh', '=', '.'].map(unletter), space = { pairs: 0, mismatches: 0, silent: 0 };
    for (const [a, b] of PAIRS) for (const x of states) for (const y of states) { const p = vector(a, x), q = vector(b, y), s = silent(p, q); space.pairs++; if (s) space.silent++; if (s !== refuses(p, q)) space.mismatches++; }
    const quiet = (id, kind) => { const all = noise.filter((x) => x.id === id && x.kind === kind).flatMap((x) => x.found), rest = all.filter((x) => x.b !== 0); return { first: all.find((x) => x.b === 0).alive, runs: rest.length, alarms: rest.filter((x) => x.alive >= 1).length }; };
    const live = filings.flatMap((f) => f.pairs), record = {
      alpha: rule.alpha, series: list, noise: ids.map((id) => ({ id, shuffle: quiet(id, 'shuffle'), walk: quiet(id, 'walk') })), filings, limits: kept('limits'), again,
      gate: { pairs: add(list, (s) => s.gate.pairs) + live.length, silent: add(list, (s) => s.gate.silent) + live.filter((p) => p.silent).length, heard: add(list, (s) => s.gate.heard) + live.filter((p) => !p.silent).length, mismatches: add(list, (s) => s.gate.mismatches) + live.filter((p) => p.silent !== p.refuses).length + space.mismatches, space },
      repeat: { of: again.length, same: again.filter((a) => { const s = list.find((x) => x.id === a.id); return s.receiptHash === a.receiptHash && s.bars === a.bars; }).length, bars: add(again, (a) => list.find((x) => x.id === a.id).moves) },
      contradiction: { of: add(list, (s) => s.contradiction.of), refused: add(list, (s) => s.contradiction.refused) }, digits: { of: add(digits, (d) => d.of), rejected: add(digits, (d) => d.rejected) },
      short: { of: add(list, (s) => s.short.of), refused: add(list, (s) => s.short.refused), answered: add(list, (s) => s.short.answered) },
    };
    const table = rulings(record);
    writeFileSync(rehearse ? `${out}/run.json` : 'data/run.json', JSON.stringify({ v: 'alpha-sieve-run/1', rehearsal: Boolean(rehearse), seal: rehearse ? null : sha(readFileSync('SEAL.json')), rules: rule, bounds: BOUNDS, rulings: table, ...record }, null, 1) + '\n');
    for (const r of table) console.log(String(r.id).padStart(2), r.says.padEnd(76), `predicted ${r.predicted ?? 'nothing'}`.padEnd(20), r.verdict.padEnd(9), `${r.count} of ${r.of}`);
  },
};
const t = Date.now();
await PARTS[part](given);
if (part !== 'merge') console.log(`${part} ${given.join(' ')}: written, ${Math.round((Date.now() - t) / 1000)} s`);
