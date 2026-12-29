#!/usr/bin/env node
// verify.mjs — checks an Alpha Sieve receipt on any machine with Node 18 or later. One file, no packages, no network.
//
//   node verify.mjs receipt.json                      the hashes, the signature, and every decision worked out again from
//                                                     the numbers the receipt carries
//   node verify.mjs receipt.json data.csv             all of that, then the whole reading again from the data itself
//   node verify.mjs receipt.json --signer <print>     and refuse a receipt signed by anyone else
//
//   node verify.mjs --read prices.csv accounts/       reads files and whole folders as the page does, with no browser: a signed
//                                                     receipt for each and one table of them all, in a new folder; a zip
//                                                     archive is read as the files it holds
//        --out <folder>                               its name (readings; a folder that is there already is never written in)
//        --key <file>                                 the signing key, made the first time (alpha-sieve.key)
//        --column <name>, --moves log|diff|asis       which column, and how its moves are taken, when it should not choose
//
// It takes a receipt from any round. It ends with 0 when the receipt is good, or when every file was read, and 1 when not. The
// kernels below are the page's own: only their import and export lines are rewritten, to fit in one file.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { basename, join } from 'node:path';
import { ofSeries, ofFiling, seal, signer as printOf } from '../src/receipt.mjs';
import { VERSION, second, sign } from '../src/receipt2.mjs';
import * as pulse from '../src/pulse.mjs';
import { strict } from '../src/strict.mjs';
import { open as plain } from '../src/open.mjs';
import { open as laid } from '../src/apart.mjs';
import { begin, sheet, end } from '../src/instrument.mjs';
import { start } from '../src/enough.mjs';
import { sized } from '../src/size.mjs';
import { kinds } from '../src/nulls.mjs';
import { scramble } from '../src/control.mjs';
import * as first from '../src/filing.mjs';
import * as accounts from '../src/accounts.mjs';
import { sound, taken } from '../src/printed.mjs';
import { kind, text, excel, word, inside } from '../src/drop.mjs';
import { folder } from '../src/export.mjs';
import { LOAD } from '../src/ladder.mjs';
import { RULES2 } from '../src/rules2.mjs';
import { load, written, filing, lines } from '../page/reading.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';
import { sha256, hex } from '../vendor/light/sha256.mjs';

const args = process.argv.slice(2), option = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
/** every scrambled copy of one kind of trial, on this one processor */
const copies = (job, many, draw) => Object.fromEntries(kinds(job.size).map((name) => { process.stdout.write(`  ${many} copies, ${name}        \r`); return [name, draw(name)]; }));
const trial = (job, P, rule) => ({ sheets: copies(job, rule.draws, (name) => sheet(job, name, 0, rule.draws, rule)), beats: P && copies(job, rule.beats, (name) => pulse.sheet(P, name, 0, rule.beats, rule)) });

