// offices.mjs — files of numbers drawn blind from eleven offices' own catalogues, each with the same office's feed for machines.
//   OFFICES                    → { name: { called, list, of } }: list() → every entry of its catalogue, as ids; of(id) → where the file is and where its feed is
//   draw(office, seed, many)   → { listed, files: [{ id, url, kind, raw, feed }], passed: { why: how many } }
// The entries are taken in the order of sha256(seed | entry), so nobody chooses one. A file is passed over only for what is true of it
// whoever reads it: it is not there, it is over 2 MB, its feed does not answer, has a period no calendar knows, or holds no series
// of twelve dates. Nothing of the instrument is used here, nor to open a zip.
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { key } from '../src/feeds.mjs';

const MOST = 2e6, LEAST = 12, agent = 'Mozilla/5.0 (compatible; data-fetch)', wait = (ms) => new Promise((f) => setTimeout(f, ms));
const got = async (url, { body, most = 6e7 } = {}) => {
  for (let t = 1; ; t++) {
    try {
      const r = await fetch(url, { ...(body ? { method: 'POST', body } : {}), headers: { 'User-Agent': agent, ...(body ? { 'Content-Type': 'application/json' } : {}) }, signal: AbortSignal.timeout(90000) });
      if (r.status === 429 || r.status >= 500) throw new Error(`status ${r.status}`);
      if (!r.ok) return null;
      const b = Buffer.from(await r.arrayBuffer()); return b.length > most ? null : b;
    } catch { if (t === 3) return null; await wait(3000 * t); }
  }
};
const json = async (url, o) => { const b = await got(url, o); try { return JSON.parse(b.toString('utf8').replace(/^\uFEFF/, '')); } catch { return null; } };
/** the table in a zip: the biggest .csv whose name does not say that it is about the data */
const table = (b) => {
  const all = [], end = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  for (let k = b.readUInt16LE(end + 10), at = b.readUInt32LE(end + 16); k > 0; k--) {
    all.push({ name: b.toString('utf8', at + 46, at + 46 + b.readUInt16LE(at + 28)), how: b.readUInt16LE(at + 10), packed: b.readUInt32LE(at + 20), size: b.readUInt32LE(at + 24), from: b.readUInt32LE(at + 42) });
    at += 46 + b.readUInt16LE(at + 28) + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
  const e = all.filter((x) => /\.csv$/i.test(x.name) && !/metadata/i.test(x.name)).reduce((x, y) => (y.size > x.size ? y : x)), start = e.from + 30 + b.readUInt16LE(e.from + 26) + b.readUInt16LE(e.from + 28), raw = b.subarray(start, start + e.packed);
  return e.how === 0 ? raw : inflateRawSync(raw);
};

export const OFFICES = (seed, many) => {
  const rank = (s) => createHash('sha256').update(`${seed}|${s}`).digest('hex'), dealt = (list, id = String) => list.map((x) => [rank(id(x)), x]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]), pick = (s, n) => parseInt(rank(s).slice(0, 8), 16) % n;
  // the bank's own series keys, and one of them with one part left open, so that a file holds several series
  const keys = (j) => { const d = j.data ?? j, dims = (d.structure ?? d.structures[0]).dimensions.series; return dealt(Object.keys(d.dataSets[0].series).map((k) => k.split(':').map((i, n) => dims[n].values[i].id)), (k) => k.join('.')); }, open = (k) => { const at = pick(k.join('.'), k.length); return k.map((c, i) => (i === at ? '' : c)).join('.'); };
  const some = async (flows, address, take, put) => { const out = []; for (const f of flows) { const j = await json(address(f)); try { out.push(...keys(j).slice(0, take).map((k) => `${f}/${put(k)}`)); } catch { /* nothing in it, or too much to list */ } } return out; };
  const ONS = 'https://www.ons.gov.uk', EU = 'https://ec.europa.eu/eurostat/api/dissemination', IE = 'https://ws.cso.ie/public/api.restful/PxStat.Data.Cube_API', WB = 'https://api.worldbank.org/v2', CA = 'https://www150.statcan.gc.ca', BOC = 'https://www.bankofcanada.ca/valet', ECB = 'https://data-api.ecb.europa.eu/service/data', NO = 'https://data.norges-bank.no/api', DE = 'https://api.statistiken.bundesbank.de/rest', BR = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs', DBN = 'https://api.db.nomics.world/v22';
  return {
    ons: { called: 'Office for National Statistics, Britain', list: () => Array.from({ length: 9900 }, (_, i) => i), of: async (id) => { const uri = (await json(`https://api.beta.ons.gov.uk/v1/search?content_type=timeseries&limit=1&offset=${id}`))?.items?.[0]?.uri; return uri && { url: `${ONS}/generator?format=csv&uri=${uri}`, kind: 'ons', feed: `${ONS}${uri}/data` }; } },
    eurostat: { called: 'Eurostat', list: async () => [...new Set((await got(`${EU}/catalogue/toc/txt?lang=en`)).toString('utf8').split('\n').map((l) => l.split('\t').map((c) => c.replace(/"/g, '').trim())).filter((c) => c[2] === 'dataset' && Number(c[7]) >= 300 && Number(c[7]) <= 40000).map((c) => c[1]))], of: (id) => ({ url: `${EU}/sdmx/2.1/data/${id}?format=${pick(`form ${id}`, 2) ? 'TSV' : 'SDMX-CSV'}`, kind: 'stat', feed: `${EU}/statistics/1.0/data/${id}?format=JSON&lang=EN` }) },
    cso: { called: 'Central Statistics Office, Ireland', list: async () => (await json(`${IE}.ReadCollection`)).link.item.filter((i) => Object.entries(i.dimension).some(([k, d]) => /^TLIST/.test(k) && (d.category.index ?? []).length >= LEAST)).map((i) => i.extension?.matrix ?? i.href.match(/ReadDataset\/([^/]+)/)[1]), of: (id) => ({ url: `${IE}.ReadDataset/${id}/CSV/1.0/en`, kind: 'stat', feed: `${IE}.ReadDataset/${id}/JSON-stat/2.0/en` }) },
    worldbank: { called: 'World Bank', list: async () => (await json(`${WB}/indicator?format=json&per_page=5000&source=2`))[1].map((i) => i.id), of: (id) => ({ url: `${WB}/en/indicator/${id}?downloadformat=csv`, most: 1e6, zip: true, kind: 'bank', feed: `${WB}/country/all/indicator/${id}?format=json&per_page=30000` }) },
    statcan: { called: 'Statistics Canada', list: async () => (await json(`${CA}/t1/wds/rest/getAllCubesListLite`)).map((c) => c.productId), of: (id) => ({ url: `${CA}/n1/tbl/csv/${id}-eng.zip`, most: 4e5, zip: true, kind: 'vectors', feed: async (text) => {
      const v = [...new Set([...text.matchAll(/"v(\d+)"/g)].map((m) => Number(m[1])))], ask = (what, part, more) => json(`${CA}/t1/wds/rest/${what}`, { body: JSON.stringify(part.map((vectorId) => ({ vectorId, ...more }))) }); if (v.length === 0 || v.length > 900) return null;
      const units = Object.fromEntries((await json(`${CA}/t1/wds/rest/getCodeSets`)).object.uom.map((u) => [u.memberUomCode, u.memberUomEn])), data = [], info = [];
      for (let i = 0; i < v.length; i += 150) { data.push(...await ask('getDataFromVectorsAndLatestNPeriods', v.slice(i, i + 150), { latestN: 9999 })); info.push(...await ask('getSeriesInfoFromVector', v.slice(i, i + 150))); }
      return { data, info, units };
    } }) },
    canada: { called: 'Bank of Canada', list: async () => Object.keys((await json(`${BOC}/lists/groups/json`)).groups), of: (id) => ({ url: `${BOC}/observations/group/${id}/csv`, kind: 'valet', feed: `${BOC}/observations/group/${id}/json` }) },
    ecb: { called: 'European Central Bank', list: () => some(dealt(['BLS', 'BSI', 'CISS', 'EST', 'EXR', 'FM', 'FXI', 'ICP', 'ILM', 'IRS', 'LIG', 'MIR', 'RPP', 'SAFE', 'SEC', 'SPF', 'STS', 'TGB', 'TRD', 'WTS']).slice(0, 2 * many), (f) => `${ECB}/${f}?detail=serieskeysonly&format=jsondata`, 3, open), of: (id) => ({ url: `${ECB}/${id}?format=csvdata`, kind: 'sdmx', feed: `${ECB}/${id}?format=jsondata` }) },
    norges: { called: 'Norges Bank', list: async () => some((await json(`${NO}/dataflow/NB?format=sdmx-json`)).data.dataflows.map((d) => d.id), (f) => `${NO}/data/${f}?detail=serieskeysonly&format=sdmx-json`, 4, open), of: (id) => ({ url: `${NO}/data/${id}?format=csv&bom=include&locale=en`, kind: 'sdmx', feed: `${NO}/data/${id}?format=sdmx-json&locale=en` }) },
    bundesbank: { called: 'Deutsche Bundesbank', list: async () => some(dealt([...(await got(`${DE}/metadata/dataflow/BBK`)).toString('utf8').matchAll(/<structure:Dataflow [^>]*\bid="([^"]+)"/g)].map((m) => m[1])).slice(0, 3 * many), (f) => `${DE}/data/${f}?detail=serieskeyonly&format=sdmx_json`, 2, (k) => k.join('.')), of: (id) => ({ url: `${DE}/download/${id}?format=csv&lang=en`, kind: 'sdmx', feed: `${DE}/data/${id}?format=sdmx_json&lang=en` }) },
    brazil: { called: 'Banco Central do Brasil', list: () => Array.from({ length: 29000 }, (_, i) => i + 1), of: (id) => { const from = (as) => `${BR}.${id}/dados?formato=${as}&dataInicial=01/01/2017&dataFinal=30/11/2026`; return { url: from('csv'), kind: 'sgs', feed: from('json') }; } },
    dbnomics: { called: 'DBnomics, which hands on some ninety offices’ data', list: async () => {
      const out = [];
      for (const c of dealt((await json(`${DBN}/providers`)).providers.docs.map((d) => d.code)).slice(0, 3 * many)) { const n = (await json(`${DBN}/datasets/${c}?limit=1`))?.datasets?.num_found, d = n && (await json(`${DBN}/datasets/${c}?limit=1&offset=${pick(c, n)}`))?.datasets?.docs?.[0]; if (d) out.push(`${c}/${d.code}`); }
      return out;
    }, of: (id) => { const q = `${DBN}/series/${id.split('/').map(encodeURIComponent).join('/')}?limit=${2 + pick(id, 19)}&observations=1`; return { url: `${q}&format=csv`, kind: 'nomics', feed: `${q}&metadata=false` }; } },
  };
};

export async function draw(office, seed, many) {
  const o = OFFICES(seed, many)[office], list = await Promise.resolve().then(o.list).catch(() => []), order = list.map((id) => [createHash('sha256').update(`${seed}|${id}`).digest('hex'), String(id)]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]), files = [], passed = {};
  const one = async (id) => {
    const f = await o.of(id); if (!f) return 'no such entry';
    const raw = await got(f.url, { most: f.most ?? MOST }); if (raw === null) return 'no file, or one over the limit';
    let body; try { body = f.zip ? table(raw) : raw; } catch { return 'no table in its zip'; } if (body.length > MOST) return 'no file, or one over the limit';
    const feed = await (typeof f.feed === 'string' ? json(f.feed) : f.feed(body.toString('utf8')).catch(() => null)); if (feed === null) return 'its feed does not answer';
    const all = key(f.kind, feed); if (all === null) return 'a period in its feed is in no calendar'; if (!all.some((s) => s.points.length >= LEAST)) return `no series of ${LEAST} dates`;
    files.push({ id, url: f.url, kind: f.kind, raw, feed }); return null;
  };
  // an entry that is not there costs nothing; one after another that cannot be used ends the draw, or an office that is out would hold it for ever
  for (let i = 0, lost = 0; i < order.length && files.length < many && lost < 14 * many; i++) { const why = await one(order[i]); if (why !== null) { passed[why] = (passed[why] ?? 0) + 1; lost++; } await wait(250); }
  return { listed: list.length, files, passed };
}
