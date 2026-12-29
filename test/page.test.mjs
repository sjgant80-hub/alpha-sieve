import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { files } from '../scripts/make-page.mjs';
import { graph } from '../scripts/bundle.mjs';
import STANDARD from '../vendor/house/standard.mjs';

const read = (p) => readFileSync(p, 'utf8').split('\r\n').join('\n');
const page = read('index.html'), app = read('page/app.mjs'), body = page.slice(page.indexOf('<body>'), page.indexOf('<script type="application/json"'));

test('the page, the offline worker, the manifest and the verifier are exactly the build of their sources and the record', () => {
  for (const [f, s] of Object.entries(files())) assert.equal(read(f), s, `${f}: run node scripts/make-page.mjs`);
});

test('the page meets the house standard: the ship gate', () => {
  const r = STANDARD.check(page);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join(' | '));
});

test('nothing on the page is dead: every control is wired, and every link has somewhere to go', () => {
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]), lists = ['sources', 'sources-2', 'sources-3'].map((f) => JSON.parse(read(`data/${f}.json`))), known = lists.flatMap((l) => [...l.series, ...(l.filings || [])]).map((s) => s.id);
  for (const m of body.matchAll(/<(?:button|select|input)\b[^>]*>/g)) {
    const id = (m[0].match(/\sid="([^"]+)"/) || [])[1];
    if (id) assert.ok(app.includes(`$('${id}').addEventListener(`), `#${id} does nothing`);
    else assert.ok(/class="stop|data-open="|data-desk="/.test(m[0]), `a control with no id and no job: ${m[0]}`);
  }
  for (const m of body.matchAll(/data-open="([^"]+)"/g)) assert.ok(known.includes(m[1]), `${m[1]} is not a series here`);
  for (const m of body.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), `a link goes to #${m[1]}, which is not on the page`);
  for (const m of body.matchAll(/href="([^"#][^"]*)"/g)) assert.ok(/^https:/.test(m[1]) || existsSync(m[1]), `a link goes to ${m[1]}, which is not in the repository`);
  assert.equal(new Set(ids).size, ids.length, 'an id is used twice');
});

test('the script asks for nothing that is not on the page', () => {
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const m of app.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(m[1]), `the script looks for #${m[1]}`);
  for (const m of app.matchAll(/\b(?:say|html)\('([^']+)'/g)) assert.ok(ids.includes(m[1]), `the script writes to #${m[1]}`);
});

test('the browser itself is told to refuse every other address, and runs only the scripts that were built', () => {
  const csp = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1], rules = Object.fromEntries(csp.split('; ').map((r) => [r.split(' ')[0], r.split(' ').slice(1)]));
  assert.deepEqual(rules['default-src'], ["'none'"]); assert.deepEqual(rules['connect-src'], ["'self'"]); assert.deepEqual(rules['form-action'], ["'none'"]); assert.deepEqual(rules['worker-src'], ["'self'"]);
  const inline = [...page.matchAll(/<script type="(?:importmap|module)">([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  assert.equal(inline.length, 2); assert.deepEqual(rules['script-src'], ["'self'", ...inline]);
  for (const s of Object.values(rules).flat()) assert.ok(!/https?:|\*/.test(s), `the policy lets in ${s}`);
  const loads = [...page.matchAll(/\ssrc="([^"]+)"|url\('([^']+)'\)|<link[^>]*href="([^"]+)"/g)].map((m) => m[1] || m[2] || m[3]);
  for (const f of loads) assert.ok(!/^(?:https?:)?\/\//.test(f) && existsSync(f), `the page loads ${f}`);
});

test('no file the page runs can reach another machine, and there is no order path anywhere', () => {
  const run = [...new Set([...[...app.matchAll(/from '\.\/([^']+)'/g)].flatMap((m) => graph(m[1])), ...graph('page/worker.mjs'), 'page/sw.js'])];
  for (const f of [...run, 'page/app.mjs', 'verify.mjs']) {
    const code = read(f);
    for (const word of ['XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'RTCPeerConnection', 'importScripts']) assert.ok(!code.includes(`${word}(`) && !code.includes(`new ${word}`), `${f} uses ${word}`);
    if (!['page/app.mjs', 'page/sw.js'].includes(f)) assert.ok(!/\bfetch\(/.test(code), `${f} fetches`);
    assert.ok(!/api[_-]?key|placeOrder|submitOrder|broker/i.test(code), `${f} speaks of orders or credentials`);
  }
  for (const m of app.matchAll(/fetch\(([^)]*)\)/g)) assert.ok(['p', 'path'].includes(m[1]), `the page fetches ${m[1]}`);
});

test('round one’s files that came through FRED are their publishers’ own numbers, compared as the files they are here', () => {
  const said = spawnSync(process.execPath, ['scripts/publishers.mjs', '--check'], { encoding: 'utf8' }); assert.equal(said.status, 0, said.stderr);
  for (const x of JSON.parse(read('data/publishers.json')).files) assert.equal(x.same, x.rows, x.id);
});
test('everything the page needs is kept for offline use, and every kept file is here', () => {
  const sw = read('sw.js'), prints = Object.fromEntries([...sw.matchAll(/^ {2}'([^']+)': '([0-9a-f]{16})',$/gm)].map((m) => [m[1], m[2]])), kept = Object.keys(prints), print = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 16), need = [...new Set([...[...app.matchAll(/from '\.\/([^']+)'/g)].flatMap((m) => graph(m[1])), ...graph('page/worker.mjs')])];
  for (const f of need) assert.ok(kept.includes(f), `${f} is not kept`);
  for (const f of kept) assert.equal(prints[f], print(f), `${f} is kept under another file's print`);
  assert.equal(sw.match(/PAGE = '([0-9a-f]{16})'/)[1], print('index.html'), 'the offline worker does not know this page');
  assert.ok(kept.includes('verify.mjs') && kept.includes('data/example/gb-power.sieve') && kept.includes('data/series/gb-power.csv'));
});
