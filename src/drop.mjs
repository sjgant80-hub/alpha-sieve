// drop.mjs — what was dropped on the page, told by its own bytes and never by its name, and turned into what the readers
// take: text for the series reader, pages of lines for the filing reader.
//   kind(bytes)       → { kind: 'table' | 'web' | 'pdf' | 'word' | 'excel' | 'replay' | 'receipt' } or { kind: null, why }
//   text(bytes)       → the text, whichever way it was written down (UTF-8, UTF-16 as Excel saves it, or Windows-1252)
//   excel(bytes)      → { ok, text }: the sheet with the most numbers in it, as a table the series reader takes
//   word(bytes)       → { ok, pages }: a Word document as one page of lines, a table row to a line, in the order it is printed
//                       either one answers { ok: false, why } for a file it cannot read, and never rejects
//   book(sheets)      → the text of the fullest sheet        sheet(cells) → one sheet, Excel's day numbers written as dates
//   pages(document)   → the lines of { paragraphs, tables, order }
import { cellIndex, docx, xlsx } from '../vendor/seed-laptop/office.mjs';
import { entries, read } from '../vendor/seed-laptop/zip.mjs';
import { tree, local } from '../vendor/seed-laptop/xml.mjs';
import { inflateRaw } from '../vendor/docdec/inflate.mjs';
import { calm } from './calm.mjs';

const MARKS = [
  ['25504446', 'pdf'], ['4c565431', 'replay'], ['504b0304', 'zip'],
  ['d0cf11e0', null, 'this is the old Office format: open it, save it as .xlsx or .docx, and drop that'],
  ['1f8b', null, 'this is a gzip file: unpack it, and drop what is inside'],
  ['50415231', null, 'this is a Parquet file: export the table as CSV, and drop that'],
  ['377abcaf', null, 'this is a 7-Zip archive: unpack it, and drop what is inside'],
];
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const latin = (bytes) => new TextDecoder('windows-1252').decode(bytes);

export const text = calm((bytes) => {
  const mark = hex(bytes.slice(0, 2));
  if (mark === 'fffe' || mark === 'feff') return new TextDecoder(mark === 'fffe' ? 'utf-16le' : 'utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return latin(bytes); }
});

export const kind = calm((bytes) => {
  if (bytes.length === 0) return { kind: null, why: 'this file is empty' };
  const head = hex(bytes.slice(0, 4)), known = MARKS.find(([mark]) => head.startsWith(mark));
  if (known && known[1] === 'zip') {
    const names = latin(bytes);
    const office = names.includes('word/document.xml') ? 'word' : names.includes('xl/workbook.xml') ? 'excel' : null;
    return office ? { kind: office } : { kind: null, why: 'this is a zip archive: unpack it, and drop what is inside' };
  }
  if (known) return known[1] ? { kind: known[1] } : { kind: null, why: known[2] };
  const start = text(bytes.slice(0, 4096));
  if (start.includes('\u0000')) return { kind: null, why: 'this is not a table, a filing or a receipt this page can read' };
  if (/"alpha-sieve\/\d+"/.test(start)) return { kind: 'receipt' };
  if (/^\s*[[{]/.test(start)) return { kind: null, why: 'this is JSON: save the table as CSV, and drop that' };
  return { kind: /<html\b|<!doctype html/i.test(start) ? 'web' : 'table' };
});

const TIME = /date|time|period|month|quarter|year|stamp|day|week/i, DAY = 86400000, ZERO = Date.UTC(1899, 11, 30);
const iso = (serial) => new Date(ZERO + Math.round(serial * 86400) * 1000).toISOString().replace('T00:00:00.000Z', '').replace('.000Z', 'Z');
const quoted = (v) => { const s = v === undefined ? '' : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export const sheet = calm((cells) => {
  const at = Object.entries(cells).map(([ref, value]) => ({ ...cellIndex(ref), value })), rows = [...new Set(at.map((c) => c.row))].sort((a, b) => a - b), cols = [...new Set(at.map((c) => c.col))].sort((a, b) => a - b);
  const grid = new Map(at.map((c) => [`${c.row} ${c.col}`, c.value])), get = (row, col) => grid.get(`${row} ${col}`);
  const dated = cols.filter((col) => {
    const list = rows.map((row) => get(row, col)), numbers = list.filter((v) => typeof v === 'number');
    return list.some((v) => typeof v === 'string' && TIME.test(v)) && numbers.every((v) => v > 14000 && v < 80000);   // 1938 to 2119, as Excel counts days: no year and no price list of dates falls in it by accident
  });
  return rows.map((row) => cols.map((col) => { const v = get(row, col); return quoted(dated.includes(col) && typeof v === 'number' ? iso(v) : v); }).join(',')).join('\n');
});

const numbers = (cells) => Object.values(cells).filter((v) => typeof v === 'number').length;
export const book = calm((sheets) => sheet(sheets.reduce((best, s) => (numbers(s.cells) > numbers(best.cells) ? s : best)).cells));

export const pages = calm(({ paragraphs, tables, order }) => {
  const said = paragraphs.map((p) => p.split('\n')), set = tables.map((t) => t.map((cells) => cells.join(' ')));
  return [{ n: 1, state: 'text', lines: order.flatMap((what) => (what === 'p' ? said : set).shift()).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l !== '') }];
});

// the Office reader takes its unpacker as bytes or nothing; the document reader's own says more than that
const unpack = (raw, size) => inflateRaw(raw, size).bytes;
const safely = (f) => async (bytes) => { try { return await f(bytes); } catch { return { ok: false, why: 'this file could not be opened' }; } };

export const excel = safely(async (bytes) => {
  const x = await xlsx(bytes, unpack);
  if (!x.ok) return x;
  const table = book(x.sheets);
  return table === null || table === '' ? { ok: false, why: 'there is nothing on any sheet of this workbook' } : { ok: true, text: table };
});

export const word = safely(async (bytes) => {
  const d = await docx(bytes, unpack);
  if (!d.ok) return d;
  // the reader hands over the paragraphs and then the tables; a statement's title has to stay above its own table
  const part = await read(bytes, entries(bytes).entries.find((e) => e.name === 'word/document.xml'), unpack), order = [];
  const visit = (node) => { for (const k of node.kids) { const what = local(k.name); if (what === 'p' || what === 'tbl') order.push(what); else if (k.kids) visit(k); } };
  visit(tree(new TextDecoder().decode(part.bytes)).root);
  return { ok: true, pages: pages({ ...d, order }) };
});
