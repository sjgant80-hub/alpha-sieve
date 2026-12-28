// sw.js — keeps the page working with the network off, and keeps every visit on one release. Opening the page asks the
// network first. If the page that comes back is the one kept here, everything else comes from the kept set, at once. If it
// is newer, everything else comes from the network until the new set has been kept. No visit runs a new page on old
// kernels. Every file is checked against the build as it is kept, and nothing outside this folder is ever asked for.
const VERSION = '@version', PAGE = '@page';
const SHELL = {/*SHELL*/};   // each file, and how its SHA-256 begins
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
