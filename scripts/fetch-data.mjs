// fetch-data.mjs — bring the real series in, once, with the source, the licence, the retrieval date and a SHA-256 for
// every file. It prints counts and dates only, never a value: the sealed series are not looked at before the run.
//   node scripts/fetch-data.mjs [id …]      fetch all the series, or the ones named
//   node scripts/fetch-data.mjs --filings   fetch the real filings, byte for byte as published
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const UA = { 'user-agent': 'Mozilla/5.0 (compatible; data-fetch)' };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const PD = 'US government work, public domain';
const fred = (id, code, what, by, role, kind) => ({ id, role, kind, what, publisher: by, licence: PD, page: `https://fred.stlouisfed.org/series/${code}`, url: `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${code}`, get: (s) => text(s.url) });
const bank = (id, cert, name, role) => ({ id, role, kind: 'filing', what: `${name}, total deposits from every quarterly Call Report it has filed, thousands of dollars`, publisher: 'Federal Deposit Insurance Corporation, BankFind Suite', licence: PD, page: `https://banks.data.fdic.gov/bankfind-suite/bankfind/details/${cert}`,
  url: `https://api.fdic.gov/banks/financials?filters=CERT%3A${cert}&fields=REPDTE%2CDEP&sort_by=REPDTE&sort_order=ASC&limit=1000&format=json`, get: callReports });

export const SOURCES = [
  { id: 'de-power', role: 'sealed', kind: 'price', what: 'German and Luxembourg day-ahead power price, hourly, euros per megawatt-hour', publisher: 'Bundesnetzagentur | SMARD.de', licence: 'CC BY 4.0', page: 'https://www.smard.de/en/downloadcenter/download-market-data', url: 'https://www.smard.de/app/chart_data/4169/DE/index_hour.json', get: smard },
  fred('wti', 'DCOILWTICO', 'WTI crude oil spot price at Cushing, daily, dollars per barrel', 'US Energy Information Administration, via FRED', 'sealed', 'price'),
  fred('henry-hub', 'DHHNGSP', 'Henry Hub natural gas spot price, daily, dollars per million BTU', 'US Energy Information Administration, via FRED', 'sealed', 'price'),
  fred('usdjpy', 'DEXJPUS', 'Japanese yen to one US dollar, noon buying rate, daily', 'Board of Governors of the Federal Reserve System (H.10), via FRED', 'sealed', 'price'),
  fred('us10y', 'DGS10', '10-year US Treasury constant-maturity yield, daily, per cent', 'Board of Governors of the Federal Reserve System (H.15), via FRED', 'sealed', 'price'),
  fred('us-unemployment', 'UNRATENSA', 'US unemployment rate, monthly, not seasonally adjusted, per cent', 'US Bureau of Labor Statistics, via FRED', 'sealed', 'macro'),
  fred('us-housing-starts', 'HOUSTNSA', 'US housing starts, monthly, not seasonally adjusted, thousands of units', 'US Census Bureau, via FRED', 'sealed', 'macro'),
  fred('us-cpi', 'CPIAUCNS', 'US consumer price index, all items, monthly, not seasonally adjusted', 'US Bureau of Labor Statistics, via FRED', 'sealed', 'macro'),
  { id: 'uk-retail', role: 'sealed', kind: 'macro', what: 'UK retail sales index, value, all retailing including fuel, monthly, not seasonally adjusted', publisher: 'Office for National Statistics', licence: 'Open Government Licence v3.0', page: 'https://www.ons.gov.uk/businessindustryandtrade/retailindustry/timeseries/j5ah/drsi', url: 'https://www.ons.gov.uk/generator?format=csv&uri=/businessindustryandtrade/retailindustry/timeseries/j5ah/drsi', get: ons },
  bank('jpmorgan-deposits', 628, 'JPMorgan Chase Bank, National Association', 'sealed'),
  bank('wells-deposits', 3511, 'Wells Fargo Bank, National Association', 'sealed'),
  bank('bofa-deposits', 3510, 'Bank of America, National Association', 'sealed'),
  { id: 'gb-power', role: 'example', kind: 'price', what: 'Great Britain half-hourly power price and traded volume (APX market index), pounds per megawatt-hour', publisher: 'Elexon Limited', licence: 'BMRS Data Licence: contains BMRS data © Elexon Limited copyright and database right 2026', page: 'https://www.elexon.co.uk/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/', url: 'https://data.elexon.co.uk/bmrs/api/v1/balancing/pricing/market-index', get: elexon },
  fred('eurusd', 'DEXUSEU', 'US dollars to one euro, noon buying rate, daily', 'Board of Governors of the Federal Reserve System (H.10), via FRED', 'development', 'price'),
  fred('us-gasoline', 'GASREGW', 'US regular gasoline retail price, weekly, dollars per gallon', 'US Energy Information Administration, via FRED', 'development', 'price'),
  fred('us-payrolls', 'PAYNSA', 'US nonfarm payrolls, monthly, not seasonally adjusted, thousands of people', 'US Bureau of Labor Statistics, via FRED', 'development', 'macro'),
  fred('us-production', 'IPB50001N', 'US industrial production index, monthly, not seasonally adjusted', 'Board of Governors of the Federal Reserve System (G.17), via FRED', 'development', 'macro'),
  bank('frost-deposits', 5510, 'Frost Bank', 'development'),
];

