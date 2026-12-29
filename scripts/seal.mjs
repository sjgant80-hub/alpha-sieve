// seal.mjs — freeze everything that can change a result before a sealed run is made: the kernels, the claims, the runner,
// and the lists that pin every data file and every vendored organ by its own SHA-256. Each sealed run has a seal of its
// own, and none is ever made twice. A run counts only when it records its seal's own hash.
//   node scripts/seal.mjs 6          make the sixth run's seal
//   node scripts/seal.mjs --check    CI: every file under any seal still has the bytes it froze
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sha = (b) => createHash('sha256').update(b).digest('hex'), json = (f) => JSON.parse(readFileSync(f, 'utf8'));
const NOT_HERE = ['cost.mjs', 'ladder.mjs', 'export.mjs', 'drop.mjs'];   // what the page opens, says and saves: nothing here changes a reading
const LATER = ['accounts.mjs', 'tagged.mjs', 'rulings4.mjs'];              // the line reader, its judge and its rule book: made after the third run, and sealed for the fourth
const LAST = ['printed.mjs', 'onpaper.mjs', 'rulings5.mjs'];                // what reads a print, its judge and its rule book: made after the fourth run, and sealed for the fifth
const NEWEST = ['whose.mjs', 'apart.mjs', 'feeds.mjs', 'rulings6.mjs'];     // whose statements they are, a file of numbers as an office lays it out, the answer key to one, and their rule book: made after the fifth run, and sealed for the sixth
const ROUNDS = {
  1: { seal: 'SEAL.json', run: 'data/run.json', sources: 'data/sources.json', files: () => Object.keys(json('SEAL.json').files) },
  2: { seal: 'SEAL-2.json', run: 'data/run-2.json', sources: 'data/sources-2.json', files: () => Object.keys(json('SEAL-2.json').files) },
  3: { seal: 'SEAL-3.json', run: 'data/run-3.json', sources: 'data/sources-3.json', files: () => [...readdirSync('src').filter((f) => f.endsWith('.mjs') && ![...NOT_HERE, ...LATER, ...LAST, ...NEWEST].includes(f)).sort().map((f) => `src/${f}`), 'CLAIMS-3.md', 'scripts/run3.mjs', 'scripts/reading.mjs', 'scripts/reading2.mjs', 'scripts/reading3.mjs', 'data/sources-3.json', 'vendor/ORGANS.json'] },
  4: { seal: 'SEAL-4.json', run: 'data/run-4.json', sources: null, files: () => [...LATER.map((f) => `src/${f}`), 'src/calm.mjs', 'src/filing.mjs', 'CLAIMS-4.md', 'scripts/run4.mjs', '.github/workflows/run-4.yml'] },
  5: { seal: 'SEAL-5.json', run: 'data/run-5.json', sources: null, files: () => [...[...LAST, ...LATER, 'calm.mjs', 'filing.mjs'].map((f) => `src/${f}`), 'CLAIMS-5.md', 'scripts/run5.mjs', 'scripts/chrome.mjs', '.github/workflows/run-5.yml', 'vendor/ORGANS.json'] },
  6: { seal: 'SEAL-6.json', run: 'data/run-6.json', sources: null, files: () => [...[...NEWEST, 'printed.mjs', 'onpaper.mjs', ...LATER, 'calm.mjs', 'filing.mjs', 'open.mjs', 'series.mjs', 'table.mjs', 'when.mjs', 'drop.mjs'].map((f) => `src/${f}`), 'CLAIMS-6.md', 'scripts/run6.mjs', 'scripts/offices.mjs', 'scripts/chrome.mjs', '.github/workflows/run-6.yml', 'vendor/ORGANS.json'] },
};
/** check(round) → what has changed since that round's seal, in words, or null when nothing has */
export function check(round = 1) {
  const { seal, sources, files } = ROUNDS[round];
  if (!existsSync(seal)) return `there is no ${seal} yet`;
  const kept = json(seal).files, changed = Object.entries(kept).filter(([f, h]) => !existsSync(f) || sha(readFileSync(f)) !== h).map(([f]) => f);
  const pinned = sources === null ? { series: [] } : json(sources), organs = json('vendor/ORGANS.json').organs.flatMap((o) => o.files.map((f) => ({ file: `${o.into}/${f.file}`, sha256: f.sha256 })));
  const data = [...pinned.series, ...(pinned.filings || []), ...organs].filter((d) => !existsSync(d.file) || sha(readFileSync(d.file)) !== d.sha256).map((d) => d.file), loose = files().filter((f) => !(f in kept));
  if (loose.length) return `neither under a seal nor named as outside it: ${loose.join(', ')}`;
  return changed.length || data.length ? `changed after ${seal} was made: ${[...changed, ...data].join(', ')}` : null;
}
if (process.argv[1] && process.argv[1].endsWith('seal.mjs')) {
  if (process.argv[2] === '--check') {
    const made = Object.keys(ROUNDS).filter((k) => existsSync(ROUNDS[k].seal)), wrong = made.map(check).filter((why) => why !== null);
    console.log(wrong.length ? wrong.join('\n') : `every sealed file has the bytes it froze (${made.map((k) => `${Object.keys(json(ROUNDS[k].seal).files).length} files in ${ROUNDS[k].seal}`).join(', ')}, and every data file and vendored organ they pin)`);
    process.exit(wrong.length ? 1 : 0);
  }
  const { seal, run, files } = ROUNDS[process.argv[2]];
  if (existsSync(run)) { console.log(`the run was made under the ${seal} that is here: a seal is made once`); process.exit(1); }
  const frozen = Object.fromEntries(files().map((f) => { const b = readFileSync(f); if (b.includes(13)) throw new Error(`${f} has a carriage return: the seal hashes LF bytes only`); return [f, sha(b)]; }));
  writeFileSync(seal, JSON.stringify({ v: `alpha-sieve-seal/${process.argv[2]}`, note: 'every file that can change a result, frozen before the sealed run', files: frozen }, null, 1) + '\n');
  console.log(`${seal}: ${Object.keys(frozen).length} files · seal sha256 ${sha(readFileSync(seal))}`);
}
