// make-page.mjs — builds index.html, sw.js, manifest.webmanifest and verify.mjs from page/, the kernels and the records.
// Every number on the page is read from a file here: the five sealed runs' records and seals, data/gates.json, data/prices.json
// and the reading in data/example/. The page's script imports the gated kernels themselves, so there is no second copy of them.
//   node scripts/make-page.mjs            write the four files
//   node scripts/make-page.mjs --check    exit 1 unless they are exactly this build
//   --third <file>, --fourth <file>, --fifth <file>   read another record for that run's (how it was laid out before the run was in)
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import * as T from '../page/tell.mjs';
import * as M from '../page/pulse.mjs';
import { below, KONOMI, ASKED } from '../page/below.mjs';
import { NAMES } from '../page/names.mjs';
import { MISSING, outside } from '../page/failed.mjs';
import { graph, bundle } from './bundle.mjs';
import { reopen } from '../src/export.mjs';
import { bar } from '../src/receipt.mjs';
import { sig } from '../src/round.mjs';
import { READERS } from '../src/gate.mjs';
import { series as open } from '../src/series.mjs';
import { begin } from '../src/instrument.mjs';
import { promise } from '../src/size.mjs';
import { hands } from '../src/calendar.mjs';
import { own, even, spread } from '../src/even.mjs';
import { cut } from '../src/pulse.mjs';
import { RULES2 } from '../src/rules2.mjs';
import { bill, over, DESK } from '../src/cost.mjs';
import { starDisc, goldenPoints, disc2 } from '../vendor/fifth-number/src/quasi.mjs';
import { halton, kronecker } from '../vendor/fifth-number/src/sampling.mjs';
import { rng } from '../vendor/fifth-number/src/rng.mjs';

const LF = (s) => s.split('\r\n').join('\n'), read = (f) => LF(readFileSync(f, 'utf8')), json = (f) => JSON.parse(read(f)), sha = (b, as = 'hex') => createHash('sha256').update(b).digest(as);
const args = process.argv.slice(2), said = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null), given = said('--third'), drafted = said('--fourth'), printed = said('--fifth');

/** the twelve months' rise in US consumer prices to the last one published, from the sealed series itself, to a tenth of one
 *  per cent: the page prints that much of it, so that is what it counts with */
function inflation() {
  const rows = read('data/series/us-cpi.csv').trim().split('\n').slice(1).map((l) => l.split(',')).filter((r) => r[1] !== '' && Number.isFinite(Number(r[1]))), last = rows[rows.length - 1], year = `${Number(last[0].slice(0, 4)) - 1}${last[0].slice(4)}`, then = rows.find((r) => r[0] === year);
  return { rise: Math.round(1000 * (Number(last[1]) / Number(then[1]) - 1)) / 1000, from: year, to: last[0] };
}
/** the engine's best number and the one it loses, worked out here by the engine's own files */
export function engine() {
  const plain = Array.from({ length: 20 }, (_, s) => { const r = rng(s + 1); return starDisc(Array.from({ length: 100000 }, () => r())); }).reduce((a, b) => a + b, 0) / 20;
  return { plain, golden: starDisc(goldenPoints(100000)), kronecker: disc2(kronecker(1000, [Math.LN2, Math.log(3)]), 24), halton: disc2(halton(1000, [2, 3]), 24) };
}
/** at most `most` rows of the spectrum for the first paint: the tallest of each stretch, so no peak is lost */
function thin(curve, most) {
  const lo = Math.log(curve[curve.length - 1][0]), hi = Math.log(curve[0][0]), out = new Map(), four = (x) => Number(x.toPrecision(4));
  for (const [p, a, b] of curve) { const k = Math.round(((Math.log(p) - lo) / (hi - lo)) * most), was = out.get(k); out.set(k, was ? [was[0], Math.max(was[1], a), Math.max(was[2], b)] : [p, a, b]); }
  return [...out].sort((x, y) => y[0] - x[0]).map(([, r]) => r.map(four));
}

/** clocks(receipt) → the later window's clock of the reading that opens the page, before and after the layer */
function clocks(r) {
  const s = open(read('data/series/gb-power.csv'), 'gb-power'), job = begin(s, RULES2), late = cut(hands(job.at.map((row) => s.ms[row]), job.unit, job.size, RULES2), job.size, 2 * job.size), sizes = job.late.v.map(Math.abs), a = own(sizes, late), b = even(sizes, late, r.pulse.pin).clock;
  return { own: a, even: b, was: spread(a), now: spread(b) };
}
/** a round: its record, told in the order its series were sealed in, its sources, and when its seal became public */
function round(record, list, seal, about) {
  const run = json(record), sources = json(list), place = new Map(sources.series.map((s, i) => [s.id, i])); run.series.sort((a, b) => place.get(a.id) - place.get(b.id));
  return { run, sources, seal: { sha: sha(readFileSync(seal)), files: Object.keys(json(seal).files).length, ...json(about) } };
}

