// export.mjs — everything on the screen as a file that belongs to whoever loaded the data. What is drawn and what is saved
// are the same rows, so nothing is shown that cannot leave with its owner.
//   curve(job)                     → [[period, earlier, later]]: the height above background at every period tried
//   path(series, job)              → [[move, value]]: the series through both windows, thinned to what a screen can show
//   csv(head, rows) · rows(text)   → rows as a CSV, and back
//   pack(receipt, curve, path)     → the replay: one LIGHT vault holding the signed receipt and the two drawings
//   reopen(bytes)                  → { receipt, curve, path } when the receipt verifies and the spectrum is the one its peaks
//                                    were measured on, or { why }
//   named(file, what)              → 'prices.receipt.json'
//   folder([{ name, receipt, why }]) → the files dropped together, as files to save: every reading's receipt, and one table
//                                    of what was said of each of them, the ones that could not be read included
//   zip([{ name, bytes }])         → one zip any computer opens: every file whole, and the same bytes every time (the shape of
//                                    seed-laptop's own writer, on the crc32 pinned here)
import { structureW } from '../vendor/fifth-number/src/primecut.mjs';
import { pack as vault, unpack } from '../vendor/light/vault.mjs';
import { crc32 } from '../vendor/seed-laptop/zip.mjs';
import { level } from './spectrum.mjs';
import { strict } from './strict.mjs';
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
  const [first, second, third] = u.entries.map((e) => td.decode(e.bytes)), { receipt, ...v } = strict(first), spectrum = rows(second), line = rows(third);
  if (!v.valid) return { why: `the receipt inside it does not verify: ${v.why}` };
  return (receipt.peaks || []).every((p) => on(spectrum, p)) ? { receipt, curve: spectrum, path: line } : { why: 'the spectrum inside it is not the one its receipt was measured on' };
});

export const named = calm((file, what) => `${file.replace(/\.[^.]*$/, '').replace(/[^\w.-]+/g, '-') || 'series'}.${what}`);

const cell = (x) => `"${String(x).split('"').join('""')}"`, HEAD = ['file', 'verdict', 'cycles_tried', 'cycles_alive', 'periods_alive', 'unit', 'share_foretold', 'receipt', 'receipt_sha256', 'why_not'];
// what a receipt has to say of its file: a filing has a verdict and no spectrum, and a series too short for one has a reason
const said = (r) => {
  if (r.kind === 'filing') return [r.gate.last.verdict, '', '', '', '', '', ''];
  if (r.refused) return [r.refused.word, '', '', '', '', '', r.refused.why];
  return [r.gate.last.verdict, r.peaks.length, r.forward.alive, r.peaks.filter((p) => p.alive).map((p) => p.period).join(' '), r.series.unit, r.forward.foretold, ''];
};
export const folder = calm((list) => {
  const kept = list.map(({ receipt: r }, i) => r && { name: `receipts/${i + 1}-${named(r.file.name, 'receipt.json')}`, bytes: te.encode(JSON.stringify(r, null, 1) + '\n') });
  const told = list.map(({ name, receipt: r, why }, i) => {
    const [reason, ...rest] = (r ? said(r) : ['NOT READ', '', '', '', '', '', why]).reverse();
    return [cell(name), ...rest.reverse(), ...(r ? [kept[i].name, r.receiptHash] : ['', '']), cell(reason)];
  });
  return [{ name: 'summary.csv', bytes: te.encode(csv(HEAD, told)) }, ...kept.filter(Boolean)];
});

const le = (n, width) => Array.from({ length: width }, (_, i) => (n >>> (8 * i)) & 255), sizes = (parts) => parts.reduce((s, p) => s + p.length, 0);
export const zip = calm((files) => {
  const body = [], list = [];
  for (const { name, bytes } of files) {
    const n = te.encode(name), about = [20, 0, 0, 8, ...le(0, 4), ...le(33, 2), ...le(crc32(bytes), 4), ...le(bytes.length, 4), ...le(bytes.length, 4), ...le(n.length, 2), 0, 0];
    list.push([80, 75, 1, 2, 20, 0, ...about, ...le(0, 10), ...le(sizes(body), 4)], n);
    body.push([80, 75, 3, 4, ...about], n, bytes);
  }
  const parts = [...body, ...list, [80, 75, 5, 6, ...le(0, 4), ...le(files.length, 2), ...le(files.length, 2), ...le(sizes(list), 4), ...le(sizes(body), 4), 0, 0]], out = new Uint8Array(sizes(parts));
  parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
  return out;
});
