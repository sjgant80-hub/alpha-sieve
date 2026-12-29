// run4.mjs — the fourth sealed run: every set of accounts in one day's file from Companies House, and every annual report
// (form 10-K) filed with the SEC on one day, read as the page reads them and held against the tags their filers put on them.
// It opens a sealed day only when SEAL-4.json is committed and every sealed file still has the bytes it froze.
//   node scripts/run4.mjs day uk|us       fetch that register's day, read all of it, write its part of the record
//   node scripts/run4.mjs merge           the record, and the five rulings worked out from it
//   --rehearse <folder>   the same on two other days, written to that folder: how this script was tried
// No filing goes into the record, nor any amount or person in one: how many, how they were judged, and the number under which
// anybody can look up each that went wrong.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, createWriteStream, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import * as first from '../src/filing.mjs';
import * as reader from '../src/accounts.mjs';
import { NAMES, judge } from '../src/tagged.mjs';
import { added, rulings4, SHARES } from '../src/rulings4.mjs';
import { check } from './seal.mjs';

const DAYS = {
  uk: { sealed: '2026-12-25', rehearsal: '2026-12-26', from: (d) => `https://download.companieshouse.gov.uk/Accounts_Bulk_Data-${d}.zip` },
  us: { sealed: '2026-02-26', rehearsal: '2026-02-19', from: (d) => `https://www.sec.gov/Archives/edgar/daily-index/${d.slice(0, 4)}/QTR1/form.${d.replaceAll('-', '')}.idx` },
};
const args = process.argv.slice(2), re = args.indexOf('--rehearse'), rehearse = re >= 0 ? args.splice(re, 2)[1] : null, [part, id, ...more] = args, out = rehearse || 'data/run-4';
const agent = { 'User-Agent': 'Mozilla/5.0 (compatible; data-fetch)' }, wait = (ms) => new Promise((f) => setTimeout(f, ms)), sha = (b) => createHash('sha256').update(b).digest('hex');
if (!rehearse && part !== 'slice') {
  const why = check(4) || (execFileSync('git', ['status', '--porcelain', '--', 'SEAL-4.json'], { encoding: 'utf8' }).trim() ? 'SEAL-4.json is not committed' : null);
  if (why) { console.error(`refused: ${why}`); process.exit(1); }
}
const get = async (url, signal) => { for (let n = 1; ; n++) { const r = await fetch(url, { headers: agent, signal }).catch((e) => ({ status: String(e.message) })); if (r.status === 200) return r; if (n === 5) throw new Error(`${url} answered ${r.status}`); await wait(n * 5000); } };

/** the first reader as the judge wants it: with the row each line stands on */
const old = {
  rows: first.html, items: (pages) => Object.assign(first.items(pages), { rows: pages[0].lines }),
  evidence: (list) => { const e = first.evidence(list), digits = (x) => String(Math.abs(x)); return { ...e, lines: e.lines.map((l) => ({ ...l, row: 1 + Math.max(0, list.rows.findIndex((r) => { const { label, list: own } = reader.figures(r.replace(/\s+/g, ' ').trim()), all = own.map((t) => t.replace(/[^\d.]/g, '')); return label.toLowerCase().includes(l.label.toLowerCase().split(' ')[0]) && all.includes(digits(l.now)) && all.includes(digits(l.before)); })) })) }; },
};
/** what one reader makes of one filing, as counts. A part of a company can be named in words, and those stay out of the record */
function counted(text, name, by, every) {
  const r = judge(text, by, every), c = { two: 0, any: 0, read: 0, apart: 0, kinds: Object.fromEntries(Object.keys(NAMES).map((k) => [k, { right: 0, tag: 0, other: 0, unjudged: 0, there: 0, found: 0 }])), wrong: [], missed: {} };
  if (!r || r.lines === null) return { ...c, apart: 1 };
  if (r.years.length === 2) c.two++;
  if (r.lines.length > 0) c.any++;
  if (r.years.length === 2 && r.lines.length > 0) c.read++;
  for (const l of r.lines) { const k = c.kinds[l.what]; k[l.verdict]++; if (l.verdict === 'right' && l.by === 'its own tag') k.tag++; if (l.verdict === 'other') c.wrong.push({ filing: name, what: l.what, label: l.label, tags: l.tags.map((t) => t.replace(/\[[^\]]*[^\w\]-][^\]]*\]/g, '[a part]')) }); }
  for (const [what, ok] of Object.entries(r.there)) { c.kinds[what].there++; if (ok) c.kinds[what].found++; else (c.missed[what] ||= []).push(name); }
  return c;
}

