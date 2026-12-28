// fetch-data-2.mjs — round two's series, each from the people who publish it, with the source, the licence, the day it was
// fetched and a SHA-256 for every file. It prints counts and dates only, never a value: no sealed series is looked at
// before the run.
//   node scripts/fetch-data-2.mjs [id …]      fetch all of them, or the ones named
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const UA = { 'user-agent': 'Mozilla/5.0 (compatible; data-fetch)' }, HOUR = 3600000, DAY = 24 * HOUR;
const sha = (b) => createHash('sha256').update(b).digest('hex');
const M3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], two = (n) => String(n).padStart(2, '0'), day = (ms) => new Date(ms).toISOString().slice(0, 10);
const FED = 'US government work, public domain: “Please cite to the Board as the source of the information”', EIA = 'US government work, public domain: free to copy and redistribute with an acknowledgement and the date';
const h10 = (id, code, what) => ({ id, role: 'sealed', kind: 'price', what, publisher: 'Board of Governors of the Federal Reserve System, H.10 foreign exchange rates', licence: FED, page: 'https://www.federalreserve.gov/releases/h10/hist/', url: `https://www.federalreserve.gov/releases/h10/hist/dat00_${code}.htm`, get: rates });

export const SOURCES = [
  { id: 'nz-power', role: 'sealed', kind: 'price', what: 'New Zealand final electricity price at Otahuhu, half-hourly, New Zealand dollars per megawatt-hour, on New Zealand’s own clock', publisher: 'Electricity Authority Te Mana Hiko, Electricity Market Information', licence: 'CC BY 4.0', page: 'https://www.emi.ea.govt.nz/Wholesale/Datasets/DispatchAndPricing/FinalEnergyPrices', url: 'https://www.emi.ea.govt.nz/Wholesale/Datasets/DispatchAndPricing/FinalEnergyPrices/ByMonth/', get: otahuhu },
  h10('aud', 'al', 'US dollars to one Australian dollar, noon buying rate, daily'),
  h10('mxn', 'mx', 'Mexican pesos to one US dollar, noon buying rate, daily'),
  { id: 'propane', role: 'sealed', kind: 'price', what: 'Propane spot price at Mont Belvieu, Texas, daily, dollars per gallon', publisher: 'US Energy Information Administration', licence: EIA, page: 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=EER_EPLLPA_PF4_Y44MB_DPG&f=D', url: 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=EER_EPLLPA_PF4_Y44MB_DPG&f=D', get: propane },
  { id: 'eu10y', role: 'sealed', kind: 'price', what: 'Euro-area ten-year government bond yield, AAA curve, daily, per cent', publisher: 'European Central Bank', licence: 'Free to reuse with the source quoted', page: 'https://data.ecb.europa.eu/data/datasets/YC/YC.B.U2.EUR.4F.G_N_A.SV_C_YM.SR_10Y', url: 'https://data-api.ecb.europa.eu/service/data/YC/B.U2.EUR.4F.G_N_A.SV_C_YM.SR_10Y?format=csvdata', get: ecb },
  { id: 'us-cash', role: 'sealed', kind: 'macro', what: 'US Treasury’s cash in hand at the end of each business day, millions of dollars', publisher: 'US Department of the Treasury, Bureau of the Fiscal Service, Daily Treasury Statement', licence: 'US government work: free to copy and redistribute', page: 'https://fiscaldata.treasury.gov/datasets/daily-treasury-statement/operating-cash-balance', url: 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance', get: cash },
  { id: 'us-claims', role: 'sealed', kind: 'macro', what: 'New US claims for unemployment insurance, all 53 programmes added up, weekly, not seasonally adjusted', publisher: 'US Department of Labor, Employment and Training Administration, report ETA 539', licence: 'Public domain: “may be used, reproduced and distributed without permission”', page: 'https://oui.doleta.gov/unemploy/DataDownloads.asp', url: 'https://oui.doleta.gov/unemploy/csv/ar539.csv', get: claims },
  { id: 'gas-storage', role: 'sealed', kind: 'macro', what: 'Working natural gas in underground storage, lower 48 states, weekly, billion cubic feet', publisher: 'US Energy Information Administration', licence: EIA, page: 'https://www.eia.gov/dnav/ng/hist/nw2_epg0_swo_r48_bcfw.htm', url: 'https://www.eia.gov/dnav/ng/hist/nw2_epg0_swo_r48_bcfw.htm', get: storage },
  { id: 'gold-positions', role: 'sealed', kind: 'price', what: 'Speculators’ net position in COMEX gold futures, long less short, weekly, contracts', publisher: 'US Commodity Futures Trading Commission, Commitments of Traders', licence: 'US government work, public domain: “may be freely distributed and copied”', page: 'https://publicreporting.cftc.gov/Commitments-of-Traders/Legacy-Futures-Only/6dca-aqww', url: "https://publicreporting.cftc.gov/resource/6dca-aqww.csv?$select=report_date_as_yyyy_mm_dd,noncomm_positions_long_all,noncomm_positions_short_all&$where=cftc_contract_market_code='088691'&$order=report_date_as_yyyy_mm_dd&$limit=9000", get: traders },
  { id: 'de-production', role: 'sealed', kind: 'macro', what: 'German industrial production, monthly, not adjusted for season or calendar, 2021 = 100', publisher: 'Eurostat, short-term business statistics (sts_inpr_m)', licence: 'Reuse authorised with the source acknowledged', page: 'https://ec.europa.eu/eurostat/databrowser/view/sts_inpr_m', url: 'https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/sts_inpr_m/M.PRD.B-D.NSA.I21.DE?format=SDMX-CSV', get: eurostat },
  { id: 'uk-borrowing', role: 'sealed', kind: 'macro', what: 'UK public sector net borrowing, excluding public sector banks, monthly, not seasonally adjusted, millions of pounds', publisher: 'Office for National Statistics', licence: 'Open Government Licence v3.0', page: 'https://www.ons.gov.uk/economy/governmentpublicsectorandtaxes/publicsectorfinance/timeseries/j5ii/pusf', url: 'https://www.ons.gov.uk/generator?format=csv&uri=/economy/governmentpublicsectorandtaxes/publicsectorfinance/timeseries/j5ii/pusf', get: ons },
  { id: 'usbank-deposits', role: 'sealed', kind: 'filing', what: 'U.S. Bank National Association, total deposits from every quarterly Call Report it has filed, thousands of dollars', publisher: 'Federal Deposit Insurance Corporation, BankFind Suite', licence: 'US government work, public domain', page: 'https://banks.data.fdic.gov/bankfind-suite/bankfind/details/6548', url: 'https://api.fdic.gov/banks/financials?filters=CERT%3A6548&fields=REPDTE%2CDEP&sort_by=REPDTE&sort_order=ASC&limit=1000&format=json', get: callReports },
  { id: 'gb-trades', role: 'tape', kind: 'ticks', what: 'Every bid and offer accepted in Great Britain’s balancing market over five days, 14 to 18 December 2026: the minute, the price, the volume and the side', publisher: 'Elexon Limited', licence: 'BMRS Data Licence: contains BMRS data © Elexon Limited copyright and database right 2026', page: 'https://www.elexon.co.uk/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/', url: 'https://data.elexon.co.uk/bmrs/api/v1/balancing/settlement/stack/all/', get: tape },
];

async function fetchOk(url, tries = 5) {
  for (let k = 1; ; k++) {
    try { const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(90000) }); if (r.ok) return r; throw new Error(`HTTP ${r.status}`); }
    catch (e) { if (k >= tries) throw new Error(`${url}: ${e.message}`); await new Promise((d) => setTimeout(d, 1000 * k)); }
  }
}
const text = async (u) => (await (await fetchOk(u)).text()).replace(/^\uFEFF/, '').split('\r\n').join('\n');
const json = async (u) => (await fetchOk(u)).json();
async function pool(items, n, f) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await f(items[k]); } })); return out; }
const file = (head, rows) => `${head}\n${[...rows].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((r) => r.join(',')).join('\n')}\n`;
/** cells(html) → every row of every table on a page, as plain text */
const cells = (html) => [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => c[1].replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()));
const plain = (t) => Number(t.replace(/,/g, ''));

