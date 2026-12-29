// publishers.mjs — eleven of round one's files came through FRED, the St Louis Fed's library, and not from the agencies whose
// numbers they are. Those files are sealed and stay as they were read. This fetches each agency's own copy, puts it beside the
// sealed file date by date, and writes down how many values are the same and which are not (data/publishers.json).
//   node scripts/publishers.mjs [id …]      all of them, or the ones named
//   node scripts/publishers.mjs --check     no network: the record covers every file that came through FRED, as it is here
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const OUT = 'data/publishers.json', UA = { 'user-agent': 'Mozilla/5.0 (compatible; data-fetch)' }, DAY = 86400000;
const M3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], two = (n) => String(n).padStart(2, '0'), day = (ms) => new Date(ms).toISOString().slice(0, 10), sha = (b) => createHash('sha256').update(b).digest('hex');
const fred = JSON.parse(readFileSync('data/sources.json', 'utf8')).series.filter((s) => /stlouisfed\.org/.test(s.url));

if (process.argv.includes('--check')) {
  const kept = JSON.parse(readFileSync(OUT, 'utf8')).files, bad = [];
  for (const s of fred) { const k = kept.find((x) => x.id === s.id); if (!k) bad.push(`${s.id}: never compared`); else if (k.sha256 !== sha(readFileSync(s.file))) bad.push(`${s.id}: compared as another file`); else if (k.same + k.differ.length + k.missing !== k.rows) bad.push(`${s.id}: the counts do not add up`); }
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`${kept.length} files that came through FRED, each compared with its publisher's own copy: ${kept.reduce((n, k) => n + k.same, 0)} of ${kept.reduce((n, k) => n + k.rows, 0)} values the same`); process.exit(0);
}

async function got(url, init = {}, tries = 5) {
  for (let k = 1; ; k++) {
    try { const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(120000), ...init, headers: { ...UA, ...(init.headers || {}) } }); if (r.ok) return Buffer.from(await r.arrayBuffer()); throw new Error(`HTTP ${r.status}`); }
    catch (e) { if (k >= tries) throw new Error(`${url}: ${e.message}`); await new Promise((d) => setTimeout(d, 1500 * k)); }
  }
}
const cells = (html) => [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => c[1].replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()));
const plain = (t) => Number(String(t).replace(/,/g, '')), text = async (u) => (await got(u)).toString('utf8');

