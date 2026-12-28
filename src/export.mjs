// export.mjs — everything on the screen as a file that belongs to whoever loaded the data. What is drawn and what is saved
// are the same rows, so nothing is shown that cannot leave with its owner.
//   curve(job)                     → [[period, earlier, later]]: the height above background at every period tried
//   path(series, job)              → [[move, value]]: the series through both windows, thinned to what a screen can show
//   csv(head, rows) · rows(text)   → rows as a CSV, and back
//   pack(receipt, curve, path)     → the replay: one LIGHT vault holding the signed receipt and the two drawings
//   reopen(bytes)                  → { receipt, curve, path } when the receipt verifies and the spectrum is the one its peaks
//                                    were measured on, or { why }
//   named(file, what)              → 'prices.receipt.json'
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { pack as vault, unpack } from '../vendor/light/vault.mjs';
import { level } from './spectrum.mjs';
import { verify } from './receipt.mjs';
import { sig } from './round.mjs';
import { calm } from './calm.mjs';

const TAU = 2 * Math.PI, SHOWN = 700;

export const curve = calm(({ first, sc, late }) => first.us.map((u, i) => [sig(TAU / u), sig(first.S[i] / level(first, u)), sig(structureW(late.x, sc.ws, u) / level(sc, u))]));

export const path = calm((series, job) => {
  const all = job.at.map((row, j) => [j, series.values[row]]), wide = Math.ceil(all.length / SHOWN), out = [];
  for (let a = 0; a < all.length; a += wide) {
    const some = all.slice(a, a + wide), low = some.reduce((p, q) => (q[1] < p[1] ? q : p)), high = some.reduce((p, q) => (q[1] > p[1] ? q : p));
    out.push(...[low, high].sort((p, q) => p[0] - q[0]).filter((p, i, two) => i === 0 || p !== two[0]));
  }
  return out;
});

export const csv = calm((head, list) => [head, ...list].map((r) => r.join(',')).join('\n') + '\n');
export const rows = calm((text) => text.trim().split('\n').slice(1).map((l) => l.split(',').map(Number)));

const te = new TextEncoder(), td = new TextDecoder();
const FILES = ['receipt.json', 'spectrum.csv', 'path.csv'];
export const pack = calm((receipt, spectrum, line) => {
  const parts = [JSON.stringify(receipt), csv(['period', 'earlier', 'later'], spectrum), csv(['move', 'value'], line)];
  const made = vault(FILES.map((p, i) => ({ path: p, bytes: te.encode(parts[i]) })));
  return made.ok ? made.bytes : null;
});

/** on(spectrum, peak) → beside the peak's own frequency the spectrum comes up to the height the receipt gives it */
const on = (spectrum, p) => { const u = (r) => TAU / r[0], step = u(spectrum[1]) - u(spectrum[0]); return spectrum.some((r) => Math.round((u(r) - p.u) / (2 * step)) === 0 && Math.round((4 * r[1]) / p.early) === 4); };

export const reopen = calm((bytes) => {
  const u = unpack(bytes);
  if (!u.ok) return { why: `this replay cannot be opened: ${u.why}` };
  if (u.entries.map((e) => e.path).join() !== FILES.join()) return { why: 'this is a LIGHT file, and not a replay from this instrument' };
  const [first, second, third] = u.entries.map((e) => td.decode(e.bytes)), receipt = JSON.parse(first), v = verify(receipt), spectrum = rows(second), line = rows(third);
  if (!v.valid) return { why: `the receipt inside it does not verify: ${v.why}` };
  return (receipt.peaks || []).every((p) => on(spectrum, p)) ? { receipt, curve: spectrum, path: line } : { why: 'the spectrum inside it is not the one its receipt was measured on' };
});

export const named = calm((file, what) => `${file.replace(/\.[^.]*$/, '').replace(/[^\w.-]+/g, '-') || 'series'}.${what}`);