async function fetchOk(url, tries = 4) {
  for (let k = 1; ; k++) {
    try { const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(40000) }); if (r.ok) return r; throw new Error(`HTTP ${r.status}`); }
    catch (e) { if (k >= tries) throw new Error(`${url}: ${e.message}`); await new Promise((d) => setTimeout(d, 800 * k)); }
  }
}
const text = async (u) => (await (await fetchOk(u)).text()).split('\r\n').join('\n');
const json = async (u) => (await fetchOk(u)).json();
async function pool(items, n, f) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await f(items[k]); } })); return out; }
const iso = (ms) => new Date(ms).toISOString().slice(0, 16) + 'Z';

async function smard(s) {
  const { timestamps } = await json(s.url), last = timestamps.slice(-62);
  const parts = await pool(last, 6, (t) => json(`https://www.smard.de/app/chart_data/4169/DE/4169_DE_hour_${t}.json`));
  const rows = parts.flatMap((p) => p.series).filter((r) => r[1] !== null).sort((a, b) => a[0] - b[0]);
  return 'time_utc,price_eur_mwh\n' + rows.map((r) => `${iso(r[0])},${r[1]}`).join('\n') + '\n';
}
async function elexon(s) {
  const day = 86400000, end = Date.UTC(2026, 11, 21), weeks = Array.from({ length: 30 }, (_, k) => end - (30 - k) * 7 * day);
  const parts = await pool(weeks, 5, (t) => json(`${s.url}?from=${iso(t)}&to=${iso(t + 7 * day)}&format=json`));
  const seen = new Map();
  for (const p of parts) for (const d of p.data) if (d.dataProvider === 'APXMIDP') seen.set(Date.parse(d.startTime), d);
  return 'time_utc,price_gbp_mwh,volume_mwh\n' + [...seen.keys()].sort((a, b) => a - b).map((t) => `${iso(t)},${seen.get(t).price},${seen.get(t).volume}`).join('\n') + '\n';
}
async function ons(s) {
  const M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], t = await text(s.url), rows = [];
  for (const l of t.split('\n')) { const m = l.match(/^\x22?(\d{4}) ([A-Z]{3})\x22?,\x22?(-?[\d.]+)\x22?$/); if (m) rows.push(`${m[1]}-${String(M.indexOf(m[2]) + 1).padStart(2, '0')}-01,${m[3]}`); }
  return 'month,index\n' + rows.join('\n') + '\n';
}
async function callReports(s) {
  const j = await json(s.url);
  return 'quarter_end,total_deposits_usd_thousands\n' + j.data.map((r) => { const d = String(r.data.REPDTE); return [`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, r.data.DEP]; }).filter((r) => Number.isFinite(r[1])).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((r) => r.join(',')).join('\n') + '\n';
}

// three published filings, whole and unaltered: one where the three statements agree, one with a statement missing, one
// where two statements contradict each other
export const FILINGS = [
  { id: 'fdic-2024', what: 'Federal Deposit Insurance Corporation, Annual Report 2024, financial section', publisher: 'Federal Deposit Insurance Corporation', licence: 'US government work, public domain (17 U.S.C. 105)', page: 'https://www.fdic.gov/financial-reports/2024-annual-report-section4', url: 'https://www.fdic.gov/financial-reports/2024-annual-report-section4.pdf' },
  { id: 'fed-2024', what: 'Federal Reserve Banks, Combined Financial Statements 2024', publisher: 'Board of Governors of the Federal Reserve System', licence: 'Public domain: may be copied and distributed without permission', page: 'https://www.federalreserve.gov/aboutthefed/audited-annual-financial-statements.htm', url: 'https://www.federalreserve.gov/aboutthefed/files/combinedfinstmt2024.pdf' },
  { id: 'fdic-2025', what: 'Federal Deposit Insurance Corporation financial statements 2025 and 2024, as audited (GAO-26-107996)', publisher: 'US Government Accountability Office', licence: 'US government work: may be reproduced and distributed in its entirety without further permission', page: 'https://www.gao.gov/products/gao-26-107996', url: 'https://www.gao.gov/assets/890/885025.pdf' },
];
async function filings() {
  mkdirSync('data/filings', { recursive: true });
  return pool(FILINGS, 3, async (f) => {
    const b = Buffer.from(await (await fetchOk(f.url)).arrayBuffer()), path = `data/filings/${f.id}.pdf`;
    writeFileSync(path, b);
    console.log(`filing      ${f.id.padEnd(20)} ${b.length} bytes`);
    return { ...f, retrieved: new Date().toISOString().slice(0, 10), file: path, sha256: sha(b), bytes: b.length };
  });
}

if (process.argv[1] && process.argv[1].endsWith('fetch-data.mjs') && process.argv[2] === '--filings') {
  const j = JSON.parse(readFileSync('data/sources.json', 'utf8'));
  writeFileSync('data/sources.json', JSON.stringify({ ...j, filings: await filings() }, null, 1) + '\n');
} else if (process.argv[1] && process.argv[1].endsWith('fetch-data.mjs')) {
  mkdirSync('data/series', { recursive: true });
  const want = process.argv.slice(2), file = 'data/sources.json', old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { series: [] };
  const list = SOURCES.filter((s) => want.length === 0 || want.includes(s.id));
  const made = await pool(list, 6, async (s) => {
    try {
      const body = await s.get(s), path = `data/series/${s.id}.csv`, rows = body.trim().split('\n');
      writeFileSync(path, body);
      const rec = { id: s.id, role: s.role, kind: s.kind, what: s.what, publisher: s.publisher, licence: s.licence, page: s.page, url: s.url, retrieved: new Date().toISOString().slice(0, 10), file: path, sha256: sha(Buffer.from(body)), rows: rows.length - 1, first: rows[1].split(',')[0], last: rows[rows.length - 1].split(',')[0] };
      console.log(`${s.role.padEnd(11)} ${s.id.padEnd(20)} ${String(rec.rows).padStart(6)} rows  ${rec.first} … ${rec.last}`);
      return rec;
    } catch (e) { console.log(`FAILED      ${s.id}: ${e.message}`); return null; }
  });
  const byId = new Map(old.series.map((r) => [r.id, r]));
  for (const r of made) if (r) byId.set(r.id, r);
  writeFileSync(file, JSON.stringify({ ...old, v: 'alpha-sieve-sources/1', series: SOURCES.map((s) => byId.get(s.id)).filter(Boolean) }, null, 1) + '\n');
}
