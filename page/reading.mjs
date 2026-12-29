// reading.mjs — from a file to its receipt, one way for both of the things that read: the page's workers and the offline
// verifier's own --read. Nothing is decided here: it puts the kernels in their order.
//   load({ text, name, choice, noise, rule })                  → a table as a series, shuffled when noise is asked for
//   written(file, s, job, result, beats, P, rule)              → the body of its receipt, once its copies are in
//   lines(lineReader, pages)                                   → { on, found, said } of a set of accounts, as line reader 4 or 5 has them
//   filing({ kind, bytes, text, pages, file, rule, seed })     → { receipt } of a set of accounts, or { ok: false, why }
import { open } from '../src/apart.mjs';
import { sure } from '../src/enough.mjs';
import { moves } from '../src/moves.mjs';
import { scramble } from '../src/control.mjs';
import { ofSeries, ofFiling, seal } from '../src/receipt.mjs';
import { second, sign } from '../src/receipt2.mjs';
import * as pulse from '../src/pulse.mjs';
import { rows } from '../src/accounts.mjs';
import { sound } from '../src/printed.mjs';
import * as whose from '../src/whose.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';

/** read: what a receipt must say about the file so that it can be read again. tableReader 2 is apart.mjs, for a file that did not stand right as it was */
export const load = ({ text, name, choice, noise, rule }) => {
  const s = open(text, name, choice);
  if (!s || !s.ok) return { ok: false, why: s ? s.why : 'this file could not be read as a table' };
  const t = sure(s, rule), read = { ...(s.laid ? { tableReader: 2 } : {}), ...(noise || (choice && choice.how) ? { moves: moves(t.values, t.how).how } : {}), ...(noise ? { shuffled: noise } : {}) };
  return { ...s, ...(noise ? scramble(t, 'shuffle', noise, rule) : {}), read };
};

export const written = (file, s, job, result, beats, P, rule) => second(ofSeries({ ...file, ...s.read }, s, job, result, rule), P, P ? pulse.close(P, beats, rule) : null);

/** lineReader says which line reader it was, so that a receipt made with an earlier one can still be repeated: 4 reads a web page and a Word file; 5 a PDF, whose names
 *  it puts back together first, and of which it leaves out a page that runs off the paper. Both read the company's own statements and no others, and a year of another
 *  length than the one before it is named and not compared: that goes into the receipt beside the file */
export const lines = (lineReader, pages) => {
  const { broken, ...found } = lineReader === 5 ? whose.taken(pages) : whose.read(pages);
  return { on: lineReader === 5 ? sound(pages) : pages, found, said: broken === null ? {} : { broken } };
};
export const filing = ({ kind, bytes, text, pages, file, rule, seed }) => {
  const doc = kind === 'pdf' ? extract(bytes) : { ok: true, pages: pages || [{ n: 1, state: 'text', lines: rows(text) }] };
  if (!doc || !doc.ok) return { ok: false, why: `this PDF could not be read: ${doc ? doc.why : 'it is damaged'}` };
  const lineReader = kind === 'pdf' ? 5 : 4, { on, found, said } = lines(lineReader, doc.pages);
  return { receipt: sign(seal(second(ofFiling({ ...file, lineReader, ...said }, on, found, rule))), seed) };
};