/** shrunk(run) → the later window's usual move beside the earlier one's, for the series whose cycles came at a size past round two's bound */
const shrunk = (run) => Object.fromEntries(outside(run).map((s) => [s.id, promise(begin(open(read(`data/series/${s.id}.csv`), s.id), RULES2), s.arms.instrument.arrived)]));

/** gather() → every record the page and the paper are written from: round two's, round one's whole under `first`, the third run's
 *  under `third`, the fourth's under `fourth`, the fifth's under `fifth`, and the three checks made after them: steady, textbook, rolls */
export function gather() {
  const { run, sources, seal } = round('data/run-2.json', 'data/sources-2.json', 'SEAL-2.json', 'data/seal-public-2.json'), first = { ...round('data/run.json', 'data/sources.json', 'SEAL.json', 'data/seal-public.json'), after: json('data/after.json') };
  const third = { ...(given ? { ...round(given, 'data/sources-2.json', 'SEAL-2.json', 'data/seal-public-2.json'), sources: json('data/sources-3.json') } : round('data/run-3.json', 'data/sources-3.json', 'SEAL-3.json', 'data/seal-public-3.json')), again: json('data/run-3-rehearsal.json') };
  const fourth = { run: json(drafted || 'data/run-4.json'), seal: { sha: sha(readFileSync('SEAL-4.json')), files: Object.keys(json('SEAL-4.json').files).length, ...json('data/seal-public-4.json') }, missed: json('data/missed.json') };
  const fifth = { run: json(printed || 'data/run-5.json'), seal: printed ? fourth.seal : { sha: sha(readFileSync('SEAL-5.json')), files: Object.keys(json('SEAL-5.json').files).length, ...json('data/seal-public-5.json') } };
  const gates = json('data/gates.json'), prices = json('data/prices.json'), hashes = json('data/example/hashes.json'), organs = json('vendor/ORGANS.json').organs, silent = MISSING({ run, first, third, fourth, fifth });
  if (silent.length) throw new Error(`${silent.join('; ')}: it did not hold, and page/failed.mjs gives no cause for it`);
  const { receipt, curve, path } = reopen(new Uint8Array(readFileSync('data/example/gb-power.sieve')));
  const bars = { no: null, yes: null };
  for (let j = 0; j < receipt.windows.moves && !(bars.no && bars.yes); j++) { const b = bar(receipt, j), cut = b.pairs.find((p) => p.why === 'opposed'); if (!bars.no && cut) bars.no = [b, cut]; if (!bars.yes && b.verdict === 'RISING') bars.yes = [b, b.pairs[0]]; }
  const cpi = inflation(), cost = bill(prices.prices, DESK), bare = bill(prices.prices, { ...DESK, terminals: 0 });

  // what each kernel is for: the first sentence of its own header, so the blueprint cannot say anything the file does not
  const kernels = Object.fromEntries(Object.keys(gates.files).map((f) => { const head = read(f).split('\n'), said = head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.slice(2).trim()).join(' ').replace(/^\S+ — /, '').match(/^.*?[.:](?=\s|$)/)[0].replace(/[:]$/, '.'); return [f, said[0].toUpperCase() + said.slice(1)]; }));
  return { run, first, third, fourth, fifth, steady: json('data/steady.json'), lamp: json('data/lamp.json'), textbook: json('data/textbook.json'), rolls: json('data/rolls.json'), through: json('data/publishers.json').files, shrunk: shrunk(run), gates, prices, sources, hashes, organs, kernels, receipt, curve, path, bars, clocks: clocks(receipt), cpi, seal, bill: cost, bare, five: over(cost, 5, cpi.rise), desk: DESK, engine: engine() };
}

