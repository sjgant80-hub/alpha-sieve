// sw.js — keeps the page working with the network off, and keeps every visit on one release. Opening the page asks the
// network first. If the page that comes back is the one kept here, everything else comes from the kept set, at once. If it
// is newer, everything else comes from the network until the new set has been kept. No visit runs a new page on old
// kernels. Every file is checked against the build as it is kept, and nothing outside this folder is ever asked for.
const VERSION = 'alpha-sieve-e3cab1d31108166a-962d8be4', PAGE = '962d8be45fe6ba79';
const SHELL = {
  'verify.mjs': '648dfa9048cc3e9f',
  'manifest.webmanifest': 'b07c7167fd8decf6',
  'page/costs.mjs': 'b6ff235aead23f80',
  'page/draw.mjs': 'e9673e9842cc5eda',
  'page/pulse.mjs': '29b348ef12bcce25',
  'page/reading.mjs': '85bfe1bc707a1fa0',
  'page/tell.mjs': 'd2a040574612adcf',
  'page/worker.mjs': '3b24e16c2784ceaf',
  'src/accounts.mjs': '33443ada099e20ce',
  'src/apart.mjs': '0aedf4a26f44b21c',
  'src/calendar.mjs': '5f96d782154c5d5d',
  'src/calm.mjs': 'd763fc91db6254d1',
  'src/carry.mjs': 'c4eb8e90e1d18891',
  'src/clock.mjs': '24fa758f46690727',
  'src/control.mjs': 'e09480d669d2b29c',
  'src/cost.mjs': 'fc277382a9fc3066',
  'src/dial.mjs': '31c801be7c5cfabb',
  'src/drop.mjs': '37aabd81d37c58e9',
  'src/enough.mjs': 'd8889443e23e9034',
  'src/even.mjs': 'ccce397f7f0708f5',
  'src/export.mjs': '8ab3203a37120981',
  'src/filing.mjs': '9ac5e1fc3f04637e',
  'src/fourier.mjs': 'c28f37ab810e821f',
  'src/gate.mjs': '1b23b5605de9aa67',
  'src/instrument.mjs': '5346f9d9a69e0443',
  'src/ladder.mjs': '3c70557272627322',
  'src/moves.mjs': '9b2e25a92c8c57a1',
  'src/nulls.mjs': '3a5b44fca0d6b233',
  'src/open.mjs': 'c70aac905f9e4956',
  'src/printed.mjs': '6f2856825e2b926f',
  'src/pulse.mjs': '7f7e44ba32eefbff',
  'src/readers.mjs': 'efbf7d51df6e525d',
  'src/receipt.mjs': 'c1be0ba6324b3be9',
  'src/receipt2.mjs': '8fd73fe5c4f61d25',
  'src/rigid.mjs': 'd0f4e292eab34d00',
  'src/round.mjs': 'c81d6c3d8b8ec639',
  'src/rules.mjs': '3d016b2cb3ea3366',
  'src/rules2.mjs': '94571bf6800f37f9',
  'src/rulings.mjs': '6aa51426d964a630',
  'src/rulings2.mjs': '812dec6c7f5a5672',
  'src/rulings3.mjs': '94065d3a7eda5d81',
  'src/rulings4.mjs': 'f4094e48a572af63',
  'src/rulings5.mjs': 'ca751235901644c6',
  'src/series.mjs': 'aabc337df10b3c57',
  'src/size.mjs': '30c354125b04f104',
  'src/spectrum.mjs': 'e61099bc63c4d82e',
  'src/strict.mjs': '46d4357e5e8451bc',
  'src/table.mjs': '8e37db41ab2e4b20',
  'src/trial.mjs': 'd7f98e96e2eaf0d1',
  'src/wall.mjs': '8f7bd32b69c646f0',
  'src/when.mjs': '8777dcc866677812',
  'src/whose.mjs': 'af8f4138a02823a8',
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
  'vendor/fifth-number/src/look5.mjs': '1d5681b7504ab391',
  'vendor/fifth-number/src/numvar.mjs': 'd9dfcaf2005394da',
  'vendor/fifth-number/src/pin.mjs': 'e17ac5566bbad064',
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
  'data/run-5.json': 'c437c09bf35a8866',
  'data/run-4.json': '8056426798b5c848',
  'data/run-3.json': '4ba4b7cedbfe6801',
  'data/run-3-rehearsal.json': 'ea204517947c142b',
  'data/run-2.json': '4780a7e61b2ecf2c',
  'data/run.json': '7add6ced0b8350dc',
  'data/after.json': 'a527f7c6b46c9f0d',
  'data/gates.json': 'bb935d58888bcd53',
  'data/prices.json': '49455e22a68fd1f4',
  'data/publishers.json': '809dabc3bcd495e9',
  'data/steady.json': '3e0bf2d84bb5c997',
  'data/textbook.json': '4d762dc05438b638',
  'data/rolls.json': '919f9ba2036d8cd8',
  'data/missed.json': 'bbc316c73159e456',
  'data/lamp.json': 'c0af5d8965f21331',
  'data/sources-3.json': '19bdd9d7f45c34bc',
  'data/sources-2.json': '4502b0b398c75e9e',
  'data/sources.json': 'cca337eb433ff2a2',
  'SEAL-5.json': '61f6c2560d1d1f6a',
  'SEAL-4.json': '80c9447dfefafc23',
  'SEAL-3.json': '7341b00ec6aec8af',
  'SEAL-2.json': '3473b89f1f78da94',
  'SEAL.json': 'ef348bb9c935ee45',
  'CLAIMS-5.md': 'f451e1f81a675cd3',
  'CLAIMS-4.md': '9a74cd02ffd411c7',
  'CLAIMS-3.md': '9def544b11222844',
  'CLAIMS-2.md': 'a73bf6a03e5a4e3b',
  'CLAIMS.md': '7529528aaafc5cc9',
  'data/example/gb-power.sieve': '0e98dd320eb1f81d',
  'data/example/hashes.json': '19d8f747820dd835',
  'data/series/aud.csv': 'd629fc9b46d3704c',
  'data/series/bofa-deposits.csv': '31324f12327ad665',
  'data/series/de-power.csv': 'ff1d2dc23b8be470',
  'data/series/de-production.csv': '2cf114e2f54d2f8b',
  'data/series/estr-volume.csv': '118b3463f7dd0381',
  'data/series/eu-prices.csv': 'acd4dd562e418e5d',
  'data/series/eu10y.csv': '257de39322f8d50c',
  'data/series/euro-positions.csv': '2031b7370c0ee025',
  'data/series/eurusd.csv': 'd2271cecb7541668',
  'data/series/frost-deposits.csv': '18a87f46f7228ae3',
  'data/series/gas-storage.csv': '88281fdefb91104b',
  'data/series/gasoline-use.csv': '9d2b48893933ce24',
  'data/series/gb-demand.csv': 'f7c086c58a9506d6',
  'data/series/gb-power.csv': '9c6f4b251286a26d',
  'data/series/gb-trades.csv': '16d3294ccc4045f3',
  'data/series/gold-positions.csv': 'bd8466d97a454129',
  'data/series/heating-oil.csv': '6ac7b8d562cdaac4',
  'data/series/henry-hub.csv': '5960a2a3fcd1c5e1',
  'data/series/it-production.csv': '6db55ad122302abb',
  'data/series/jpmorgan-deposits.csv': '3f3bbb557ccae002',
  'data/series/mxn.csv': '8760b91e66999034',
  'data/series/nz-power.csv': 'f10898699c5b7f58',
  'data/series/pnc-deposits.csv': 'ccc155be1274c267',
  'data/series/propane.csv': '02a2c6e104642036',
  'data/series/uk-borrowing.csv': 'd688319685e85f41',
  'data/series/uk-pay.csv': '55cf0eb81f5ff4bd',
  'data/series/uk-retail.csv': 'acc9211fe63cdfbd',
  'data/series/uk-trade.csv': 'ccf8f0f0d5d84256',
  'data/series/us-cash.csv': 'a29cb38105a17aa5',
  'data/series/us-claims.csv': 'f6a752626cc3096d',
  'data/series/us-cpi.csv': 'f6db628852b6dc4c',
  'data/series/us-debt.csv': 'a0e7b519b5d15c59',
  'data/series/us-gasoline.csv': '427721dfcf5475d1',
  'data/series/us-housing-starts.csv': 'ad0c0912b1d9c877',
  'data/series/us-payrolls.csv': 'aa00c36be51c7b47',
  'data/series/us-production.csv': 'e6ea3562ebfe6810',
  'data/series/us-unemployment.csv': '83267876d52b9b69',
  'data/series/us10y.csv': 'd9484ed287ccb69d',
  'data/series/usbank-deposits.csv': '8e02f5d9e18e127b',
  'data/series/usdjpy.csv': 'e44cba0410186aef',
  'data/series/wells-deposits.csv': '70891ccc0dcf15d9',
  'data/series/wti.csv': '152a62af12aa7514',
  'data/series/zar.csv': 'bb1770b2268ee4e0',
  'data/filings/fdic-2024.pdf': 'dbf2d99755600641',
  'paper/alpha-sieve-brochure.pdf': 'e4ae11afe4849ee3',
  'paper/alpha-sieve-paper.pdf': 'b8444ca14373a4b5',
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
