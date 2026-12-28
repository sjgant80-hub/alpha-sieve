// worker.mjs — the heavy half of a reading, off the page's own thread. Every worker holds the same gated kernels the sealed
// run used; the page shares the scrambled copies out between them and any one of them can finish the reading.
//   { id, ask, … } in, { id, … } out. An ask that cannot be answered comes back as { id, why }.
import { series } from '../src/series.mjs';
import { begin, aim, sheet, end } from '../src/instrument.mjs';
import { moves } from '../src/moves.mjs';
import { wall } from '../src/wall.mjs';
import { scan, peaks } from '../src/spectrum.mjs';
import { scramble } from '../src/control.mjs';
import { ofSeries, ofFiling, seal, sign } from '../src/receipt.mjs';
import { strict } from '../src/strict.mjs';
import { curve, path, pack, reopen } from '../src/export.mjs';
import { items, evidence, html } from '../src/filing.mjs';
import { extract } from '../vendor/docdec/pdftext.mjs';

const kept = new Map();
let opened = null;                                                          // the last reading with its dial set by the trial: a held one starts from it
const hold = (key, value) => { kept.set(key, value); for (const k of [...kept.keys()].slice(0, -3)) if (k !== opened) kept.delete(k); };
/** a table as a series, shuffled when noise is asked for. file: what a receipt must say about it so that it can be read again */
const load = ({ text, name, choice, noise, rule }) => {
  const s = series(text, name, choice);
  if (!s || !s.ok) return { ok: false, why: s ? s.why : 'this file could not be read as a table' };
  const read = { ...(noise || (choice && choice.how) ? { moves: moves(s.values, s.how).how } : {}), ...(noise ? { shuffled: noise } : {}) };
  return { ...s, ...(noise ? scramble(s, 'shuffle', noise, rule) : {}), read };
};

const ASKS = {
  here() { return {}; },                                                    // every kernel it needs has loaded
  // the series and its two windows, before anything is worked out: enough to draw with
  look(q) {
    const s = load(q);
    if (!s.ok) return s;
    const m = moves(s.values, s.how), w = wall(m.v.length, q.rule), at = w === null ? null : m.at.slice(w.validation[0]);
    return { series: { column: s.column, columns: s.columns, rows: s.rows, skipped: s.skipped, dates: s.dates, bar: s.bar, volume: Boolean(s.volume), how: m.how }, size: w === null ? 0 : w.size, moves: m.v.length, path: at === null ? null : path(s, { at }), from: at === null ? null : s.ms[at[0]], to: s.ms[s.ms.length - 1] };
  },
  // the dial turned on the earlier window, the periods found there and carried over the wall
  open(q) {
    const s = load(q);
    if (!s.ok) return s;
    const job = begin(s, q.rule);
    opened = q.key; hold(q.key, { series: s, job });
    return job.refused ? { series: s, job } : { series: s, job, curve: curve(job), path: path(s, job) };
  },
  // the same windows with the dial held by hand
  hold({ from, key, sigma, rule }) {
    const { series: s, job } = kept.get(from), first = scan(job.early.x, job.early.v, sigma, job.step, rule), held = { ...job, first, ...aim(job, sigma, peaks(first, rule), rule) };
    hold(key, { series: s, job: held });
    return { series: s, job: held, curve: curve(held), path: path(s, held) };
  },
  keep({ key, series: s, job }) { hold(key, { series: s, job }); return {}; },
  sheet({ key, name, from, to, rule }) { return { name, from, rows: sheet(kept.get(key).job, name, from, to, rule) }; },
  close({ key, sheets, file, rule, seed, held }) {
    const { series: s, job } = kept.get(key), result = job.refused ? null : end(job, sheets, rule), body = ofSeries({ ...file, ...s.read }, s, held ? { ...job, dial: { ...job.dial, sigma: held } } : job, result, rule);
    return { receipt: held ? body : sign(seal(body), seed) };
  },
  filing({ kind, bytes, text, pages, file, rule, seed }) {
    const doc = kind === 'pdf' ? extract(bytes) : { ok: true, pages: pages || [{ n: 1, state: 'text', lines: html(text) }] };
    if (!doc || !doc.ok) return { ok: false, why: `this PDF could not be read: ${doc ? doc.why : 'it is damaged'}` };
    return { receipt: sign(seal(ofFiling(file, doc.pages, evidence(items(doc.pages)), rule)), seed) };
  },
  check({ text }) { return { verdict: strict(text) }; },
  pack({ receipt, curve: c, path: p }) { return { bytes: pack(receipt, c, p) }; },
  reopen({ bytes }) { return reopen(bytes) || { why: 'this replay cannot be opened' }; },
};

onmessage = ({ data }) => {
  let answer;
  try { answer = ASKS[data.ask](data) || { why: 'nothing came back' }; } catch (e) { answer = { ok: false, why: String((e && e.message) || e) }; }
  postMessage({ id: data.id, ...answer });
};
