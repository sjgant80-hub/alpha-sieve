// run6.mjs — the sixth sealed run: what two repairs come to on data nobody had seen. Every set of accounts in one day's file from
// Companies House and every annual report (form 10-K) filed with the SEC on one day, read as the web page it was filed as and as a print of
// it, and held against the filers' own tags; and files of numbers drawn blind from eleven offices, held against the same offices' feeds for
// machines. It opens nothing sealed unless SEAL-6.json is committed and every file under it has the bytes it froze.
//   node scripts/run6.mjs part uk|us <k> <n>     fetch that register's day; print, read and judge every n-th filing from the k-th
//   node scripts/run6.mjs part office <k> <n>    draw files of the k-th office of n by the seal's own hash, read them and judge them
//   node scripts/run6.mjs merge                  the record, and the eight rulings worked out from it
//   --rehearse <folder>   the same on other days, and on files drawn by the commit's hash, written to that folder
// No filing goes into the record, nor any amount or person in one, and no file of numbers: how many, how they were judged, and where
// anybody can look up each that went wrong.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, createWriteStream, renameSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import * as reader from '../src/accounts.mjs';
import * as printed from '../src/printed.mjs';
import * as whose from '../src/whose.mjs';
import { NAMES, judge } from '../src/tagged.mjs';
import { judged as onpaper, alike } from '../src/onpaper.mjs';
import { added, SHARES } from '../src/rulings4.mjs';
import { rulings6, tally, SHARE, FILES } from '../src/rulings6.mjs';
import { key, judged } from '../src/feeds.mjs';
import { open as plain } from '../src/open.mjs';
import { open as laid } from '../src/apart.mjs';
import { kind, text as written, inside } from '../src/drop.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';
import { OFFICES, draw } from './offices.mjs';
import { open, serve } from './chrome.mjs';
import { check } from './seal.mjs';

const DAYS = {
  uk: { sealed: '2026-12-29', rehearsal: '2026-12-25', from: (d) => `https://download.companieshouse.gov.uk/Accounts_Bulk_Data-${d}.zip` },
  us: { sealed: '2026-02-27', rehearsal: '2026-03-31', from: (d) => `https://www.sec.gov/Archives/edgar/daily-index/${d.slice(0, 4)}/QTR1/form.${d.replaceAll('-', '')}.idx` },
};
/** the paper each country prints on, in inches */
const PAPER = { uk: { paperWidth: 8.27, paperHeight: 11.69 }, us: { paperWidth: 8.5, paperHeight: 11 } };
/** files to an office, and series asked for and tried in each */
const EACH = 20, SERIES = 10;
const args = process.argv.slice(2), re = args.indexOf('--rehearse'), rehearse = re >= 0 ? args.splice(re, 2)[1] : null, [part, id, ...more] = args, out = rehearse || 'data/run-6';
const agent = { 'User-Agent': 'Mozilla/5.0 (compatible; data-fetch)' }, wait = (ms) => new Promise((f) => setTimeout(f, ms)), sha = (b) => createHash('sha256').update(b).digest('hex');
if (!rehearse && part !== 'slice') {
  const why = check(6) || (execFileSync('git', ['status', '--porcelain', '--', 'SEAL-6.json'], { encoding: 'utf8' }).trim() ? 'SEAL-6.json is not committed' : null);
  if (why) { console.error(`refused: ${why}`); process.exit(1); }
}
const get = async (url, signal) => { for (let n = 1; ; n++) { const r = await fetch(url, { headers: agent, signal }).catch((e) => ({ status: String(e.message) })); if (r.status === 200) return r; if (n === 5) throw new Error(`${url} answered ${r.status}`); await wait(n * 5000); } };

// ── the accounts ────────────────────────────────────────────────────────────────────────────────────────────────────
/** what was made of one filing, as counts. A part of a company can be named in words, and those stay out of the record */
function counted(r, name) {
  const c = { two: 0, any: 0, read: 0, apart: 0, kinds: Object.fromEntries(Object.keys(NAMES).map((k) => [k, { right: 0, tag: 0, other: 0, unjudged: 0, there: 0, found: 0 }])), wrong: [], missed: {} };
  if (!r || r.lines === null) return { ...c, apart: 1 };
  if (r.years.length === 2) c.two++;
  if (r.lines.length > 0) c.any++;
  if (r.years.length === 2 && r.lines.length > 0) c.read++;
  for (const l of r.lines) { const k = c.kinds[l.what]; k[l.verdict]++; if (l.verdict === 'right' && l.by === 'its own tag') k.tag++; if (l.verdict === 'other') c.wrong.push({ filing: name, what: l.what, label: l.label, by: l.by, tags: l.tags.map((t) => t.replace(/\[[^\]]*[^\w\]-][^\]]*\]/g, '[a part]')) }); }
  for (const [what, ok] of Object.entries(r.there)) { c.kinds[what].there++; if (ok) c.kinds[what].found++; else (c.missed[what] ||= []).push(name); }
  return c;
}
const short = (c) => ({ ...c, wrong: c.wrong.length, missed: 0 });

