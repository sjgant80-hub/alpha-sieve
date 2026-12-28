// make-page.mjs — builds index.html, sw.js, manifest.webmanifest and verify.mjs from page/, the kernels and the records.
// Every number on the page is read from a file here: data/run.json, data/gates.json, data/prices.json, SEAL.json and the
// reading in data/example/. The page's script imports the gated kernels themselves, so there is no second copy of them.
//   node scripts/make-page.mjs            write the four files
//   node scripts/make-page.mjs --check    exit 1 unless they are exactly this build
//   --run <file>                          read another record (how the page was laid out before the sealed run was in)
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import * as T from '../page/tell.mjs';
import { below, KONOMI, ASKED } from '../page/below.mjs';
import { NAMES } from '../page/names.mjs';
import { MISSING } from '../page/failed.mjs';
import { graph, bundle } from './bundle.mjs';
import { reopen } from '../src/export.mjs';
import { bar } from '../src/receipt.mjs';
import { sig } from '../src/round.mjs';
import { READERS } from '../src/gate.mjs';
import { bill, over, DESK } from '../src/cost.mjs';
import { starDisc, goldenPoints, disc2 } from '../vendor/fifth-number/src/quasi.mjs';
import { halton, kronecker } from '../vendor/fifth-number/src/sampling.mjs';
import { rng } from '../vendor/fifth-number/src/rng.mjs';

const LF = (s) => s.split('\r\n').join('\n'), read = (f) => LF(readFileSync(f, 'utf8')), json = (f) => JSON.parse(read(f)), sha = (b, as = 'hex') => createHash('sha256').update(b).digest(as);
const args = process.argv.slice(2), given = args.includes('--run') ? args[args.indexOf('--run') + 1] : null;

/** the twelve months' rise in US consumer prices to the last one published, from the sealed series itself */
function inflation() {
  const rows = read('data/series/us-cpi.csv').trim().split('\n').slice(1).map((l) => l.split(',')).filter((r) => r[1] !== '' && Number.isFinite(Number(r[1]))), last = rows[rows.length - 1], year = `${Number(last[0].slice(0, 4)) - 1}${last[0].slice(4)}`, then = rows.find((r) => r[0] === year);
  return { rise: Number(last[1]) / Number(then[1]) - 1, from: year, to: last[0] };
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

/** gather() → every record the page and the paper are written from */
export function gather() {
  const run = json(given || 'data/run.json'), after = given ? { of: 0, rejected: 0 } : json('data/after.json'), gates = json('data/gates.json'), prices = json('data/prices.json'), sources = json('data/sources.json'), hashes = json('data/example/hashes.json'), organs = json('vendor/ORGANS.json').organs, sealed = json('SEAL.json');
  const place = new Map(sources.series.map((s, i) => [s.id, i])); run.series.sort((a, b) => place.get(a.id) - place.get(b.id));   // told in the order they were sealed in
  if (!given && MISSING(run).length) throw new Error(`ruling ${MISSING(run).join(', ')} did not hold and page/failed.mjs gives no cause for it`);
  const { receipt, curve, path } = reopen(new Uint8Array(readFileSync('data/example/gb-power.sieve')));
  const bars = { no: null, yes: null };
  for (let j = 0; j < receipt.windows.moves && !(bars.no && bars.yes); j++) { const b = bar(receipt, j), cut = b.pairs.find((p) => p.why === 'opposed'); if (!bars.no && cut) bars.no = [b, cut]; if (!bars.yes && b.verdict === 'RISING') bars.yes = [b, b.pairs[0]]; }
  const cpi = given ? { rise: 0.03 } : inflation(), cost = bill(prices.prices, DESK), bare = bill(prices.prices, { ...DESK, terminals: 0 });
  const about = json('data/seal-public.json'), seal = { sha: sha(readFileSync('SEAL.json')), files: Object.keys(sealed.files).length, ...about };

  // what each kernel is for: the first sentence of its own header, so the blueprint cannot say anything the file does not
  const kernels = Object.fromEntries(Object.keys(gates.files).map((f) => { const head = read(f).split('\n'), said = head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.slice(2).trim()).join(' ').replace(/^\S+ — /, '').match(/^.*?[.:](?=\s|$)/)[0].replace(/[:]$/, '.'); return [f, said[0].toUpperCase() + said.slice(1)]; }));
  return { run, after, gates, prices, sources, hashes, organs, kernels, receipt, curve, path, bars, cpi, seal, bill: cost, bare, five: over(cost, 5, cpi.rise), desk: DESK, engine: engine() };
}

