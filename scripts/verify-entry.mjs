#!/usr/bin/env node
// verify.mjs — checks an Alpha Sieve receipt on any machine with Node 18 or later. One file, no packages, no network.
//
//   node verify.mjs receipt.json                      the hashes, the signature, and every decision worked out again from
//                                                     the numbers the receipt carries
//   node verify.mjs receipt.json data.csv             all of that, then the whole reading again from the data itself
//   node verify.mjs receipt.json --signer <print>     and refuse a receipt signed by anyone else
//
// It takes a receipt from any round. It ends with 0 when the receipt is good and 1 when it is not. The kernels below are the
// page's own: only their import and export lines are rewritten, to fit in one file.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { ofSeries, ofFiling, seal } from '../src/receipt.mjs';
import { VERSION, second } from '../src/receipt2.mjs';
import * as pulse from '../src/pulse.mjs';
import { strict } from '../src/strict.mjs';
import { open as series } from '../src/open.mjs';
import { begin, sheet, end } from '../src/instrument.mjs';
import { start } from '../src/enough.mjs';
import { sized } from '../src/size.mjs';
import { kinds } from '../src/nulls.mjs';
import { scramble } from '../src/control.mjs';
import { items, evidence, html } from '../src/filing.mjs';
import { kind, text, excel, word } from '../src/drop.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';
import { sha256, hex } from '../vendor/light/sha256.mjs';

const args = process.argv.slice(2), at = args.indexOf('--signer'), signer = at >= 0 ? args.splice(at, 2)[1] : undefined, [paper, data] = args;
const say = (ok, name, more = '') => console.log(`${ok ? '  pass ' : '  FAIL '} ${name}${more ? `: ${more}` : ''}`);
const stop = (why) => { console.log(`\nREJECTED. ${why}`); process.exit(1); };
if (!paper) { console.log('node verify.mjs receipt.json [data file] [--signer <print>]'); process.exit(2); }

const open = (path) => { try { return new Uint8Array(readFileSync(path)); } catch { return stop(`${path} could not be opened`); } };
const v = strict(text(open(paper)), signer ? { signer } : {}), { receipt } = v;
console.log(`${basename(paper)}: ${receipt && receipt.file ? receipt.file.name : 'no file named'}`);
for (const c of v.checks || []) say(c.ok, c.name, c.ok ? '' : c.why);
if (!v.valid) stop(v.why);
console.log(`  signed by ${v.signer}`);
const good = () => console.log(receipt.kind === 'series' && receipt.refused ? `\nVALID. The instrument refused: ${receipt.refused.word}.` : `\nVALID. The verdict is ${receipt.gate.last.verdict}.`);
if (!data) { good(); console.log('Give it the data file as well and it repeats the whole reading.'); process.exit(0); }

// the reading again, from the data, by the receipt's own rules
const bytes = open(data), print = hex(sha256(bytes)), rule = receipt.rules || { least: receipt.refused.need / 2 };
say(print === receipt.file.sha256, 'the data file is the one that was read', print === receipt.file.sha256 ? '' : `its SHA-256 is ${print}`);
if (print !== receipt.file.sha256) stop('This is not the file the receipt was made from.');
// round two's receipt says when it moves as well, and since its sealed run how much of the promised size arrived; round one's has neither
const what = kind(bytes), two = receipt.v === VERSION, paper_ = two ? second : (body) => body;
const again = async () => {
  if (receipt.kind === 'filing') {
    const doc = what.kind === 'pdf' ? extract(bytes).pages : what.kind === 'word' ? (await word(bytes)).pages : [{ n: 1, state: 'text', lines: html(text(bytes)) }];
    return seal(paper_(ofFiling(receipt.file, doc, evidence(items(doc)), rule)));
  }
  const table = what.kind === 'excel' ? (await excel(bytes)).text : text(bytes);
  let s = series(table, receipt.file.name, { column: receipt.series.column, how: receipt.file.moves || receipt.series.moves });
  if (receipt.file.shuffled) s = { ...s, ...scramble(s, 'shuffle', receipt.file.shuffled, rule) };
  const job = (two ? start : begin)(s, rule);
  if (job.refused) return seal(paper_(ofSeries(receipt.file, s, job, null, rule)));
  const P = receipt.pulse ? pulse.open(s, job, rule) : null, copies = (many, draw) => Object.fromEntries(kinds(job.size).map((name) => { process.stdout.write(`  reading again: ${many} copies, ${name}        \r`); return [name, draw(name)]; }));
  const sheets = copies(rule.draws, (name) => sheet(job, name, 0, rule.draws, rule)), beats = P && copies(rule.beats, (name) => pulse.sheet(P, name, 0, rule.beats, rule));
  process.stdout.write(`${' '.repeat(60)}\r`);
  const body = paper_(ofSeries(receipt.file, s, job, end(job, sheets, rule), rule), P, P && pulse.close(P, beats, rule));
  return seal(receipt.size ? sized(body, job) : body);
};
const made = await again();
say(made.receiptHash === receipt.receiptHash, 'the whole reading, made again from the data, has the same hash', made.receiptHash === receipt.receiptHash ? made.receiptHash.slice(0, 16) : `${made.receiptHash.slice(0, 16)}, not ${receipt.receiptHash.slice(0, 16)}`);
if (made.receiptHash !== receipt.receiptHash) stop('The data does not give this reading.');
good();