export function files() {
  const all = gather(), { run, third, prices, sources, hashes, receipt, curve, path, cpi } = all, once = all.first, files = [...sources.series, ...third.sources.series, ...once.sources.series];
  // what the browser keeps so that the page opens with the network off: its own files, every kernel, every series
  const app = read('page/app.mjs'), imports = [...app.matchAll(/^import\s[^;]*?from\s+'\.\/([^']+)';/gm)].map((m) => m[1]), code = [...new Set([...imports.flatMap((f) => graph(f)), ...graph('page/worker.mjs')])].sort();
  const fonts = [...read('vendor/house/house.css').matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]), list = (dir) => readdirSync(dir).sort().map((f) => `${dir}/${f}`);
  const shell = [...code, ...fonts, 'icon.svg', 'manifest.webmanifest', 'data/run-5.json', 'data/run-4.json', 'data/run-3.json', 'data/run-3-rehearsal.json', 'data/run-2.json', 'data/run.json', 'data/after.json', 'data/gates.json', 'data/prices.json', 'data/publishers.json', 'data/steady.json', 'data/textbook.json', 'data/rolls.json', 'data/missed.json', 'data/lamp.json', 'data/sources-3.json', 'data/sources-2.json', 'data/sources.json', 'SEAL-5.json', 'SEAL-4.json', 'SEAL-3.json', 'SEAL-2.json', 'SEAL.json', 'CLAIMS-5.md', 'CLAIMS-4.md', 'CLAIMS-3.md', 'CLAIMS-2.md', 'CLAIMS.md', ...list('data/example'), ...list('data/series'), 'data/filings/fdic-2024.pdf', ...(existsSync('paper') ? list('paper').filter((f) => f.endsWith('.pdf')) : [])].filter((f) => !(given || drafted || printed) || existsSync(f));

  const verify = bundle('scripts/verify-entry.mjs', '#!/usr/bin/env node\n' + read('scripts/verify-entry.mjs').split('\n').slice(1).filter((l, i, all) => all.slice(0, i + 1).every((x) => x.startsWith('//'))).join('\n'));
  const bytes = shell.filter((f) => existsSync(f)).reduce((s, f) => s + statSync(f).size, 0) + verify.length;
  const lower = below({ ...all, sizes: { shell: '@@size@@' } });

  const { nulls, signature, pulse: { nulls: crowds, tried, ...pulse }, ...rest } = receipt, light = { ...rest, pulse }, last = receipt.gate.last, sealed = (list) => Object.fromEntries(list.map((s) => [s.id, { receiptHash: s.receiptHash }])), first = {
    receipt: light, curve: thin(curve, 900), path: path.map(([j, v]) => [j, sig(v)]), hashes, rungs: json('vendor/konomi-colony/vendor/konomi-mesh/rungs.json'), prices: prices.prices, cpi: { rise: cpi.rise },
    sealed: { 1: sealed(once.run.series), 2: sealed([...run.series, run.tape]), 3: sealed(given ? [] : third.run.series) },
    sources: [...files.map((s) => ({ id: s.id, title: NAMES[s.id], name: `${s.id}.csv`, file: s.file, sha256: s.sha256 })), ...once.sources.filings.map((s) => ({ id: s.id, title: NAMES[s.id], name: posix.basename(s.file), file: s.file, sha256: s.sha256, filing: true }))],
  };
  const group = (label, some) => `<optgroup label="${label}">${some.map((s) => `<option value="${s.id}">${NAMES[s.id]}</option>`).join('')}</optgroup>`, of = (role, list) => list.filter((s) => s.role === role);
  const put = {
    '@examples': group('Opens this page', of('example', files)) + group('A real trade tape', of('tape', files)) + group('The third run’s twelve', third.sources.series) + group('Round two’s twelve', of('sealed', sources.series)) + group('Real filings', once.sources.filings) + group('Round one’s twelve', of('sealed', once.sources.series)) + group('Used to build it', of('development', files)),
    '@beattitle': M.heading(receipt), '@beats': M.charts(receipt.pulse.hands, receipt.rules.alpha),
    '@title': T.esc(T.heading(receipt)).replace(/(None lives|\d+ lives?)/, '<b>$1</b>'), '@from': T.from(receipt),
    '@word': last.verdict, '@why': T.why(last, receipt.kind), '@where': last.pairs.map((p) => `${T.NAMES[p.who[0]]} × ${T.NAMES[p.who[1]]} ${p.silent ? '=' : '≠'} 0`).join(' · '),
    '@readers': READERS.map((who) => `<div class="rdr"><b>${T.NAMES[who]}</b><i><s id="f-${who}"></s></i><i><s id="r-${who}"></s></i><span id="s-${who}">${T.says(last.evidence[who])}</span></div>`).join(''),
    '@stops': receipt.rules.sigmas.map((s) => `<button type="button" class="stop${s === receipt.dial.sigma ? ' set' : ''}" data-sigma="${s}" aria-label="Hold the dial at ${s}">${s}</button>`).join(''),
    '@dialsay': T.dial(receipt.dial.rows, receipt.dial.sigma), '@below': lower, '@preload': [...new Set(imports.flatMap((f) => graph(f)))].map((f) => `<link rel="modulepreload" href="./${f}">`).join(''), '@first': JSON.stringify(first).split('<').join('\\u003c'),
  };
  const manifest = JSON.stringify({ name: 'Alpha Sieve', short_name: 'Alpha Sieve', description: 'The instrument that says I can’t tell, and proves why.', start_url: './', scope: './', display: 'standalone', background_color: '#02070c', theme_color: '#02070c', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] }, null, 1) + '\n';
  const prints = Object.fromEntries([['verify.mjs', verify], ['manifest.webmanifest', manifest], ...shell.filter((f) => f !== 'manifest.webmanifest').map((f) => [f, readFileSync(f)])].map(([f, body]) => [f, sha(body).slice(0, 16)])), build = sha(JSON.stringify(prints)).slice(0, 16);
  put['@build'] = build;   // so that a change in any file is a new page, and the offline worker can tell one release from another
  const map = JSON.stringify({ imports: { '#zip': './vendor/seed-laptop/zip.mjs', '#xml': './vendor/seed-laptop/xml.mjs' } });
  let page = read('page/template.html').replace('/*CSS*/', () => `${read('vendor/house/house.css').trim()}\n${read('page/page.css').trim()}`).replace('/*MAP*/', () => map).replace('/*APP*/', () => app.trim());
  for (const [name, s] of Object.entries(put)) page = page.replace(`<!--${name}-->`, () => s);
  const inline = [...page.matchAll(/<script type="(?:importmap|module)">([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${sha(m[1], 'base64')}'`);
  page = page.replace('/*CSP*/', () => `default-src 'none'; script-src 'self' ${inline.join(' ')}; worker-src 'self'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self'; style-src 'self' 'unsafe-inline'; manifest-src 'self'; base-uri 'none'; form-action 'none'`);
  page = page.replace('@@size@@', () => `${((bytes + Buffer.byteLength(page)) / 1e6).toFixed(0)} MB`);   // everything the browser keeps, this page included
  const left = page.match(/@@\w+@@|<!--@\w+-->|\/\*(?:CSS|MAP|APP|CSP|BELOW)\*\//); if (left) throw new Error(`nothing was put at ${left[0]}`);
  if (!page.includes(KONOMI)) throw new Error('the credits are not on the page');

  const sw = read('page/sw.js').replace("'@version'", () => `'alpha-sieve-${build}-${sha(page).slice(0, 8)}'`).replace("'@page'", () => `'${sha(page).slice(0, 16)}'`).replace('/*SHELL*/', () => Object.entries(prints).map(([f, x]) => `\n  '${f}': '${x}',`).join('') + '\n');
  // the README's tables are the records' too
  const table = (list, round) => ['| | Ruling | Predicted | Count | Verdict |', '|---|---|---|---|---|', ...list.map((x) => `| ${x.id} | ${ASKED(x, round)[0]} | ${x.predicted ?? 'none, as sealed'} | ${x.count.toLocaleString('en-GB')} of ${x.of.toLocaleString('en-GB')} | **${x.verdict}** |`)].join('\n');
  const into = (text, mark, body) => { const at = new RegExp(`(<!-- ${mark} -->\\n)[\\s\\S]*?(<!-- /${mark} -->)`); if (!at.test(text)) throw new Error(`README.md has no place for ${mark}`); return text.replace(at, (_, a, b) => `${a}${body}\n${b}`); };
  const readme = given || drafted || printed ? {} : { 'README.md': [['rulings', run, 2], ['third', third.run, 3], ['fourth', all.fourth.run, 4], ['fifth', all.fifth.run, 5]].reduce((text, [mark, r, n]) => into(text, mark, table(r.rulings, n)), read('README.md')) };
  return { 'index.html': page, 'verify.mjs': verify, 'manifest.webmanifest': manifest, 'sw.js': sw, ...readme };
}

if (process.argv[1] && process.argv[1].endsWith('make-page.mjs')) {
  const made = files();
  if (args.includes('--check')) { const off = Object.entries(made).filter(([f, s]) => !existsSync(f) || read(f) !== s).map(([f]) => f); console.log(off.length ? `not this build: ${off.join(', ')}. Run node scripts/make-page.mjs` : 'the page, the offline worker, the manifest and the verifier are exactly this build'); process.exit(off.length ? 1 : 0); }
  for (const [f, s] of Object.entries(made)) { writeFileSync(f, s); console.log(f, `${(s.length / 1024).toFixed(0)} KB`); }
}
