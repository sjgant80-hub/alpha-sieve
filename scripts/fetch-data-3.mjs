// fetch-data-3.mjs — the twelve series of the third sealed run, each from the people who publish it, with the source, the
// licence, the day it was fetched and a SHA-256 for every file. Round two's own readers open them wherever the publisher's
// pages have the same shape. It prints counts and dates only, never a value: no sealed series is looked at before the run.
//   node scripts/fetch-data-3.mjs [id …]      fetch all of them, or the ones named
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SOURCES as TWO } from './fetch-data-2.mjs';

const UA = { 'user-agent': 'Mozilla/5.0 (compatible; data-fetch)' }, sha = (b) => createHash('sha256').update(b).digest('hex'), was = (id) => TWO.find((s) => s.id === id);
/** like(id, head, about) → a source on the same kind of page as one of round two's: its reader, its publisher and its licence, under this one's own column names */
const like = (id, head, about) => { const { get, publisher, licence } = was(id); return { role: 'sealed', publisher, licence, ...about, get: async (s) => (await get(s)).replace(/^.*/, head) }; };
const eia = (series, f) => { const at = `https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=${series}&f=${f}`; return { page: at, url: at }; };
const ons = (path) => ({ page: `https://www.ons.gov.uk${path}`, url: `https://www.ons.gov.uk/generator?format=csv&uri=${path}` });
const get = async (url) => { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(90000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };

export const SOURCES = [
  { id: 'gb-demand', role: 'sealed', kind: 'macro', what: 'Great Britain’s electricity demand, half-hourly, megawatts, from the day the clocks went back', publisher: 'National Energy System Operator, historic demand data', licence: 'NESO Open Data Licence: “Supported by National Energy SO Open Data”', page: 'https://www.neso.energy/data-portal/historic-demand-data', url: 'https://api.neso.energy/dataset/8f2fe0af-871c-488d-8bad-960426f24601/resource/8a4a771c-3929-4e56-93ad-cdf13219dea5/download/demanddataupdate_2026.csv', get: demand },
  like('mxn', 'date,rate', { id: 'zar', kind: 'price', what: 'South African rand to one US dollar, noon buying rate, daily', page: was('mxn').page, url: 'https://www.federalreserve.gov/releases/h10/hist/dat00_sf.htm' }),
  like('propane', 'date,price_usd_gallon', { id: 'heating-oil', kind: 'price', what: 'Heating oil spot price at New York Harbor, daily, dollars per gallon', ...eia('EER_EPD2F_PF4_Y35NY_DPG', 'D') }),
  like('eu10y', 'date,volume_eur_millions', { id: 'estr-volume', kind: 'price', what: 'Money lent overnight to euro-area banks behind the euro short-term rate, daily, millions of euros', page: 'https://data.ecb.europa.eu/data/datasets/EST/EST.B.EU000A2X2A25.TT', url: 'https://data-api.ecb.europa.eu/service/data/EST/B.EU000A2X2A25.TT?format=csvdata' }),
  { id: 'us-debt', role: 'sealed', kind: 'macro', what: 'US public debt outstanding, to the cent, daily, dollars', publisher: 'US Department of the Treasury, Bureau of the Fiscal Service, Debt to the Penny', licence: was('us-cash').licence, page: 'https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/debt-to-the-penny', url: 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny', get: debt },
  like('gas-storage', 'week_ending,thousand_barrels_a_day', { id: 'gasoline-use', kind: 'macro', what: 'Finished motor gasoline supplied in the United States, weekly, thousands of barrels a day', ...eia('WGFUPUS2', 'W') }),
  like('gold-positions', 'report_date,net_position_contracts', { id: 'euro-positions', kind: 'price', what: 'Speculators’ net position in euro futures, long less short, weekly, contracts', page: was('gold-positions').page, url: was('gold-positions').url.replace("cftc_contract_market_code='088691'", "cftc_contract_market_code='099741' AND market_and_exchange_names LIKE 'EURO FX%25'") }),
  like('de-production', 'month,index', { id: 'eu-prices', kind: 'macro', what: 'Euro-area consumer prices, all items, monthly, not adjusted for season, 2015 = 100', publisher: 'Eurostat, harmonised index of consumer prices (prc_hicp_midx)', page: 'https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_midx', url: 'https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/prc_hicp_midx/M.I15.CP00.EA?format=SDMX-CSV' }),
  like('de-production', 'month,index', { id: 'it-production', kind: 'macro', what: 'Italian industrial production, monthly, not adjusted for season or calendar, 2021 = 100', page: was('de-production').page, url: was('de-production').url.replace('I21.DE', 'I21.IT') }),
  like('uk-borrowing', 'month,weekly_pay_gbp', { id: 'uk-pay', kind: 'macro', what: 'Average weekly pay in Great Britain, bonuses and arrears included, monthly, not seasonally adjusted, pounds', ...ons('/employmentandlabourmarket/peopleinwork/earningsandworkinghours/timeseries/ka46/emp') }),
  like('uk-borrowing', 'month,balance_gbp_millions', { id: 'uk-trade', kind: 'macro', what: 'The UK’s balance of trade in goods, monthly, seasonally adjusted, millions of pounds', ...ons('/economy/nationalaccounts/balanceofpayments/timeseries/boki/mret') }),
  like('usbank-deposits', 'quarter_end,total_deposits_usd_thousands', { id: 'pnc-deposits', kind: 'filing', what: 'PNC Bank, National Association, total deposits from every quarterly Call Report it has filed, thousands of dollars', page: 'https://banks.data.fdic.gov/bankfind-suite/bankfind/details/6384', url: was('usbank-deposits').url.replace('6548', '6384') }),
];

// the settlement day is Britain's own, so from the day the clocks went back its half-hours are in Greenwich time
async function demand(s) {
  const [head, ...lines] = (await (await get(s.url)).text()).replace(/^\uFEFF/, '').trim().split(/\r?\n/), at = Object.fromEntries(head.split(',').map((h, i) => [h.trim(), i]));
  const rows = lines.map((l) => l.split(',')).filter((r) => r[at.FORECAST_ACTUAL_INDICATOR] === 'A' && r[at.SETTLEMENT_DATE] > '2026-10-25').map((r) => [new Date(Date.parse(`${r[at.SETTLEMENT_DATE].slice(0, 10)}T00:00Z`) + (Number(r[at.SETTLEMENT_PERIOD]) - 1) * 1800000).toISOString().slice(0, 16) + 'Z', r[at.ND]]);
  return `time_utc,demand_mw\n${rows.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((r) => r.join(',')).join('\n')}\n`;
}
async function debt(s) {
  const { data } = await (await get(`${s.url}?fields=record_date,tot_pub_debt_out_amt&sort=record_date&page%5Bsize%5D=10000`)).json();
  return `date,debt_usd\n${data.filter((r) => Number.isFinite(Number(r.tot_pub_debt_out_amt))).map((r) => `${r.record_date},${r.tot_pub_debt_out_amt}`).join('\n')}\n`;
}

if (process.argv[1] && process.argv[1].endsWith('fetch-data-3.mjs')) {
  const want = process.argv.slice(2), path = 'data/sources-3.json', kept = new Map((existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).series : []).map((r) => [r.id, r]));
  for (const s of SOURCES.filter((x) => want.length === 0 || want.includes(x.id))) {
    try {
      const body = await s.get(s), to = `data/series/${s.id}.csv`, rows = body.trim().split('\n');
      writeFileSync(to, body);
      const { get: _, id, role, kind, what, ...about } = s, rec = { id, role, kind, what, ...about, retrieved: new Date().toISOString().slice(0, 10), file: to, sha256: sha(Buffer.from(body)), rows: rows.length - 1, first: rows[1].split(',')[0], last: rows[rows.length - 1].split(',')[0] };
      kept.set(id, rec); console.log(`${id.padEnd(16)} ${String(rec.rows).padStart(6)} rows  ${rec.first} … ${rec.last}  ${rows[0]}`);
    } catch (e) { console.log(`FAILED ${s.id}: ${e.message}`); }
  }
  writeFileSync(path, JSON.stringify({ v: 'alpha-sieve-sources/3', series: SOURCES.map((s) => kept.get(s.id)).filter(Boolean) }, null, 1) + '\n');
}
