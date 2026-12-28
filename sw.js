// sw.js — keeps the page working with the network off, and keeps every visit on one release. Opening the page asks the
// network first. If the page that comes back is the one kept here, everything else comes from the kept set, at once. If it
// is newer, everything else comes from the network until the new set has been kept. No visit runs a new page on old
// kernels. Every file is checked against the build as it is kept, and nothing outside this folder is ever asked for.
const VERSION = 'alpha-sieve-85cd100ce7d474ae-8bc9ba02', PAGE = '8bc9ba02895d922a';
const SHELL = {
  'verify.mjs': '1cb2924a0015c78e',
  'manifest.webmanifest': 'b07c7167fd8decf6',
  'page/costs.mjs': '136d7dd1af007385',
  'page/draw.mjs': 'e9673e9842cc5eda',
  'page/tell.mjs': '0b56d616e1222cf9',
  'page/worker.mjs': 'c30a2c2fc8031a9b',
  'src/calm.mjs': 'd763fc91db6254d1',
  'src/carry.mjs': 'c4eb8e90e1d18891',
  'src/clock.mjs': '24fa758f46690727',
  'src/control.mjs': 'e09480d669d2b29c',
  'src/cost.mjs': 'fc277382a9fc3066',
  'src/dial.mjs': '31c801be7c5cfabb',
  'src/drop.mjs': '5a5781089a21c55d',
  'src/export.mjs': '8ab3203a37120981',
  'src/filing.mjs': '9ac5e1fc3f04637e',
  'src/fourier.mjs': 'c28f37ab810e821f',
  'src/gate.mjs': '1b23b5605de9aa67',
  'src/instrument.mjs': '5346f9d9a69e0443',
  'src/ladder.mjs': '755a21f4f108beae',
  'src/moves.mjs': '9b2e25a92c8c57a1',
  'src/nulls.mjs': '3a5b44fca0d6b233',
  'src/readers.mjs': 'efbf7d51df6e525d',
  'src/receipt.mjs': 'c1be0ba6324b3be9',
  'src/round.mjs': 'c81d6c3d8b8ec639',
  'src/rules.mjs': '3d016b2cb3ea3366',
  'src/rulings.mjs': '6aa51426d964a630',
  'src/series.mjs': 'aabc337df10b3c57',
  'src/spectrum.mjs': 'e61099bc63c4d82e',
  'src/strict.mjs': 'befbaf4b4173897e',
  'src/table.mjs': '8e37db41ab2e4b20',
  'src/trial.mjs': 'd7f98e96e2eaf0d1',
  'src/wall.mjs': '8f7bd32b69c646f0',
  'src/when.mjs': '8777dcc866677812',
  'vendor/ai-sovereign-identity/mldsa44.mjs': '3e7c3f14db9eac1c',
  'vendor/docdec/inflate.mjs': 'c8bdc18b3dd25836',
  'vendor/docdec/pdffont.mjs': 'eda92fb8e374cc5b',
  'vendor/docdec/pdfsyntax.mjs': '58e9796d6f9b2c6a',
  'vendor/docdec/pdftext.mjs': 'ea6d05e901726ff0',
  'vendor/dual-map/hash.mjs': 'e7fc2544597006b3',
  'vendor/fifth-number/src/cd.mjs': '09e55382e0a46bb8',
  'vendor/fifth-number/src/design.mjs': 'a263285ad4d67e22',
  'vendor/fifth-number/src/explicit.mjs': '52f97e79e2f9d0d0',
  'vendor/fifth-number/src/look2.mjs': '8bf89d79488fb318',
  'vendor/fifth-number/src/look3.mjs': 'cf6d2ca4c2148865',
  'vendor/fifth-number/src/primecut.mjs': '456a853f79fe62e0',
  'vendor/fifth-number/src/primes.mjs': '48b84141b86f8c3e',
  'vendor/fifth-number/src/quasi.mjs': '469315a7c68d9f8a',
  'vendor/fifth-number/src/rat.mjs': '4be41a4b002ae4ba',
  'vendor/fifth-number/src/repel.mjs': '66e46a5a4dce2ad4',
  'vendor/fifth-number/src/rival.mjs': 'fa059b05368434c0',
  'vendor/fifth-number/src/rng.mjs': '7ec0df4f6162e4b8',
  'vendor/fifth-number/src/sampling.mjs': 'bd55e0a13b00eff8',
  'vendor/fifth-number/src/seam.mjs': '7d7578d12f5111eb',
  'vendor/fifth-number/src/train.mjs': '0e82d18c34f65345',
  'vendor/fifth-number/src/value.mjs': 'e9f24730d2d8668a',
  'vendor/fifth-number/src/zerodiv.mjs': 'e24da4f8752904ed',
  'vendor/fifth-number/src/zeta.mjs': '3ec446e6a0a3a3fe',
  'vendor/house/crystal.js': 'c165c90a3b964c70',
  'vendor/house/house.js': '8afae023907be784',
  'vendor/konomi-colony/kernel/dice.mjs': '2e319e9a8861fc0c',
  'vendor/konomi-colony/vendor/world-engine/dice-core.mjs': '19113671a2b8dc1f',
  'vendor/light/codec.mjs': '4f018272a05989fe',
  'vendor/light/sha256.mjs': 'cf60afffd36df071',
  'vendor/light/vault.mjs': '827cc46f9782911a',
  'vendor/seed-laptop/office.mjs': 'cd922ec0ebf2cc8a',
  'vendor/seed-laptop/xml.mjs': '09b26042f87beae8',
  'vendor/seed-laptop/zip.mjs': '9e77d5cf3a22d077',
  'vendor/fonts/fraunces/files/fraunces-latin-full-italic.woff2': '04a14ea380db53a3',
  'vendor/fonts/fraunces/files/fraunces-latin-full-normal.woff2': '7e744849028e2219',
  'vendor/fonts/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2': 'e9201eddf1d41d0b',
  'vendor/fonts/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2': '18be452724bfdc23',
  'icon.svg': 'b105195bc8d5eb0b',
  'data/run.json': '7add6ced0b8350dc',
  'data/after.json': '0d3702f4bf269351',
  'data/gates.json': '97805cc6c7009b64',
  'data/prices.json': '49455e22a68fd1f4',
  'data/sources.json': 'cca337eb433ff2a2',
  'SEAL.json': 'ef348bb9c935ee45',
  'CLAIMS.md': '7529528aaafc5cc9',
  'data/example/gb-power.sieve': '7033b4f55658c2a1',
  'data/example/hashes.json': '01e886ab4bba4806',
  'data/series/bofa-deposits.csv': '31324f12327ad665',
  'data/series/de-power.csv': 'ff1d2dc23b8be470',
  'data/series/eurusd.csv': 'd2271cecb7541668',
  'data/series/frost-deposits.csv': '18a87f46f7228ae3',
  'data/series/gb-power.csv': '9c6f4b251286a26d',
  'data/series/henry-hub.csv': '5960a2a3fcd1c5e1',
  'data/series/jpmorgan-deposits.csv': '3f3bbb557ccae002',
  'data/series/uk-retail.csv': 'acc9211fe63cdfbd',
  'data/series/us-cpi.csv': 'f6db628852b6dc4c',
  'data/series/us-gasoline.csv': '427721dfcf5475d1',
  'data/series/us-housing-starts.csv': 'ad0c0912b1d9c877',
  'data/series/us-payrolls.csv': 'aa00c36be51c7b47',
  'data/series/us-production.csv': 'e6ea3562ebfe6810',
  'data/series/us-unemployment.csv': '83267876d52b9b69',
  'data/series/us10y.csv': 'd9484ed287ccb69d',
  'data/series/usdjpy.csv': 'e44cba0410186aef',
  'data/series/wells-deposits.csv': '70891ccc0dcf15d9',
  'data/series/wti.csv': '152a62af12aa7514',
  'data/filings/fdic-2024.pdf': 'dbf2d99755600641',
  'paper/alpha-sieve-brochure.pdf': 'b851e0030801b522',
  'paper/alpha-sieve-paper.pdf': 'b688f60a49f77317',
};   // each file, and how its SHA-256 begins
const here = (f) => new URL(f, self.registration.scope).href, HOME = [here('./'), here('index.html')], own = new Set(Object.keys(SHELL).map(here));
const print = async (r) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer())), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
const kept = async (key) => (await caches.open(VERSION)).match(HOME.includes(key) ? HOME[0] : key), later = (ms) => new Promise((ok) => setTimeout(ok, ms));
const going = new Map();
let release = null;   // 'same': the page on show is the one kept here · 'newer': it is not · null: this worker has not seen it opened

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await Promise.all(Object.entries({ './': PAGE, ...SHELL }).map(async ([f, want]) => {
    const r = await fetch(here(f), { cache: 'no-cache' });
    if (!r.ok || (await print(r)) !== want) throw new Error(`${f} is not the file of this release yet`);
    await c.put(here(f), r);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('alpha-sieve-') && name !== VERSION) await caches.delete(name);
  await self.clients.claim();
})()));

