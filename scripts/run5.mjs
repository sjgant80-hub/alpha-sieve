// run5.mjs — the fifth sealed run: every set of accounts in one day's file from Companies House, and every annual report (form
// 10-K) filed with the SEC on one day, printed to PDF by Chrome, read off the paper as the page reads a PDF, and held against the
// tags their filers put on the web page each was printed from. It opens a sealed day only when SEAL-5.json is committed and
// every sealed file still has the bytes it froze.
//   node scripts/run5.mjs part uk|us <k> <n>   fetch that register's day; print, read and judge every n-th filing from the k-th
//   node scripts/run5.mjs merge                the record, and the six rulings worked out from it
//   --rehearse <folder>   the same on two other days, written to that folder: how this script was tried
// No filing goes into the record, nor any amount or person in one: how many, how they were judged, and the number under which
// anybody can look up each that went wrong.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, createWriteStream, renameSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import * as reader from '../src/accounts.mjs';
import { sound, whole, taken } from '../src/printed.mjs';
import { NAMES, judge } from '../src/tagged.mjs';
import { judged, alike } from '../src/onpaper.mjs';
import { added, SHARES } from '../src/rulings4.mjs';
import { rulings5, ALIKE } from '../src/rulings5.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';
import { open, serve } from './chrome.mjs';
import { check } from './seal.mjs';

const DAYS = {
  uk: { sealed: '2026-12-19', rehearsal: '2026-12-24', from: (d) => `https://download.companieshouse.gov.uk/Accounts_Bulk_Data-${d}.zip` },
  us: { sealed: '2026-02-25', rehearsal: '2026-02-19', from: (d) => `https://www.sec.gov/Archives/edgar/daily-index/${d.slice(0, 4)}/QTR1/form.${d.replaceAll('-', '')}.idx` },
};
/** the paper each country prints on, in inches */
const PAPER = { uk: { paperWidth: 8.27, paperHeight: 11.69 }, us: { paperWidth: 8.5, paperHeight: 11 } };
const args = process.argv.slice(2), re = args.indexOf('--rehearse'), rehearse = re >= 0 ? args.splice(re, 2)[1] : null, [part, id, ...more] = args, out = rehearse || 'data/run-5';
const agent = { 'User-Agent': 'Mozilla/5.0 (compatible; data-fetch)' }, wait = (ms) => new Promise((f) => setTimeout(f, ms)), sha = (b) => createHash('sha256').update(b).digest('hex');
if (!rehearse && part !== 'slice') {
  const why = check(5) || (execFileSync('git', ['status', '--porcelain', '--', 'SEAL-5.json'], { encoding: 'utf8' }).trim() ? 'SEAL-5.json is not committed' : null);
  if (why) { console.error(`refused: ${why}`); process.exit(1); }
}
const get = async (url, signal) => { for (let n = 1; ; n++) { const r = await fetch(url, { headers: agent, signal }).catch((e) => ({ status: String(e.message) })); if (r.status === 200) return r; if (n === 5) throw new Error(`${url} answered ${r.status}`); await wait(n * 5000); } };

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

/** one filing, from its web page and its print */
function read(text, bytes, name, every) {
  const web = judge(text, reader, every), told = (web && web.lines) || [], doc = extract(bytes), pages = doc.ok ? doc.pages : [], print = whole(pages), flat = pages.flatMap((p) => p.lines), from = new Map();
  for (let i = 0, n = 0; i < pages.length; n += pages[i].lines.length, i++) from.set(pages[i].n, n);
  // which line it is: among those the print was made into, and, for the reader as it was, among all that are on the print
  const now = taken(pages).lines.map((l) => ({ ...l, row: print.page.findIndex((p, k) => p === l.page && print.row[k] === l.row) + 1 })), was = reader.evidence(reader.items(pages)).lines.map((l) => ({ ...l, row: from.get(l.page) + l.row }));
  return { filings: 1, sheets: pages.length, unread: doc.ok && pages.every((p) => p.state === 'text' || p.state === 'empty') ? [] : [name], cut: sound(pages).some((p) => p.state === 'cut off') ? [name] : [], ...counted(judged(text, print.lines, now, reader, every), name),
    first: short(counted(judged(text, flat, was, reader, every), name)), web: short(counted(web, name)), alike: alike(told, now), unlike: told.filter((l) => alike([l], now).same === 0).map((l) => ({ filing: name, what: l.what, label: l.label })) };
}