export function files() {
  const all = gather(), { run, prices, sources, hashes, receipt, curve, path, cpi } = all;
  // what the browser keeps so that the page opens with the network off: its own files, every kernel, every series
  const app = read('page/app.mjs'), imports = [...app.matchAll(/^import\s[^;]*?from\s+'\.\/([^']+)';/gm)].map((m) => m[1]), code = [...new Set([...imports.flatMap((f) => graph(f)), ...graph('page/worker.mjs')])].sort();
  const fonts = [...read('vendor/house/house.css').matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]), list = (dir) => readdirSync(dir).sort().map((f) => `${dir}/${f}`);
  const shell = [...code, ...fonts, 'icon.svg', 'manifest.webmanifest', 'data/run.json', 'data/after.json', 'data/gates.json', 'data/prices.json', 'data/sources.json', 'SEAL.json', 'CLAIMS.md', ...list('data/example'), ...list('data/series'), 'data/filings/fdic-2024.pdf', ...(existsSync('paper') ? list('paper').filter((f) => f.endsWith('.pdf')) : [])].filter((f) => !given || existsSync(f));

  const verify = bundle('scripts/verify-entry.mjs', '#!/usr/bin/env node\n' + read('scripts/verify-entry.mjs').split('\n').slice(1).filter((l, i, all) => all.slice(0, i + 1).every((x) => x.startsWith('//'))).join('\n'));
  const bytes = shell.filter((f) => existsSync(f)).reduce((s, f) => s + statSync(f).size, 0) + verify.length;
  const lower = below({ ...all, sizes: { shell: '@@size@@' } });

  const { nulls, signature, ...light } = receipt, last = receipt.gate.last, first = {
    receipt: light, curve: thin(curve, 900), path: path.map(([j, v]) => [j, sig(v)]), hashes, rungs: json('vendor/konomi-colony/vendor/konomi-mesh/rungs.json'), prices: prices.prices, cpi: { rise: cpi.rise },
    sealed: Object.fromEntries(run.series.map((s) => [s.id, { receiptHash: s.receiptHash }])),
    sources: [...sources.series.map((s) => ({ id: s.id, title: NAMES[s.id], name: `${s.id}.csv`, file: s.file, sha256: s.sha256 })), ...sources.filings.map((s) => ({ id: s.id, title: NAMES[s.id], name: posix.basename(s.file), file: s.file, sha256: s.sha256, filing: true }))],
  };
  const group = (label, some) => `<optgroup label="${label}">${some.map((s) => `<option value="${s.id}">${NAMES[s.id]}</option>`).join('')}</optgroup>`, of = (role) => sources.series.filter((s) => s.role === role);
  const put = {
    '@examples': group('Opens this page', of('example')) + group('The twelve of the sealed run', of('sealed')) + group('Real filings', sources.filings) + group('Used to build it', of('development')),
    '@title': T.esc(T.heading(receipt)).replace(/(None lives|\d+ lives?)/, '<b>$1</b>'), '@from': `${receipt.file.name} · ${receipt.series.column} · ${receipt.windows.moves.toLocaleString('en-GB')} moves in each window`,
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
  // the README's table is the record's too
  const table = ['| | Ruling | Predicted | Count | Verdict |', '|---|---|---|---|---|', ...run.rulings.map((x) => `| ${x.id} | ${ASKED(x)[0]} | ${x.predicted ?? 'none, as sealed'} | ${x.count.toLocaleString('en-GB')} of ${x.of.toLocaleString('en-GB')} | **${x.verdict}** |`)].join('\n');
  const readme = given ? {} : { 'README.md': read('README.md').replace(/(<!-- rulings -->\n)[\s\S]*?(\n<!-- \/rulings -->)/, (_, a, b) => a + table + b) };
  return { 'index.html': page, 'verify.mjs': verify, 'manifest.webmanifest': manifest, 'sw.js': sw, ...readme };
}

if (process.argv[1] && process.argv[1].endsWith('make-page.mjs')) {
  const made = files();
  if (args.includes('--check')) { const off = Object.entries(made).filter(([f, s]) => !existsSync(f) || read(f) !== s).map(([f]) => f); console.log(off.length ? `not this build: ${off.join(', ')}. Run node scripts/make-page.mjs` : 'the page, the offline worker, the manifest and the verifier are exactly this build'); process.exit(off.length ? 1 : 0); }
  for (const [f, s] of Object.entries(made)) { writeFileSync(f, s); console.log(f, `${(s.length / 1024).toFixed(0)} KB`); }
}
