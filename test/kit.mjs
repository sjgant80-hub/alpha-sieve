// kit.mjs — what the tests share: garbage to throw at every function, and closeness
import assert from 'node:assert/strict';
import { crc32, deflateRawSync } from 'node:zlib';
import { RULES } from '../src/rules.mjs';
export const GARBAGE = [undefined, null, NaN, Infinity, -1, 0, 1.5, 3, 1e9, '', 'x', '12,3', true, [], [1], [NaN, 'a', null], [[1, 2], [3]], {}, { v: [1], x: 3 }, () => 1, Symbol('s'), 10n, new Float64Array(3), new Map()];
/** calmly(module, not) → every exported function answers any one, two or three pieces of garbage without throwing */
export function calmly(module, not = []) {
  let calls = 0;
  for (const [name, f] of Object.entries(module)) {
    if (typeof f !== 'function' || not.includes(name)) continue;
    for (let i = 0; i !== GARBAGE.length; i++) for (const more of [[], [GARBAGE[(i * 7 + 3) % GARBAGE.length]], [GARBAGE[(i * 5 + 1) % GARBAGE.length], GARBAGE[(i * 11 + 2) % GARBAGE.length], RULES, RULES]]) { assert.doesNotThrow(() => f(GARBAGE[i], ...more), `${name} threw`); calls++; }
  }
  assert.ok(calls >= 1);
}
export const near = (a, b, by = 1e-9, why = '') => assert.ok(Math.abs(a - b) <= by, `${why} ${a} is not within ${by} of ${b}`);
export const nearAll = (a, b, by = 1e-9, why = '') => { assert.equal(a.length, b.length, why); a.forEach((x, i) => near(x, b[i], by, `${why} [${i}]`)); };
export const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i));
export const tone = (n, period, size = 1, turn = 0) => range(n, (t) => size * Math.cos((2 * Math.PI * t) / period + turn));

// real Office files, squeezed the way Excel and Word squeeze them, made here
export function zip(files) {
  const parts = [], list = []; let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text), body = deflateRawSync(raw), n = Buffer.from(name), head = Buffer.alloc(30), dir = Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(8, 8); head.writeUInt32LE(crc32(raw), 14); head.writeUInt32LE(body.length, 18); head.writeUInt32LE(raw.length, 22); head.writeUInt16LE(n.length, 26);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(20, 4); dir.writeUInt16LE(20, 6); dir.writeUInt16LE(8, 10); dir.writeUInt32LE(crc32(raw), 16); dir.writeUInt32LE(body.length, 20); dir.writeUInt32LE(raw.length, 24); dir.writeUInt16LE(n.length, 28); dir.writeUInt32LE(at, 42);
    parts.push(head, n, body); list.push(dir, n); at += 30 + n.length + body.length;
  }
  const dirs = Buffer.concat(list), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(dirs.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dirs, end]);
}
const TYPE = (part, kind) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.${kind}.main+xml"/></Types>`;
export const excel = (rows) => zip({ '[Content_Types].xml': TYPE('/xl/workbook.xml', 'spreadsheetml.sheet'), 'xl/workbook.xml': '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Prices" sheetId="1" r:id="rId1"/></sheets></workbook>', 'xl/_rels/workbook.xml.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>', 'xl/worksheets/sheet1.xml': `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Date</t></is></c><c r="B1" t="inlineStr"><is><t>Close</t></is></c></row>${rows.map(([d, v], i) => `<row r="${i + 2}"><c r="A${i + 2}"><v>${d}</v></c><c r="B${i + 2}"><v>${v}</v></c></row>`).join('')}</sheetData></worksheet>` });
export const word = (rows) => zip({ '[Content_Types].xml': TYPE('/word/document.xml', 'wordprocessingml.document'), 'word/document.xml': `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${rows.map((row) => (typeof row === 'string' ? `<w:p><w:r><w:t>${row}</w:t></w:r></w:p>` : `<w:tbl><w:tr>${row.map((c) => `<w:tc><w:p><w:r><w:t>${c}</w:t></w:r></w:p></w:tc>`).join('')}</w:tr></w:tbl>`)).join('')}</w:body></w:document>` });
export const ACCOUNTS = ['Statements of Income', ['', '2025', '2024'], ['Total revenue', '1,200', '1,000'], ['Net income', '300', '200'], 'Statements of Cash Flows', ['', '2025', '2024'], ['Net cash provided by operating activities', '500', '400'], 'Balance Sheets', ['', '2025', '2024'], ['Total liabilities', '700', '900']];
/** pages of lines as a PDF: as much of one as it takes to be read */
export function pdf(pages) {
  const text = (lines) => `BT /F 10 Tf ${lines.map((l, i) => `1 0 0 1 50 ${780 - 14 * i} Tm (${l.replace(/[\\()]/g, '\\$&')}) Tj`).join(' ')} ET`, at = [];
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + 2 * i} 0 R`).join(' ')}] >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    ...pages.flatMap((lines, i) => [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R >> >> /Contents ${5 + 2 * i} 0 R >>`, `<< /Length ${text(lines).length} >>\nstream\n${text(lines)}\nendstream`])];
  let out = '%PDF-1.4\n'; objects.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  return new TextEncoder().encode(`${out}xref\n0 ${at.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer << /Size ${at.length + 1} /Root 1 0 R >>\nstartxref\n${out.length}\n%%EOF`);
}