// one question to the network for each file, however many workers want it at once, within one opening of the page
function ask(key) {
  if (!going.has(key)) { going.set(key, fetch(key, { cache: 'no-cache' })); later(30000).then(() => going.delete(key)); }
  return going.get(key).then((r) => r.clone());
}
async function page() {
  going.clear();   // each opening asks afresh: an answer left over from the visit before can be of the release before
  const fresh = fetch(HOME[0], { cache: 'no-cache' }).then((r) => (r.ok ? r : null), () => null), r = (await Promise.race([fresh, later(4000)])) || (await kept(HOME[0])) || (await fresh);
  if (!r) return Response.error();
  release = (await print(r)) === PAGE ? 'same' : 'newer';
  return r;
}
async function file(key, e) {
  if (release === 'same') { const copy = await kept(key); if (copy) return copy; }
  const fresh = ask(key).catch(() => null), r = await (release === null ? Promise.race([fresh, later(4000)]) : fresh);
  if (r && r.ok && !own.has(key)) { const copy = r.clone(); e.waitUntil(caches.open(VERSION).then((c) => c.put(key, copy))); }
  return r && r.ok ? r : (await kept(key)) || (await fresh) || Response.error();
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), key = url.origin + url.pathname;
  if (e.request.method !== 'GET' || !key.startsWith(self.registration.scope)) return;
  e.respondWith(e.request.mode === 'navigate' && HOME.includes(key) ? page() : file(key, e));
});
