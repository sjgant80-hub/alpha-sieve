// reading.mjs — from a file to its receipt, one way for both of the things that read: the page's workers and the offline
// verifier's own --read. Nothing is decided here: it puts the kernels in their order.
//   load({ text, name, choice, noise, rule })                  → a table as a series, shuffled when noise is asked for
//   written(file, s, job, result, beats, P, rule)              → the body of its receipt, once its copies are in
//   filing({ kind, bytes, text, pages, file, rule, seed })     → { receipt } of a set of accounts, or { ok: false, why }
import { open } from '../src/open.mjs';
import { sure } from '../src/enough.mjs';
import { moves } from '../src/moves.mjs';
import { scramble } from '../src/control.mjs';
import { ofSeries, ofFiling, seal } from '../src/receipt.mjs';
import { second, sign } from '../src/receipt2.mjs';
import * as pulse from '../src/pulse.mjs';
import { rows, items, evidence } from '../src/accounts.mjs';
import { sound, taken } from '../src/printed.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';

/** read: what a receipt must say about the file so that it can be read again */
export const load = ({ text, name, choice, noise, rule }) => {
  const s = open(text, name, choice);
  if (!s || !s.ok) return { ok: false, why: s ? s.why : 'this file could not be read as a table' };
  const t = sure(s, rule), read = { ...(noise || (choice && choice.how) ? { moves: moves(t.values, t.how).how } : {}), ...(noise ? { shuffled: noise } : {}) };
  return { ...s, ...(noise ? scramble(t, 'shuffle', noise, rule) : {}), read };
};

export const written = (file, s, job, result, beats, P, rule) => second(ofSeries({ ...file, ...s.read }, s, job, result, rule), P, P ? pulse.close(P, beats, rule) : null);

/** lineReader says which line reader it was, so that a receipt made with an earlier one can still be repeated: 2 reads a web page and a Word file; 3 a PDF, whose names
 *  it puts back together first, and of which it leaves out a page that runs off the paper */
export const filing = ({ kind, bytes, text, pages, file, rule, seed }) => {
  const doc = kind === 'pdf' ? extract(bytes) : { ok: true, pages: pages || [{ n: 1, state: 'text', lines: rows(text) }] };
  if (!doc || !doc.ok) return { ok: false, why: `this PDF could not be read: ${doc ? doc.why : 'it is damaged'}` };
  const [lineReader, on, found] = kind === 'pdf' ? [3, sound(doc.pages), taken(doc.pages)] : [2, doc.pages, evidence(items(doc.pages))];
  return { receipt: sign(seal(second(ofFiling({ ...file, lineReader }, on, found, rule))), seed) };
};
