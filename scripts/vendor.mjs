// vendor.mjs — the organs this build stands on, copied byte for byte from one named commit of each public repository and
// pinned by SHA-256 in vendor/ORGANS.json. Nothing in vendor/ is edited: the test and CI refuse a changed byte.
//   node scripts/vendor.mjs --from <folder holding the clones>     copy again from the pinned commits
//   node scripts/vendor.mjs --check                                every vendored file still has the bytes it was pinned at
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const same = (list) => list.map((f) => [f, f]);
export const ORGANS = [
  { organ: 'fifth-number', repo: 'sjgant80-hub/fifth-number', commit: '9d8222392e0206fd044aded048468fcb65b1ef78', into: 'vendor/fifth-number', role: 'the engine: the one-dial spectrum, the dial selector, the rigidity layer, the refusal seam and the voter',
    files: same(['LEDGER.md', 'LICENSE', ...['cd', 'design', 'explicit', 'look2', 'look3', 'look5', 'numvar', 'pin', 'primecut', 'primes', 'quasi', 'rat', 'repel', 'rival', 'rng', 'sampling', 'seam', 'train', 'value', 'zerodiv', 'zeta'].map((n) => `src/${n}.mjs`)]) },
  { organ: 'dual-map', repo: 'sjgant80-hub/dual-map', commit: '8764769c6fda1ebf8ad93040c446333ea7a1a8ba', into: 'vendor/dual-map', role: 'the sealed receipt: canonical JSON, SHA-256 and the offline verifier shape', files: same(['hash.mjs', 'LICENSE']) },
  { organ: 'docdec', repo: 'sjgant80-hub/sovereign-law', commit: '9a2df3d4034b90082ca6d91181f2a47aa4936f5d', into: 'vendor/docdec', role: 'reads a PDF filing on the reader\'s own machine and names every page it cannot read',
    files: [...['inflate', 'pdffont', 'pdfsyntax', 'pdftext'].map((n) => [`kernels/defensible/src/${n}.mjs`, `${n}.mjs`]), ['LICENSE', 'LICENSE']] },
  { organ: 'seed-laptop', repo: 'sjgant80-hub/seed-laptop', commit: '9fc699292d641da36e4ab8dbd9e739b62c1d2b81', into: 'vendor/seed-laptop', role: 'reads Word filings and Excel price tables', files: [...['zip.mjs', 'xml.mjs', 'office.mjs', 'package.json'].map((n) => [`src/parse/${n}`, n]), ['LICENSE', 'LICENSE']] },
  { organ: 'konomi-colony', repo: 'sjgant80-hub/konomi-colony', commit: '260e7c39f89251fdd857a7cb1fb476e1f7ebc87c', into: 'vendor/konomi-colony', role: 'the deterministic dice, the konomi-mesh device ladder rungs, and the Chrome driver the page tests use',
    files: same(['kernel/dice.mjs', 'vendor/world-engine/dice-core.mjs', 'vendor/konomi-mesh/rungs.json', 'vendor/live-weights/browser.mjs', 'scripts/chrome.mjs', 'scripts/serve.mjs', 'LICENSE']) },
  { organ: 'ai-sovereign-identity', repo: 'sjgant80-hub/ai-sovereign-identity', commit: 'b9af64a16cfa93ed5abf922a00a879c363bf1433', into: 'vendor/ai-sovereign-identity', role: 'the signature on every receipt: ML-DSA-44 (FIPS 204), safe against quantum computers', files: [['vendor/pq/mldsa44.mjs', 'mldsa44.mjs'], ['vendor/pq/LICENSE-noble', 'LICENSE-noble'], ['vendor/pq/README.md', 'README.md'], ['LICENSE', 'LICENSE']] },
  { organ: 'witness', repo: 'sjgant80-hub/konomi-colony', commit: '260e7c39f89251fdd857a7cb1fb476e1f7ebc87c', into: 'vendor/witness', role: 'the mutation gate (witness v0.6)', files: ['witness.mjs', 'runner.mjs', 'SOURCE.json'].map((n) => [`vendor/witness/${n}`, n]) },
];

if (process.argv[1] && process.argv[1].endsWith('vendor.mjs')) {
  const at = process.argv.indexOf('--from');
  if (process.argv.includes('--check')) {
    const j = JSON.parse(readFileSync('vendor/ORGANS.json', 'utf8')), bad = [];
    let n = 0;
    for (const o of j.organs) for (const f of o.files) { n++; const p = `${o.into}/${f.file}`; if (!existsSync(p) || sha(readFileSync(p)) !== f.sha256) bad.push(p); }
    console.log(bad.length ? `changed since they were pinned: ${bad.join(', ')}` : `all ${n} vendored files have the bytes they were pinned at`);
    process.exit(bad.length ? 1 : 0);
  }
  if (at < 0) { console.error('usage: node scripts/vendor.mjs --from <folder> | --check'); process.exit(2); }
  const from = process.argv[at + 1], extra = Object.fromEntries((process.argv[process.argv.indexOf('--at') + 1] || '').split(',').filter((x) => x.includes('=')).map((x) => x.split('=')));
  const organs = ORGANS.map((o) => {
    const dir = extra[o.organ] || `${from}/${o.repo.split('/')[1]}`;
    const files = o.files.map(([src, dst]) => {
      const b = execFileSync('git', ['-C', dir, 'show', `${o.commit}:${src}`], { maxBuffer: 64 << 20 });
      const p = `${o.into}/${dst}`; mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, b);
      return { file: dst, from: src, bytes: b.length, sha256: sha(b) };
    });
    return { organ: o.organ, role: o.role, repo: `https://github.com/${o.repo}`, commit: o.commit, into: o.into, files };
  });
  writeFileSync('vendor/ORGANS.json', JSON.stringify({ v: 'alpha-sieve-organs/1', note: 'copied byte for byte from the named commit; nothing here is edited', organs }, null, 1) + '\n');
  console.log(organs.map((o) => `${o.organ} ${o.files.length}`).join(' · '));
}
