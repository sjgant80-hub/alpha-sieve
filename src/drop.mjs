// drop.mjs — what was dropped on the page, told by its own bytes and never by its name, and turned into what the readers
// take: text for the series reader, pages of lines for the filing reader.
//   kind(bytes)       → { kind: 'table' | 'web' | 'pdf' | 'word' | 'excel' | 'replay' | 'receipt' } or { kind: null, why }
//   text(bytes)       → the text, whichever way it was written down (UTF-8, UTF-16 as Excel saves it, or Windows-1252)
//   book(sheets)      → the text of the sheet with the most numbers in it, as a table the series reader takes
//   sheet(cells)      → one sheet as a table, with Excel's day numbers written as dates
//   pages(document)   → a Word document as one page of lines, a table row to a line
import { cellIndex } from '../vendor/seed-laptop/office.mjs';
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

export const pages = calm(({ paragraphs, tables }) => {
  const row = (cells) => cells.map((c) => c.replace(/\s+/g, ' ').trim()).filter((c) => c !== '').join(' ');
  return [{ n: 1, state: 'text', lines: [...paragraphs.flatMap((p) => p.split('\n')), ...tables.flatMap((t) => t.map(row))].map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l !== '') }];
});