if (part === 'slice') {
  // one of several at work on one folder: every n-th filing from the k-th, each printed by a Chrome that can reach nothing else
  const [k, n] = more.map(Number), [register, folder] = id.split('='), files = readdirSync(folder).sort().filter((_, i) => i % n === k), counts = [], unprinted = [];
  const server = await serve(folder), chrome = await open('print', { args: ['--disable-gpu', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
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
  process.stdout.write(JSON.stringify({ counts: counts.length ? added(counts) : null, unprinted }));
} else if (part === 'part') {
  const [k, n] = more.map(Number), t0 = Date.now(), day = DAYS[id][rehearse ? 'rehearsal' : 'sealed'], address = DAYS[id].from(day), folder = join(tmpdir(), `alpha-sieve-${id}-${day}`), known = { register: id, day, address }; let none = [], pages = 0;
  rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true });
  if (id === 'uk') {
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
  console.log(`${id}, part ${k + 1} of ${n}: ${pages} filings to print, ${Math.round((Date.now() - t0) / 1000)} s`);
  const hands = Math.min(availableParallelism(), 4), slices = await Promise.all(Array.from({ length: hands }, (_, h) => new Promise((ok, no) => {
    const p = spawn(process.execPath, ['--max-old-space-size=3000', process.argv[1], 'slice', `${id}=${folder}`, String(h), String(hands)], { stdio: ['ignore', 'pipe', 'inherit'] }), told = [];
    p.stdout.on('data', (b) => told.push(b)); p.on('close', (code) => (code === 0 ? ok(JSON.parse(Buffer.concat(told).toString('utf8'))) : no(new Error(`slice ${h} ended with ${code}`))));
  })));
  const unprinted = slices.flatMap((s) => s.unprinted), counts = added(slices.map((s) => s.counts).filter(Boolean));
  if (counts.filings + unprinted.length !== pages) throw new Error(`${pages} filings, ${counts.filings} read and ${unprinted.length} that would not print`);
  mkdirSync(out, { recursive: true }); writeFileSync(`${out}/${id}-${k}.json`, JSON.stringify({ known, counts: { pages, none, unprinted, ...counts } }, null, 1) + '\n'); rmSync(folder, { recursive: true });
  console.log(`${id}, part ${k + 1} of ${n}: written, ${Math.round((Date.now() - t0) / 1000)} s`);
} else if (part === 'merge') {
  const register = (name) => {
    const parts = readdirSync(out).filter((f) => new RegExp(`^${name}-\\d+\\.json$`).test(f)).sort().map((f) => JSON.parse(readFileSync(`${out}/${f}`, 'utf8'))), known = JSON.stringify(parts[0].known);
    if (parts.some((p) => JSON.stringify(p.known) !== known)) throw new Error(`${name}: its parts were not made from the same day`);
    const all = added(parts.map((p) => p.counts)); for (const l of [all.wrong, all.unlike]) l.sort((a, b) => (a.filing + a.what < b.filing + b.what ? -1 : 1)); for (const l of [all.none, all.unprinted, all.unread, all.cut, ...Object.values(all.missed)]) l.sort();
    return { ...parts[0].known, ...all };
  };
  const uk = register('uk'), us = register('us'), table = rulings5({ uk, us }), of = (r) => Object.values(r.kinds).reduce((s, k) => ({ right: s.right + k.right, judged: s.judged + k.right + k.other, found: s.found + k.found, there: s.there + k.there }), { right: 0, judged: 0, found: 0, there: 0 });
  writeFileSync(rehearse ? `${out}/run.json` : 'data/run-5.json', JSON.stringify({ v: 'alpha-sieve-run/5', rehearsal: Boolean(rehearse), seal: rehearse ? null : sha(readFileSync('SEAL-5.json')), shares: { ...SHARES, alike: ALIKE }, uk, us, rulings: table }, null, 1) + '\n');
  for (const r of table) console.log(String(r.id).padStart(2), r.says.padEnd(96), `predicted ${r.predicted}`.padEnd(14), r.verdict.padEnd(8), `${r.count} of ${r.of} (needs ${r.need})`, JSON.stringify(r.detail));
  for (const r of [uk, us]) {
    console.log(`\n${r.register} ${r.day}: ${r.filings} filings on ${r.sheets} sheets, ${r.unprinted.length} that would not print, ${r.unread.length} with a sheet that could not be read, ${r.cut.length} with one that runs off the paper; ${r.two} with two years, ${r.read} of them read, ${r.apart} that could not be lined up`);
    for (const [how, c] of [['on paper', r], ['on paper, before', r.first], ['on the web', r.web]]) { const s = of(c); console.log('  ', how.padEnd(18), `right ${s.right} of ${s.judged}, found ${s.found} of ${s.there}, a line in ${c.read} of ${c.two}`); }
    for (const [what, k] of Object.entries(r.kinds)) console.log('  ', what.padEnd(28), `right ${k.right}, other ${k.other}, no tag to judge by ${k.unjudged}; tagged for both years ${k.there}, found ${k.found}`);
  }
} else { console.error('node scripts/run5.mjs part uk|us <k> <n> | merge  [--rehearse <folder>]'); process.exit(2); }
