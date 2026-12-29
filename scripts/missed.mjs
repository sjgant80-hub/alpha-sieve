// missed.mjs — why the fourth sealed run found two kinds of British line less often than the rest: what is owed in all, and the
// profit. It takes the filings the run's record names out of that day's file, by their own bytes, and says where on the page
// the amounts stand that their filer tagged. Made after the run, from its record: it changes nothing in it.
//   node scripts/missed.mjs            → data/missed.json. Companies House keeps a day's file for about a week
//   node scripts/missed.mjs --check    every filing the record names is in it once, under one cause, and no other is
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { facts, years, NAMES } from '../src/tagged.mjs';
import { rows } from '../src/accounts.mjs';

const OUT = 'data/missed.json', KINDS = ['what is owed', 'what was left'], raw = readFileSync('data/run-4.json'), run = JSON.parse(raw).uk, of = createHash('sha256').update(raw).digest('hex');
const MARK = 7e8, amount = (s) => Number(String(s).replace(/[^\d.]/g, '')), near = (lines, i, n, test) => lines.slice(Math.max(0, i - n), i).some((l) => test.test(l));
const EARNED = /\bturnover\b|\brevenues?\b|\bcosts? of sales\b|\badministrative\b|\bgross profit\b|\bbefore tax(?:ation)?\b|\boperating (?:profit|loss|surplus|deficit)\b|\bother charges\b|\btax on\b/i;

/** cause(text, what) → where the amount stands that the filer tagged as this kind of line, for the newer year and the whole company */
export function cause(text, what) {
  const { marked, list } = facts(text), [now] = years(list), tagged = list.filter((f) => NAMES[what][0].includes(f.name) && f.end === now && f.members.length === 0 && f.shown !== ''), at = new Set(tagged.map((f) => f.at));
  const lines = rows(text), places = rows(marked).flatMap((l, i) => ([...l.matchAll(/\b7\d{8}\b/g)].some((m) => at.has(Number(m[0]) - MARK)) ? [i] : []));
  if (places.length === 0) return 'not printed as one figure';
  if (what === 'what is owed') {   // what is owned in all is what is owed in all and what is owned outright: a grand total stands on the page twice
    const x = amount(tagged[0].shown), twice = lines.filter((l) => l.split(/\s+/).some((w) => /\d/.test(w) && amount(w) === x)).length;
    return twice >= 2 && places.every((i) => !/[a-z]/i.test(lines[i])) ? 'on the balance sheet’s grand total, which has no name and counts the company’s own capital in' : 'elsewhere';
  }
  if (places.some((i) => near(lines, i, 25, /\b(?:un)?restricted\b/i))) return 'in a charity’s accounts, with a column for each fund';
  // the nearest such heading above the row, with nothing that is earned or spent between the two
  const under = (test, n) => places.every((i) => { for (let k = i - 1; k >= Math.max(0, i - n); k--) { if (test.test(lines[k])) return true; if (EARNED.test(lines[k]) && /\d{2,}/.test(lines[k])) return false; } return false; });
  return under(/\bchanges in (?:[a-z’']+ )?equity\b/i, 60) ? 'only in a statement of changes in equity' : under(/\breserves\b|\bretained earnings\b|\bprofit and loss account\b|\bshareholders?[’']* funds\b/i, 25) ? 'only in a note on reserves' : 'elsewhere';
}

if (process.argv[1] && process.argv[1].endsWith('missed.mjs')) {
  if (process.argv.includes('--check')) {
    const m = JSON.parse(readFileSync(OUT, 'utf8')), same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    const ok = m.record === of && KINDS.every((k) => same(Object.values(m.kinds[k]).flat(), run.missed[k]));
    console.log(ok ? `missed: every one of the ${KINDS.map((k) => run.missed[k].length).join(' and ')} filings the record names is there once, under its cause` : 'data/missed.json is not of this record'); process.exit(ok ? 0 : 1);
  }
  const part = async (from, to) => { for (let k = 1; ; k++) { const r = await fetch(run.address, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; data-fetch)', Range: `bytes=${from}-${to}` } }).catch((e) => ({ status: e.message })); if (r.status === 206) return Buffer.from(await r.arrayBuffer()); if (k === 5) throw new Error(`${run.address} answered ${r.status}`); await new Promise((f) => setTimeout(f, 1500 * k)); } };
  // the zip's own directory is its last few megabytes: from it, where each member stands
  const tail = await part(run.bytes - 9e6, run.bytes - 1), dir = new Map(); let e = tail.length - 22; while (tail.readUInt32LE(e) !== 0x06054b50) e--;
  let p = tail.readUInt32LE(e + 16) - (run.bytes - tail.length);
  for (let k = tail.readUInt16LE(e + 10); k > 0; k--) { const n = tail.readUInt16LE(p + 28); dir.set(tail.toString('utf8', p + 46, p + 46 + n).replace(/\.x?html?$/i, ''), { how: tail.readUInt16LE(p + 10), packed: tail.readUInt32LE(p + 20), at: tail.readUInt32LE(p + 42) }); p += 46 + n + tail.readUInt16LE(p + 30) + tail.readUInt16LE(p + 32); }
  const filing = async (id) => { const m = dir.get(id), b = await part(m.at, m.at + m.packed + 1000), s = 30 + b.readUInt16LE(26) + b.readUInt16LE(28), body = b.subarray(s, s + m.packed); return (m.how === 0 ? body : inflateRawSync(body)).toString('utf8'); };
  const kinds = {};
  for (const k of KINDS) { kinds[k] = {}; for (const id of run.missed[k]) { const why = cause(await filing(id), k); (kinds[k][why] ||= []).push(id); } kinds[k] = Object.fromEntries(Object.entries(kinds[k]).sort((a, b) => b[1].length - a[1].length)); }
  writeFileSync(OUT, `${JSON.stringify({ what: 'where on the page the amounts stand that the filer tagged and the fourth sealed run did not find, for the two kinds of British line it found least', day: run.day, record: of, kinds })}\n`);
  for (const k of KINDS) console.log(k, Object.fromEntries(Object.entries(kinds[k]).map(([why, l]) => [why, l.length])));
}