/** one file as the page reads it on a laptop: { receipt } or { why } */
async function reading(name, bytes, seed, choice) {
  const k = kind(bytes) || { kind: null, why: 'this file could not be opened' }, file = { name, bytes: bytes.length, sha256: hex(sha256(bytes)) }, { cap, draws, beats } = LOAD.laptop, rule = { ...RULES2, cap, draws, beats };
  if (k.kind === null) return { why: k.why };
  if (k.kind === 'receipt' || k.kind === 'replay') return { why: 'this is a reading already: check it without --read' };
  const opened = k.kind === 'word' ? await word(bytes) : k.kind === 'excel' ? await excel(bytes) : { ok: true, text: k.kind === 'pdf' ? null : text(bytes) };
  if (!opened.ok) return { why: opened.why };
  if (k.kind !== 'table' && k.kind !== 'excel') return filing({ kind: k.kind, bytes, text: opened.text, pages: opened.pages, file, rule, seed });
  const s = load({ text: opened.text, name, choice, rule }); if (!s.ok) return { why: s.why };
  const job = start(s, rule), P = job.refused ? null : pulse.open(s, job, rule), { sheets, beats: rows } = job.refused ? {} : trial(job, P, rule);
  return { receipt: sign(seal(sized(written(file, s, job, job.refused ? null : end(job, sheets, rule), rows, P, rule), job)), seed) };
}
/** what is at a path: the file, or the files a zip archive there holds */
async function held(path) {
  const name = basename(path), bytes = new Uint8Array(readFileSync(path)), z = kind(bytes)?.kind === 'zip' ? await inside(bytes) : null;
  return z === null ? [{ name, bytes }] : z.ok ? z.files.map((f) => ({ ...f, from: `${name}, ` })) : [{ name, why: z.why }];
}
async function readAll() {
  args.splice(args.indexOf('--read'), 1);
  const [out, key, column, how] = ['--out', '--key', '--column', '--moves'].map(option), hold = key || 'alpha-sieve.key', no = (why) => { console.error(why); process.exit(2); };
  if (args.length === 0) no('node verify.mjs --read <file or folder> …  [--out <folder>] [--key <file>] [--column <name>] [--moves log|diff|asis]');
  if (how !== undefined && !['log', 'diff', 'asis'].includes(how)) no('--moves is log, diff or asis');
  const all = (path) => { if (!existsSync(path)) no(`${path} is not here`); return statSync(path).isDirectory() ? readdirSync(path).filter((f) => !/^(\.|desktop\.ini$|thumbs\.db$)/i.test(f)).sort().flatMap((f) => all(join(path, f))) : [path]; }, files = args.flatMap(all);
  if (!existsSync(hold)) { writeFileSync(hold, randomBytes(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 }); console.log(`A signing key was made: ${hold}. Whoever has it can sign as you.`); }
  const own = readFileSync(hold, 'utf8').trim(); if (!/^[0-9a-f]{64}$/.test(own)) no(`${hold} is not a signing key`);
  let to = out || 'readings'; if (out && existsSync(out)) no(`${out} is there already, and nothing in it will be written over`); for (let n = 2; existsSync(to); n++) to = `readings-${n}`;
  const seed = Uint8Array.from(own.match(/../g), (h) => parseInt(h, 16)), list = [];
  for (const [i, path] of files.entries()) for (const { name, bytes, why, from = '' } of await held(path)) {
    const t0 = Date.now(), got = why ? { why } : await reading(name, bytes, seed, column || how ? { column, how } : undefined).catch((e) => ({ why: String((e && e.message) || e) })), r = got.receipt;
    list.push({ name, ...got });
    console.log(`${i + 1} of ${files.length}  ${from}${name}: ${!r ? `not read, ${got.why}` : r.kind === 'filing' ? `${r.gate.last.verdict}, from ${r.lines.length} lines` : r.refused ? `refused, ${r.refused.why}` : `${r.gate.last.verdict}, ${r.forward.alive} of ${r.peaks.length} cycles live`}${' '.repeat(12)}${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  mkdirSync(join(to, 'receipts'), { recursive: true }); for (const f of folder(list)) writeFileSync(join(to, f.name), f.bytes);
  const signed = list.find((x) => x.receipt), bad = list.filter((x) => !x.receipt).length;
  console.log(`${list.length - bad} of ${list.length} read. ${join(to, 'summary.csv')} names every one${signed ? `, and each receipt is signed by ${printOf(signed.receipt)}` : ''}.`);
  process.exit(bad ? 1 : 0);
}
if (args.includes('--read')) await readAll();
const signer = option('--signer'), [paper, data] = args;
const say = (ok, name, more = '') => console.log(`${ok ? '  pass ' : '  FAIL '} ${name}${more ? `: ${more}` : ''}`);
const stop = (why) => { console.log(`\nREJECTED. ${why}`); process.exit(1); };
if (!paper) { console.log('node verify.mjs receipt.json [data file] [--signer <print>]\nnode verify.mjs --read <file or folder> …'); process.exit(2); }

const open = (path) => { try { return new Uint8Array(readFileSync(path)); } catch { return stop(`${path} could not be opened`); } };
const v = strict(text(open(paper)), signer ? { signer } : {}), { receipt } = v;
console.log(`${basename(paper)}: ${receipt && receipt.file ? receipt.file.name : 'no file named'}`);
for (const c of v.checks || []) say(c.ok, c.name, c.ok ? '' : c.why);
if (!v.valid) stop(v.why);
console.log(`  signed by ${v.signer}`);
const good = () => console.log(receipt.kind === 'series' && receipt.refused ? `\nVALID. The instrument refused: ${receipt.refused.word}.` : `\nVALID. The verdict is ${receipt.gate.last.verdict}.`);
if (!data) { good(); console.log('Give it the data file as well and it repeats the whole reading.'); process.exit(0); }

// the reading again, from the data, by the receipt's own rules
const mine = (b) => hex(sha256(b)) === receipt.file.sha256, given = open(data), z = kind(given)?.kind === 'zip' ? await inside(given) : { ok: false };      // the archive it came in will do
const bytes = (z.ok && z.files.find((f) => mine(f.bytes))?.bytes) || given, print = hex(sha256(bytes)), rule = receipt.rules || { least: receipt.refused.need / 2 };
say(print === receipt.file.sha256, 'the data file is the one that was read', print === receipt.file.sha256 ? '' : `its SHA-256 is ${print}`);
if (print !== receipt.file.sha256) stop('This is not the file the receipt was made from.');
// round two's receipt says when it moves as well, and since its sealed run how much of the promised size arrived; round one's has neither
const what = kind(bytes), two = receipt.v === VERSION, paper_ = two ? second : (body) => body;
const again = async () => {
  if (receipt.kind === 'filing') {
    const { broken: _, ...file } = receipt.file, { lineReader } = file, { rows, items, evidence } = lineReader > 1 ? accounts : { ...first, rows: first.html };                  // the line reader it was made with
    const doc = what.kind === 'pdf' ? extract(bytes).pages : what.kind === 'word' ? (await word(bytes)).pages : [{ n: 1, state: 'text', lines: rows(text(bytes)) }];
    if (lineReader > 3) { const { on, found, said } = lines(lineReader, doc); return seal(paper_(ofFiling({ ...file, ...said }, on, found, rule))); }
    return seal(paper_(lineReader === 3 ? ofFiling(receipt.file, sound(doc), taken(doc), rule) : ofFiling(receipt.file, doc, evidence(items(doc)), rule)));
  }
  const table = what.kind === 'excel' ? (await excel(bytes)).text : text(bytes);
  let s = (receipt.file.tableReader === 2 ? laid : plain)(table, receipt.file.name, { column: receipt.series.column, how: receipt.file.moves || receipt.series.moves });
  if (receipt.file.shuffled) s = { ...s, ...scramble(s, 'shuffle', receipt.file.shuffled, rule) };
  const job = (two ? start : begin)(s, rule);
  if (job.refused) return seal(paper_(ofSeries(receipt.file, s, job, null, rule)));
  const P = receipt.pulse ? pulse.open(s, job, rule) : null, { sheets, beats } = trial(job, P, rule);
  process.stdout.write(`${' '.repeat(60)}\r`);
  const body = paper_(ofSeries(receipt.file, s, job, end(job, sheets, rule), rule), P, P && pulse.close(P, beats, rule));
  return seal(receipt.size ? sized(body, job) : body);
};
const made = await again();
say(made.receiptHash === receipt.receiptHash, 'the whole reading, made again from the data, has the same hash', made.receiptHash === receipt.receiptHash ? made.receiptHash.slice(0, 16) : `${made.receiptHash.slice(0, 16)}, not ${receipt.receiptHash.slice(0, 16)}`);
if (made.receiptHash !== receipt.receiptHash) stop('The data does not give this reading.');
good();