// the market numbers its half-hours from midnight on its own clock, which jumps from two to three in the morning on the
// last Sunday of September: that day has 46 of them
async function otahuhu(s) {
  const months = await pool(['202609', '202610', '202611'], 3, (m) => text(`${s.url}${m}_FinalEnergyPrices.csv`)), rows = [];
  for (const m of months) {
    const [head, ...lines] = m.trim().split('\n'), at = Object.fromEntries(head.split(',').map((h, i) => [h.trim(), i])), mine = lines.map((l) => l.split(',')).filter((r) => r[at.PointOfConnection] === 'OTA2201'), most = new Map();
    for (const r of mine) most.set(r[at.TradingDate], Math.max(most.get(r[at.TradingDate]) || 0, Number(r[at.TradingPeriod])));
    for (const r of mine) { const d = r[at.TradingDate].split('/').reverse().join('-').slice(0, 10), k = Number(r[at.TradingPeriod]), late = most.get(r[at.TradingDate]) === 46 && k > 4 ? 60 : 0; rows.push([new Date(Date.parse(`${d}T00:00Z`) + ((k - 1) * 30 + late) * 60000).toISOString().slice(0, 16).replace('T', ' '), r[at.DollarsPerMegawattHour].trim()]); }
  }
  return file('time_nz,price_nzd_mwh', rows);
}
async function rates(s) {
  const rows = [];
  for (const r of cells(await text(s.url))) { const m = r[0] && r[0].match(/^(\d{1,2})-([A-Z]{3})-(\d{2})$/); if (m && Number.isFinite(plain(r[1] || 'x'))) rows.push([`20${m[3]}-${two(M3.indexOf(m[2]) + 1)}-${two(m[1])}`, plain(r[1])]); }
  return file('date,rate', rows);
}
async function propane(s) {
  const rows = [];
  for (const r of cells(await text(s.url))) {
    const m = r[0] && r[0].match(/^(\d{4}) ([A-Z][a-z]{2})-\s?(\d{1,2}) to ([A-Z][a-z]{2})-\s?(\d{1,2})$/); if (!m) continue;
    const from = Date.UTC(Number(m[1]), M3.indexOf(m[2].toUpperCase()), Number(m[3]));
    r.slice(1, 6).forEach((c, k) => { if (c !== '' && Number.isFinite(plain(c))) rows.push([day(from + k * DAY), plain(c)]); });
  }
  return file('date,price_usd_gallon', rows);
}
async function ecb(s) { const [head, ...lines] = (await text(s.url)).trim().split('\n'), h = head.split(','), t = h.indexOf('TIME_PERIOD'), v = h.indexOf('OBS_VALUE'); return file('date,yield_percent', lines.map((l) => l.split(',')).filter((r) => r[v] !== '').map((r) => [r[t], r[v]])); }
// the statement's account for the Treasury's cash has had three names, and from April 2022 its closing balance is printed
// where the others print the opening one
async function cash(s) {
  const pages = await pool([1, 2], 2, (k) => json(`${s.url}?page%5Bsize%5D=10000&page%5Bnumber%5D=${k}&sort=record_date`)), rows = [];
  for (const r of pages.flatMap((p) => p.data)) {
    const v = ['Federal Reserve Account', 'Treasury General Account (TGA)'].includes(r.account_type) ? r.close_today_bal : r.account_type === 'Treasury General Account (TGA) Closing Balance' ? r.open_today_bal : null;
    if (v !== null && v !== 'null') rows.push([r.record_date, v]);
  }
  return file('date,closing_balance_usd_millions', rows);
}
// column c3 is the initial claims (the report's own data map: week ending c2, IC c3). A week counts when all 53 programmes
// have reported it
async function claims(s) {
  const [head, ...lines] = (await text(s.url)).trim().split('\n'), h = head.split(',').map((x) => x.replace(/"/g, '').trim()), week = h.indexOf('c2'), first = h.indexOf('c3'), sums = new Map();
  for (const l of lines) { const r = l.replace(/"/g, '').split(','), k = r[week].trim().slice(0, 10), was = sums.get(k) || [0, 0]; sums.set(k, [was[0] + 1, was[1] + Number(r[first])]); }
  return file('week_ending,initial_claims', [...sums].filter(([, [n]]) => n === 53).map(([k, [, v]]) => [k, v]));
}
async function storage(s) {
  const rows = [];
  for (const r of cells(await text(s.url))) {
    const m = r[0] && r[0].match(/^(\d{4})-([A-Z][a-z]{2})$/); if (!m) continue;
    for (let k = 1; k + 1 < r.length; k += 2) { const d = r[k].match(/^(\d{2})\/(\d{2})$/); if (d && Number.isFinite(plain(r[k + 1] || 'x'))) rows.push([`${m[1]}-${d[1]}-${d[2]}`, plain(r[k + 1])]); }
  }
  return file('week_ending,working_gas_bcf', rows);
}
async function traders(s) { const [, ...lines] = (await text(s.url)).trim().split('\n'); return file('report_date,net_position_contracts', lines.map((l) => l.replace(/"/g, '').split(',')).map((r) => [r[0].slice(0, 10), Number(r[1]) - Number(r[2])])); }
async function eurostat(s) { const [head, ...lines] = (await text(s.url)).trim().split('\n'), h = head.split(','), t = h.indexOf('TIME_PERIOD'), v = h.indexOf('OBS_VALUE'); return file('month,index', lines.map((l) => l.split(',')).filter((r) => r[v] !== '').map((r) => [`${r[t]}-01`, r[v]])); }
async function ons(s) { const rows = []; for (const l of (await text(s.url)).split('\n')) { const m = l.match(/^"?(\d{4}) ([A-Z]{3})"?,"?(-?[\d.]+)"?$/); if (m) rows.push([`${m[1]}-${two(M3.indexOf(m[2]) + 1)}-01`, m[3]]); } return file('month,net_borrowing_gbp_millions', rows); }
async function callReports(s) { return file('quarter_end,total_deposits_usd_thousands', (await json(s.url)).data.map((r) => { const d = String(r.data.REPDTE); return [`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, r.data.DEP]; }).filter((r) => Number.isFinite(r[1]))); }
// one accepted bid or offer is one trade. The settlement stack lists its volume again in every half-hour it runs through, so
// those are added up; the minute it was accepted is in the list of acceptances, under the same unit and number
async function tape(s) {
  const periods = Array.from({ length: 5 }, (_, d) => day(Date.UTC(2026, 11, 14 + d))).flatMap((d) => Array.from({ length: 48 }, (_, k) => [d, k + 1])), root = 'https://data.elexon.co.uk/bmrs/api/v1/balancing', when = new Map(), trades = new Map(), lost = new Set();
  await pool(periods, 8, async ([d, p]) => {
    const [offers, bids, all] = await Promise.all([json(`${s.url}offer/${d}/${p}?format=json`), json(`${s.url}bid/${d}/${p}?format=json`), json(`${root}/acceptances/all?settlementDate=${d}&settlementPeriod=${p}&format=json`)]);
    for (const a of all.data) when.set(`${a.bmUnit}|${a.acceptanceNumber}`, a.acceptanceTime);
    for (const [side, list] of [['buy', offers.data], ['sell', bids.data]]) for (const t of list) if (t.acceptanceId !== null) { const k = `${t.id}|${t.acceptanceId}|${t.bidOfferPairId}|${side}`, was = trades.get(k) || { price: t.originalPrice, side, volume: 0, own: `${t.id}|${t.acceptanceId}` }; was.volume += Math.abs(t.volume); trades.set(k, was); }
  });
  const rows = [...trades].flatMap(([k, t]) => { const at = when.get(t.own); if (!at) { lost.add(k); return []; } return [[at.slice(0, 16) + 'Z', t.price, Number(t.volume.toFixed(4)), t.side, k]]; }).filter((r) => r[2] > 0).sort((a, b) => (a[0] + a[4] < b[0] + b[4] ? -1 : 1));
  if (lost.size) console.log(`            gb-trades: ${lost.size} accepted before the first half-hour asked for, so without a minute, and left out`);
  return `time_utc,price_gbp_mwh,volume_mwh,side\n${rows.map((r) => r.slice(0, 4).join(',')).join('\n')}\n`;
}

if (process.argv[1] && process.argv[1].endsWith('fetch-data-2.mjs')) {
  mkdirSync('data/series', { recursive: true });
  const want = process.argv.slice(2), list = SOURCES.filter((s) => want.length === 0 || want.includes(s.id)), path = 'data/sources-2.json', old = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { series: [] };
  const made = await pool(list, 6, async (s) => {
    try {
      const body = await s.get(s), to = `data/series/${s.id}.csv`, rows = body.trim().split('\n');
      writeFileSync(to, body);
      const { get, ...about } = s, rec = { ...about, retrieved: new Date().toISOString().slice(0, 10), file: to, sha256: sha(Buffer.from(body)), rows: rows.length - 1, first: rows[1].split(',')[0], last: rows[rows.length - 1].split(',')[0] };
      console.log(`${s.role.padEnd(11)} ${s.id.padEnd(20)} ${String(rec.rows).padStart(6)} rows  ${rec.first} … ${rec.last}`);
      return rec;
    } catch (e) { console.log(`FAILED      ${s.id}: ${e.message}`); return null; }
  });
  const byId = new Map(old.series.map((r) => [r.id, r]));
  for (const r of made) if (r) byId.set(r.id, r);
  writeFileSync(path, JSON.stringify({ v: 'alpha-sieve-sources/2', series: SOURCES.map((s) => byId.get(s.id)).filter(Boolean) }, null, 1) + '\n');
}