// the energy agency's daily table: a week to a row, Monday first
async function daily(urls) {
  const out = new Map();
  for (const u of urls) for (const r of cells(await text(u))) {
    const m = r[0] && r[0].match(/^(\d{4}) ([A-Z][a-z]{2})-\s?(\d{1,2}) to ([A-Z][a-z]{2})-\s?(\d{1,2})$/); if (!m) continue;
    const from = Date.UTC(Number(m[1]), M3.indexOf(m[2].toUpperCase()), Number(m[3]));
    r.slice(1, 6).forEach((c, k) => { if (c !== '' && Number.isFinite(plain(c))) out.set(day(from + k * DAY), plain(c)); });
  }
  return out;
}
// and its weekly one: a month to a row, each week as its closing date and its value
async function weekly(urls) {
  const out = new Map();
  for (const u of urls) for (const r of cells(await text(u))) {
    const m = r[0] && r[0].match(/^(\d{4})-([A-Z][a-z]{2})$/); if (!m) continue;
    for (let k = 1; k + 1 < r.length; k += 2) { const d = r[k].match(/^(\d{2})\/(\d{2})$/); if (d && r[k + 1] !== '' && Number.isFinite(plain(r[k + 1]))) out.set(`${m[1]}-${d[1]}-${d[2]}`, plain(r[k + 1])); }
  }
  return out;
}
// the Board's exchange rates: a day to a row, the year in two digits
async function rates(urls) {
  const out = new Map();
  for (const u of urls) for (const r of cells(await text(u))) { const m = r[0] && r[0].match(/^(\d{1,2})-([A-Z]{3})-(\d{2})$/i); if (m && r[1] !== '' && Number.isFinite(plain(r[1]))) out.set(`${Number(m[3]) > 60 ? 19 : 20}${m[3]}-${two(M3.indexOf(m[2].toUpperCase()) + 1)}-${two(m[1])}`, plain(r[1])); }
  return out;
}
// its interest rates, as a package of columns: the one named by its series code
async function column([url], code) {
  const lines = (await text(url)).split(/\r?\n/).map((l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, ''))), at = lines.find((l) => l.some((c) => c.includes(code))), k = at.findIndex((c) => c.includes(code)), out = new Map();
  for (const l of lines) if (/^\d{4}-\d{2}-\d{2}$/.test(l[0]) && l[k] !== '' && Number.isFinite(plain(l[k]))) out.set(l[0], plain(l[k]));
  return out;
}
// its industrial production, a year to a line, twelve months across
async function years([url], code) {
  const out = new Map();
  for (const l of (await text(url)).split(/\r?\n/)) { const c = l.trim().split(/\s+/); if (c[0].replace(/"/g, '') === code && /^\d{4}$/.test(c[1])) c.slice(2, 14).forEach((v, k) => { if (Number.isFinite(plain(v))) out.set(`${c[1]}-${two(k + 1)}-01`, plain(v)); }); }
  return out;
}
// the labour bureau answers ten years at a time
const asked = new Map();
async function labour([url], code) {
  if (!asked.size) for (let to = 2026; to >= 1913; to -= 10) {
    const r = JSON.parse(await got(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ seriesid: ['LNU04000000', 'CUUR0000SA0', 'CEU0000000001'], startyear: String(Math.max(1913, to - 9)), endyear: String(to) }) }));
    if (r.status !== 'REQUEST_SUCCEEDED') throw new Error(`${url}: ${r.status} ${(r.message || []).join(' ')}`);
    for (const s of r.Results.series) { if (!asked.has(s.seriesID)) asked.set(s.seriesID, new Map()); for (const d of s.data) if (/^M(0[1-9]|1[0-2])$/.test(d.period) && Number.isFinite(plain(d.value))) asked.get(s.seriesID).set(`${d.year}-${d.period.slice(1)}-01`, plain(d.value)); }
  }
  return asked.get(code);
}
// the census keeps its whole construction survey in one zipped table
async function starts([url]) {
  const zip = await got(url), end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])), out = new Map(); let at = zip.readUInt32LE(end + 16), body = '';
  for (let k = 0; k < zip.readUInt16LE(end + 10); k++) { const name = zip.toString('utf8', at + 46, at + 46 + zip.readUInt16LE(at + 28)), size = zip.readUInt32LE(at + 20), from = zip.readUInt32LE(at + 42), data = from + 30 + zip.readUInt16LE(from + 26) + zip.readUInt16LE(from + 28); if (/\.csv$/i.test(name)) body = (zip.readUInt16LE(at + 10) ? inflateRawSync(zip.subarray(data, data + size)) : zip.subarray(data, data + size)).toString('utf8'); at += 46 + zip.readUInt16LE(at + 28) + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32); }
  const rows = body.split(/\r?\n/).map((l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').trim())), section = (head) => { const i = rows.findIndex((r) => r[0] === head), j = rows.findIndex((r, k) => k > i + 1 && r.length <= 2 && r[0] === ''); return rows.slice(i + 1, j < 0 ? rows.length : j); };
  const pick = (head, column, want) => { const [h, ...list] = section(head), c = h.indexOf(column), hit = list.filter((r) => want(r[c])); if (hit.length !== 1) throw new Error(`${url}: ${hit.length} rows of ${head} match`); return hit[0][0]; };
  const cat = pick('CATEGORIES', 'cat_code', (c) => c === 'STARTS'), kind = pick('DATA TYPES', 'dt_code', (c) => c === 'TOTAL'), geo = pick('GEO LEVELS', 'geo_code', (c) => c === 'US'), when = new Map(section('TIME PERIODS').slice(1).map((r) => [r[0], r[1]])), [h, ...list] = section('DATA'), i = Object.fromEntries(h.map((c, k) => [c, k]));
  for (const r of list) if (r[i.cat_idx] === cat && r[i.dt_idx] === kind && r[i.geo_idx] === geo && r[i.is_adj] === '0' && (r[i.et_idx] ?? '0') === '0' && Number.isFinite(plain(r[i.val]))) { const m = when.get(r[i.per_idx]).match(/^([A-Za-z]{3})-?(\d{4})$/); if (m) out.set(`${m[2]}-${two(M3.indexOf(m[1].toUpperCase()) + 1)}-01`, plain(r[i.val])); }
  return out;
}

const eia = (s, f) => `https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=${s}&f=${f}`, h10 = (f) => `https://www.federalreserve.gov/releases/h10/hist/${f}.htm`, bls = ['https://api.bls.gov/publicAPI/v1/timeseries/data/'];
const OWN = {
  wti: [daily, [eia('RWTC', 'D')]],
  'henry-hub': [daily, ['https://www.eia.gov/dnav/ng/hist/rngwhhdD.htm']],
  'us-gasoline': [weekly, [eia('EMM_EPMR_PTE_NUS_DPG', 'W')]],
  usdjpy: [rates, ['dat89_ja', 'dat96_ja', 'dat00_ja'].map(h10)],
  eurusd: [rates, ['dat96_eu', 'dat00_eu'].map(h10)],
  us10y: [column, ['https://www.federalreserve.gov/datadownload/Output.aspx?rel=H15&series=bf17364827e38702b42a58cf8eaa3f78&lastobs=&from=&to=&filetype=csv&label=include&layout=seriescolumn&type=package'], 'RIFLGFCY10_N.B'],
  'us-production': [years, ['https://www.federalreserve.gov/releases/g17/ipdisk/ip_nsa.txt'], 'B50001'],
  'us-unemployment': [labour, bls, 'LNU04000000'],
  'us-cpi': [labour, bls, 'CUUR0000SA0'],
  'us-payrolls': [labour, bls, 'CEU0000000001'],
  'us-housing-starts': [starts, ['https://www.census.gov/econ_getzippedfile/?programCode=RESCONST']],
};

const names = process.argv.slice(2), before = (() => { try { return JSON.parse(readFileSync(OUT, 'utf8')).files; } catch { return []; } })(), files = [];
for (const s of fred) {
  const had = before.find((x) => x.id === s.id);
  if (names.length && !names.includes(s.id)) { if (had) files.push(had); continue; }
  try {
    const [read, urls, code] = OWN[s.id], theirs = await read(urls, code), body = readFileSync(s.file), rows = body.toString('utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((r) => r[1] !== '' && r[1] !== '.');
    const differ = rows.filter(([d, v]) => theirs.has(d) && theirs.get(d) !== Number(v)).map(([d, v]) => [d, Number(v), theirs.get(d)]), missing = rows.filter(([d]) => !theirs.has(d));
    files.push({ id: s.id, sha256: sha(body), publisher: s.publisher.replace(/, via FRED$/, ''), urls, ...(code ? { code } : {}), compared: day(Date.now()), rows: rows.length, same: rows.length - differ.length - missing.length, differ, missing: missing.length });
    console.log(`${s.id}: ${rows.length - differ.length - missing.length} of ${rows.length} the same, ${differ.length} differ, ${missing.length} not in the publisher's copy (${theirs.size} values there)${missing.length ? ` first missing ${missing[0][0]}, last ${missing[missing.length - 1][0]}` : ''}${differ.length ? ` e.g. ${JSON.stringify(differ.slice(0, 3))}` : ''}`);
  } catch (e) { console.log(`${s.id}: ${e.message}`); if (had) files.push(had); process.exitCode = 1; }
}
writeFileSync(OUT, `${JSON.stringify({ v: 1, what: 'Round one\'s files that came through FRED, each value beside the same day\'s in the publisher\'s own copy.', files }, null, 1)}\n`);