/** one filing, from its web page and its print: by the reader on trial, and by the one the fifth run sealed */
function read(text, bytes, name, every) {
  const told = {}, own = { rows: reader.rows, items: (pages) => pages, evidence: (pages) => Object.assign(told, whose.read(pages)) }, web = judge(text, own, every), doc = extract(bytes), pages = doc.ok ? doc.pages : [], print = printed.whole(pages);
  const line = (l) => ({ ...l, row: print.page.findIndex((p, k) => p === l.page && print.row[k] === l.row) + 1 }), now = whose.taken(pages), lines = now.lines.map(line);
  return { filings: 1, sheets: pages.length, unread: doc.ok && pages.every((p) => p.state === 'text' || p.state === 'empty') ? [] : [name], cut: printed.sound(pages).some((p) => p.state === 'cut off') ? [name] : [], broken: now.broken === null ? [] : [name],
    ...counted(onpaper(text, whose.tidy(pages).lines, lines, reader, every), name), first: short(counted(onpaper(text, print.lines, printed.taken(pages).lines.map(line), reader, every), name)),
    web: { ...counted(web, name), broken: told.broken ? [name] : [], first: short(counted(judge(text, reader, every), name)) }, alike: alike((web && web.lines) || [], lines) };
}
async function filings(register, k, n) {
  const t0 = Date.now(), day = DAYS[register][rehearse ? 'rehearsal' : 'sealed'], address = DAYS[register].from(day), folder = join(tmpdir(), `alpha-sieve-${register}-${day}`), known = { register, day, address }; let none = [], pages = 0;
  rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true });
  if (register === 'uk') {
    const hash = createHash('sha256'), zip = `${folder}.zip`, to = createWriteStream(zip), r = await get(address); let bytes = 0;
    for await (const chunk of r.body) { hash.update(chunk); bytes += chunk.length; if (!to.write(chunk)) await new Promise((f) => to.once('drain', f)); }
    await new Promise((f) => to.end(f));
    Object.assign(known, { bytes, sha256: hash.digest('hex') }); execFileSync('unzip', ['-q', '-o', zip, '-d', folder], { maxBuffer: 1 << 28 }); rmSync(zip);
    // a set of accounts filed as data alone has no page to print
    const all = readdirSync(folder), shown = all.filter((f) => /\.x?html?$/i.test(f)).sort(), mine = shown.filter((_, i) => i % n === k); known.listed = all.length; known.shown = shown.length; pages = mine.length;
    for (const f of all) if (!mine.includes(f)) rmSync(join(folder, f), { recursive: true });
    for (const f of mine) if (!f.endsWith('.html')) renameSync(join(folder, f), join(folder, f.replace(/\.\w+$/, '.html')));
  } else {
    // a report filed for several companies at once is listed once for each: it is one report
    const index = Buffer.from(await (await get(address)).arrayBuffer()), list = [...new Map(index.toString('latin1').split('\n').filter((l) => /^10-K {2}/.test(l)).map((l) => /(edgar\/data\/\d+\/([\d-]+)\.txt)/.exec(l)).map((m) => [m[2], m[1]])).entries()].sort();
    const sent = async (path) => {
      const stop = new AbortController(), r = await get(`https://www.sec.gov/Archives/${path}`, stop.signal), text = new TextDecoder('latin1'), parts = []; let tail = '', end = false;
      for await (const chunk of r.body) { const t = text.decode(chunk, { stream: true }); parts.push(t); if ((tail + t).includes('</DOCUMENT>')) { end = true; break; } tail = t.slice(-20); }
      stop.abort(); if (!end) throw new Error(`${path} broke off`);
      return parts.join('');
    };
    for (const [name, path] of list.filter((_, i) => i % n === k)) {
      let all = null; for (let i = 1; all === null; i++) all = await sent(path).catch(async (e) => { if (i === 5) throw e; await wait(i * 5000); return null; });
      const doc = all.slice(all.indexOf('<DOCUMENT>'), all.indexOf('</DOCUMENT>')), page = /<TYPE>10-K\s/.test(doc) && /<FILENAME>\S+\.html?\s/i.test(doc);     // the report itself comes first in the file it was sent in
      if (page) { pages++; writeFileSync(join(folder, `${name}.html`), Buffer.from(doc.slice(doc.indexOf('<TEXT>') + 6), 'latin1')); } else none.push(name);
      await wait(250);
    }
    Object.assign(known, { bytes: index.length, sha256: sha(index), listed: list.length });
  }
  console.log(`${register}, part ${k + 1} of ${n}: ${pages} filings to print, ${Math.round((Date.now() - t0) / 1000)} s`);
  const hands = Math.min(availableParallelism(), 4), slices = await Promise.all(Array.from({ length: hands }, (_, h) => new Promise((ok, no) => {
    const p = spawn(process.execPath, ['--max-old-space-size=3000', process.argv[1], 'slice', `${register}=${folder}`, String(h), String(hands)], { stdio: ['ignore', 'pipe', 'inherit'] }), told = [];
    p.stdout.on('data', (b) => told.push(b)); p.on('close', (code) => (code === 0 ? ok(JSON.parse(Buffer.concat(told).toString('utf8'))) : no(new Error(`slice ${h} ended with ${code}`))));
  })));
  const unprinted = slices.flatMap((s) => s.unprinted), counts = added(slices.map((s) => s.counts).filter(Boolean));
  if (counts.filings + unprinted.length !== pages) throw new Error(`${pages} filings, ${counts.filings} read and ${unprinted.length} that would not print`);
  rmSync(folder, { recursive: true });
  return { known, counts: { pages, none, unprinted, ...counts } };
}
/** one of several at work on one folder: every n-th filing from the k-th, each printed by a Chrome that can reach nothing else */
async function slice(register, folder, k, n) {
  const files = readdirSync(folder).sort().filter((_, i) => i % n === k), counts = [], unprinted = [], server = await serve(folder), chrome = await open('print', { args: ['--disable-gpu', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
  const print = async (f) => {
    const p = await chrome.page('about:blank');
    try {
      await p.send('Emulation.setScriptExecutionDisabled', { value: true }); await p.send('Page.navigate', { url: `${server.url}/${encodeURIComponent(f)}` });
      for (const end = Date.now() + 180000; !(await p.eval('location.href !== "about:blank" && document.readyState === "complete"').catch(() => false));) { if (Date.now() > end) throw new Error('it never finished loading'); await wait(25); }
      return Buffer.from((await p.send('Page.printToPDF', { preferCSSPageSize: true, ...PAPER[register] })).data, 'base64');
    } finally { await p.close().catch(() => {}); }
  };
  for (const f of files) {
    const name = f.replace(/\.[a-z]+$/i, ''), bytes = await print(f).catch(() => print(f)).catch((e) => { console.error(`${name}: ${e.message}`); return null; });
    if (bytes === null) { unprinted.push(name); continue; }
    counts.push(read(readFileSync(join(folder, f), 'utf8'), bytes, name, register === 'us')); if (counts.length === 200) counts.splice(0, 200, added(counts));
  }
  await chrome.close(); server.close();
  return { counts: counts.length ? added(counts) : null, unprinted };
}

// ── the files of numbers ────────────────────────────────────────────────────────────────────────────────────────────
const SEED = () => (rehearse ? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() : sha(readFileSync('SEAL-6.json')));
/** the files of one office: each opened as the page opens it, out of its zip where it comes in one, every table in there a file, and read by both readers of tables */
async function numbers(office) {
  const seed = SEED(), t0 = Date.now(), { listed, files, passed } = await draw(office, seed, EACH), done = [];
  for (const f of files) {
    const truth = key(f.kind, f.feed), bytes = new Uint8Array(f.raw), z = kind(bytes)?.kind === 'zip' ? await inside(bytes) : { ok: true, files: [{ name: `${office}.csv`, bytes }] }, tables = z.ok ? z.files.map((t) => ({ name: t.name, text: written(t.bytes) })).sort((a, b) => (a.name < b.name ? -1 : 1)) : [];
    const blind = (list, n) => list.map((x, i) => [sha(`${seed}|${f.id}|${i}`), x]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, n).map((x) => x[1]), by = (open) => judged(open, tables, truth, blind, SERIES);
    const { first, asked, found, tried, true: right } = by(plain); done.push({ office, id: f.id, url: f.url, bytes: f.raw.length, sha256: sha(f.raw), ...by(laid), ...(z.ok ? {} : { why: z.why }), was: { first, asked, found, tried, true: right } });
  }
  console.log(`${office}: ${done.length} files of ${listed} entries, ${JSON.stringify(passed)}, ${Math.round((Date.now() - t0) / 1000)} s`);
  return { seed, office, listed, passed, files: done };
}

const say = (file, made) => { mkdirSync(out, { recursive: true }); writeFileSync(`${out}/${file}.json`, JSON.stringify(made, null, 1) + '\n'); };
if (part === 'slice') {
  const [register, folder] = id.split('='); process.stdout.write(JSON.stringify(await slice(register, folder, ...more.map(Number))));
} else if (part === 'part') {
  const [k, n] = more.map(Number), names = Object.keys(OFFICES('', EACH)); if (id === 'office' && n !== names.length) throw new Error(`there are ${names.length} offices, not ${n}`);
  say(`${id}-${k}`, id === 'office' ? await numbers(names[k]) : await filings(id, k, n));
} else if (part === 'merge') {
  const parts = (name) => readdirSync(out).filter((f) => new RegExp(`^${name}-\\d+\\.json$`).test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map((f) => JSON.parse(readFileSync(`${out}/${f}`, 'utf8')));
  const register = (name) => {
    const all = parts(name), known = JSON.stringify(all[0].known); if (all.some((p) => JSON.stringify(p.known) !== known)) throw new Error(`${name}: its parts were not made from the same day`);
    const sum = added(all.map((p) => p.counts)); for (const r of [sum, sum.web]) { r.wrong.sort((a, b) => (a.filing + a.what < b.filing + b.what ? -1 : 1)); for (const l of [r.broken, ...Object.values(r.missed)]) l.sort(); } for (const l of [sum.none, sum.unprinted, sum.unread, sum.cut]) l.sort();
    return { ...all[0].known, ...sum };
  };
  const uk = register('uk'), us = register('us'), drawn = parts('office'), files = drawn.flatMap((d) => d.files), seeds = [...new Set(drawn.map((d) => d.seed))]; if (seeds.length !== 1 || (!rehearse && seeds[0] !== SEED())) throw new Error('the files were not all drawn by the one seed');
  const offices = { seed: seeds[0], each: EACH, series: SERIES, drawn: drawn.map(({ office, listed, passed }) => ({ office, called: OFFICES('', EACH)[office].called, listed, passed })), files }, table = rulings6({ uk, us, files });
  writeFileSync(rehearse ? `${out}/run.json` : 'data/run-6.json', JSON.stringify({ v: 'alpha-sieve-run/6', rehearsal: Boolean(rehearse), seal: rehearse ? null : sha(readFileSync('SEAL-6.json')), shares: { ...SHARES, files: SHARE, least: FILES }, uk, us, offices, rulings: table }, null, 1) + '\n');
  for (const r of table) console.log(String(r.id).padStart(2), r.says.padEnd(120), `predicted ${r.predicted}`.padEnd(14), r.verdict.padEnd(8), `${r.count} of ${r.of} (needs ${r.need})`, JSON.stringify(r.detail));
  const of = (r) => Object.values(r.kinds).reduce((s, k) => ({ right: s.right + k.right, judged: s.judged + k.right + k.other, found: s.found + k.found, there: s.there + k.there }), { right: 0, judged: 0, found: 0, there: 0 }), share = (a, b) => `${a} of ${b}${b ? `, ${((100 * a) / b).toFixed(2)}%` : ''}`;
  for (const r of [uk, us]) {
    console.log(`\n${r.register} ${r.day}: ${r.filings} filings on ${r.sheets} sheets, ${r.unprinted.length} that would not print, ${r.unread.length} with a sheet that could not be read, ${r.cut.length} with one that runs off the paper; ${r.two} with two years, ${r.broken.length} with a year of another length than the one before; ${r.alike.same} of the ${r.alike.of} lines read on the web page read on the print`);
    for (const [how, c] of [['on the web', r.web], ['on the web, before', r.web.first], ['on paper', r], ['on paper, before', r.first]]) { const s = of(c); console.log('  ', how.padEnd(18), `right ${share(s.right, s.judged)} · found ${share(s.found, s.there)} · a line in ${c.read} of ${c.two}`); }
    for (const [what, k] of Object.entries(r.kinds)) console.log('  ', what.padEnd(28), `right ${k.right}, other ${k.other}, no tag to judge by ${k.unjudged}; tagged for both years ${k.there}, found ${k.found}`);
  }
  console.log(); for (const [name, l] of [...drawn.map((d) => [d.office, d.files]), ['all', files]]) { const t = tally(l); console.log('  ', name.padEnd(11), `first series right ${t.first} of ${t.files} (before ${t.was.first}) · found ${t.found} of ${t.asked} (${t.was.found}) · offered and true ${t.true} of ${t.tried} (${t.was.true} of ${t.was.tried})`); }
  for (const f of files.filter((x) => !x.first || x.lost.length || x.false.length)) console.log('  ', f.office, f.url, f.why ?? '', '· lost', f.lost.length, f.lost.slice(0, 2).join(' / ').slice(0, 200), '· untrue', f.false.length, f.false.slice(0, 2).join(' / ').slice(0, 200));
} else { console.error('node scripts/run6.mjs part uk|us|office <k> <n> | merge  [--rehearse <folder>]'); process.exit(2); }