if (part === 'slice') {
  // one of several at work on one folder: every n-th filing from the k-th
  const [k, n, every] = more.map(Number), files = readdirSync(id).sort().filter((_, i) => i % n === k), counts = [];
  for (const f of files) { const text = readFileSync(join(id, f), 'utf8'), name = f.replace(/\.[a-z]+$/i, ''), now = counted(text, name, reader, every === 1), was = counted(text, name, old, every === 1); counts.push({ filings: 1, ...now, first: { ...was, wrong: was.wrong.length, missed: 0 } }); if (counts.length === 200) counts.splice(0, 200, added(counts)); }
  process.stdout.write(JSON.stringify(counts.length ? added(counts) : null));
} else if (part === 'day') {
  const t0 = Date.now(), day = DAYS[id][rehearse ? 'rehearsal' : 'sealed'], address = DAYS[id].from(day), folder = join(tmpdir(), `alpha-sieve-${id}-${day}`), known = { register: id, day, address };
  rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true });
  if (id === 'uk') {
    const hash = createHash('sha256'), zip = `${folder}.zip`, to = createWriteStream(zip), r = await get(address); let bytes = 0;
    for await (const chunk of r.body) { hash.update(chunk); bytes += chunk.length; if (!to.write(chunk)) await new Promise((f) => to.once('drain', f)); }
    await new Promise((f) => to.end(f));
    Object.assign(known, { bytes, sha256: hash.digest('hex') }); execFileSync('unzip', ['-q', '-o', zip, '-d', folder], { maxBuffer: 1 << 28 }); rmSync(zip);
    // a set of accounts filed as data alone has no page to read
    const all = readdirSync(folder), pages = all.filter((f) => /\.x?html?$/i.test(f)); for (const f of all) if (!pages.includes(f)) rmSync(join(folder, f), { recursive: true }); Object.assign(known, { listed: all.length, pages: pages.length });
  } else {
    // a report filed for several companies at once is listed once for each: it is one report
    const index = Buffer.from(await (await get(address)).arrayBuffer()), list = [...new Map(index.toString('latin1').split('\n').filter((l) => /^10-K {2}/.test(l)).map((l) => /(edgar\/data\/\d+\/([\d-]+)\.txt)/.exec(l)).map((m) => [m[2], m[1]])).entries()], none = [];
    const sent = async (path) => {
      const stop = new AbortController(), r = await get(`https://www.sec.gov/Archives/${path}`, stop.signal), text = new TextDecoder('latin1'), parts = []; let tail = '', whole = false;
      for await (const chunk of r.body) { const t = text.decode(chunk, { stream: true }); parts.push(t); if ((tail + t).includes('</DOCUMENT>')) { whole = true; break; } tail = t.slice(-20); }
      stop.abort(); if (!whole) throw new Error(`${path} broke off`);
      return parts.join('');
    };
    for (const [name, path] of list) {
      let all = null; for (let n = 1; all === null; n++) all = await sent(path).catch(async (e) => { if (n === 5) throw e; await wait(n * 5000); return null; });
      const doc = all.slice(all.indexOf('<DOCUMENT>'), all.indexOf('</DOCUMENT>')), page = /<TYPE>10-K\s/.test(doc) && /<FILENAME>\S+\.html?\s/i.test(doc);     // the report itself comes first in the file it was sent in
      if (page) writeFileSync(join(folder, `${name}.htm`), Buffer.from(doc.slice(doc.indexOf('<TEXT>') + 6), 'latin1')); else none.push(name);
      await wait(250);
    }
    Object.assign(known, { bytes: index.length, sha256: sha(index), listed: list.length, pages: list.length - none.length, none });
  }
  console.log(`${id}: ${known.pages} filings to read, ${Math.round((Date.now() - t0) / 1000)} s`);
  const n = availableParallelism(), slices = await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => {
    const p = spawn(process.execPath, ['--max-old-space-size=3000', process.argv[1], 'slice', folder, String(k), String(n), id === 'us' ? '1' : '0'], { stdio: ['ignore', 'pipe', 'inherit'] }), said = [];
    p.stdout.on('data', (b) => said.push(b)); p.on('close', (code) => (code === 0 ? ok(JSON.parse(Buffer.concat(said).toString('utf8'))) : no(new Error(`slice ${k} ended with ${code}`))));
  })));
  const whole = added(slices.filter((s) => s !== null)); whole.wrong.sort((a, b) => (a.filing + a.what < b.filing + b.what ? -1 : 1)); for (const l of Object.values(whole.missed)) l.sort();
  mkdirSync(out, { recursive: true }); writeFileSync(`${out}/${id}.json`, JSON.stringify({ ...known, ...whole }, null, 1) + '\n'); rmSync(folder, { recursive: true });
  if (whole.filings !== known.pages) throw new Error(`${known.pages} filings, ${whole.filings} read`);
  console.log(`${id}: written, ${Math.round((Date.now() - t0) / 1000)} s`);
} else if (part === 'merge') {
  const [uk, us] = ['uk', 'us'].map((k) => JSON.parse(readFileSync(`${out}/${k}.json`, 'utf8'))), table = rulings4({ uk, us });
  writeFileSync(rehearse ? `${out}/run.json` : 'data/run-4.json', JSON.stringify({ v: 'alpha-sieve-run/4', rehearsal: Boolean(rehearse), seal: rehearse ? null : sha(readFileSync('SEAL-4.json')), shares: SHARES, uk, us, rulings: table }, null, 1) + '\n');
  for (const r of table) console.log(String(r.id).padStart(2), r.says.padEnd(84), `predicted ${r.predicted}`.padEnd(14), r.verdict.padEnd(8), `${r.count} of ${r.of} (needs ${r.need})`, JSON.stringify(r.detail));
  for (const r of [uk, us]) { console.log(`\n${r.register} ${r.day}: ${r.filings} filings, ${r.two} with two years, ${r.read} of them read, ${r.apart} that could not be lined up`); for (const [what, k] of Object.entries(r.kinds)) console.log('  ', what.padEnd(28), `right ${k.right}, other ${k.other}, no tag to judge by ${k.unjudged}; tagged for both years ${k.there}, found ${k.found}`); }
} else { console.error('node scripts/run4.mjs day uk|us | merge  [--rehearse <folder>]'); process.exit(2); }
