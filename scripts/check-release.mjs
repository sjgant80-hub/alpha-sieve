// check-release.mjs — a visitor comes back after a new release. Two releases are made from the built page, each with a mark
// in its main thread and one in its workers, and served one after the other from a server that can also be slow or gone.
// Every visit has to run on one release from top to bottom: never a new page on old kernels, never the other way round.
//   node scripts/check-release.mjs
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { openChrome } from '../vendor/konomi-colony/scripts/chrome.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const print = (b) => createHash('sha256').update(b).digest('hex').slice(0, 16), read = (f) => readFileSync(f, 'utf8');
function release(n) {
  const word = (who) => `\nfetch('/__at/${who}=${n}@' + Math.round(performance.timeOrigin), { method: 'POST' }).catch(() => 0);\n`, main = read('page/tell.mjs') + word('main'), crew = read('page/worker.mjs') + word('worker'), html = read('index.html').replace('<title>', `<meta name="round" content="${n}"><title>`);
  const swap = (sw, f, text) => sw.replace(new RegExp(`('${f.replace(/[.]/g, '\\.')}': )'[0-9a-f]{16}'`), `$1'${print(text)}'`);
  let sw = read('sw.js').replace(/(PAGE = )'[0-9a-f]{16}'/, `$1'${print(html)}'`).replace(/(VERSION = 'alpha-sieve-)[^']+/, `$1${n}`); sw = swap(swap(sw, 'page/tell.mjs', main), 'page/worker.mjs', crew);
  return { 'page/tell.mjs': main, 'page/worker.mjs': crew, 'index.html': html, 'sw.js': sw };
}
const releases = { 1: release(1), 2: release(2) }; let now = 1, slow = 0, gone = false, marks = [];
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), path = decodeURIComponent(url.pathname).slice(1) || 'index.html';
  if (path.startsWith('__at/')) { const [who, born] = path.slice(5).split('@'); marks.push({ who, born: Number(born), page: req.headers.referer || '' }); res.writeHead(204); return res.end(); }
  if (gone) return req.socket.destroy();
  if (slow) await new Promise((r) => setTimeout(r, slow));
  const f = normalize(join(process.cwd(), path)), body = releases[now][path] ?? (f.startsWith(process.cwd()) && existsSync(f) ? readFileSync(f) : null);
  if (body === null) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'max-age=600' }); res.end(body);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const at = `http://127.0.0.1:${server.address().port}/`, chrome = await openChrome({ args: ['--disable-gpu'], width: 1200, height: 800 }); let bad = 0;
try {
  const visit = async (name, want, settle) => {
    // a page or a worker says which release it is, and when it was born: a word that was still on its way when the visit before was closed belongs to that visit
    marks = []; const from = Date.now(), p = await chrome.page(at, {}), own = () => marks.filter((m) => m.born >= from - 50).map((m) => m.who);
    while (Date.now() - from < 40000 && !(own().some((m) => m.startsWith('main')) && own().filter((m) => m.startsWith('worker')).length >= 2)) await p.sleep(100);
    if (settle) await p.eval(`navigator.serviceWorker.ready.then(async () => { for (let i = 0; i < 600; i++) { const names = await caches.keys(); if (names.length === 1 && names[0] === 'alpha-sieve-${settle}' && !(await navigator.serviceWorker.getRegistration()).installing) return 1; await new Promise((r) => setTimeout(r, 100)); } throw new Error('the kept set never became release ${settle}: ' + (await caches.keys())); })`, 90000);
    await p.sleep(300); const html = await p.eval("document.querySelector('meta[name=round]').content"), late = marks.length - own().length, seen = [`page=${html}`, ...new Set(own())].sort(), ok = seen.length === 3 && seen.every((s) => s.endsWith(`=${want}`));
    if (!ok) bad++; console.log(`${ok ? '  pass ' : '  FAIL '} ${name}: ${seen.join(', ')}${late ? ` (and ${late} late from the visit before: ${marks.filter((m) => m.born < from - 50).map((m) => `${m.who}, born ${((from - m.born) / 1000).toFixed(1)} s before it`).join('; ')})` : ''}`); await p.close();
  };
  await visit('a first visit runs release 1 and keeps it', 1, 1);
  gone = true; await visit('with the server gone, release 1 throughout', 1); gone = false;
  now = 2; slow = 6000; await visit('release 2 is out and the line is too slow to say so: release 1 throughout', 1); slow = 0;
  await visit('release 2 is out: the next visit runs release 2 throughout, at once, and keeps it', 2, 2);
  gone = true; await visit('with the server gone again, release 2 throughout', 2);
} catch (e) { bad++; console.error(`  FAIL  ${e.message}`); } finally { await chrome.close(); server.closeAllConnections(); server.close(); }
if (bad) { console.error(`\n${bad} of these did not hold`); process.exitCode = 1; }
