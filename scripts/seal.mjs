// seal.mjs — freeze everything that can change a result before the sealed run is made: the kernels and the claims
// file. Writes SEAL.json (a SHA-256 of each file's bytes). A run counts only when it records this seal's own hash.
//   node scripts/seal.mjs            make the seal
//   node scripts/seal.mjs --check    CI: every sealed file still has the bytes it froze
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sha = (b) => createHash('sha256').update(b).digest('hex');
// what can change a result: the kernels of the instrument, the pre-registration, the runner, and the list that pins every
// data file and every vendored organ by its own SHA-256
const NOT_HERE = ['cost.mjs', 'ladder.mjs', 'export.mjs', 'drop.mjs', 'strict.mjs'];   // what the page opens, says, saves and checks: nothing here changes a reading
export const sealed = () => [...readdirSync('src').filter((f) => f.endsWith('.mjs') && !NOT_HERE.includes(f)).sort().map((f) => `src/${f}`), 'CLAIMS.md', 'scripts/run.mjs', 'scripts/reading.mjs', 'data/sources.json', 'vendor/ORGANS.json'];
/** check() → what has changed since the seal, in words, or null when nothing has */
export function check() {
  if (!existsSync('SEAL.json')) return 'there is no SEAL.json yet';
  const seal = JSON.parse(readFileSync('SEAL.json', 'utf8')), changed = Object.entries(seal.files).filter(([f, h]) => !existsSync(f) || sha(readFileSync(f)) !== h).map(([f]) => f);
  const pinned = JSON.parse(readFileSync('data/sources.json', 'utf8')), organs = JSON.parse(readFileSync('vendor/ORGANS.json', 'utf8')).organs.flatMap((o) => o.files.map((f) => ({ file: `${o.into}/${f.file}`, sha256: f.sha256 })));
  const data = [...pinned.series, ...(pinned.filings || []), ...organs].filter((d) => !existsSync(d.file) || sha(readFileSync(d.file)) !== d.sha256).map((d) => d.file);
  const loose = sealed().filter((f) => !(f in seal.files));
  if (loose.length) return `neither under the seal nor named as outside it: ${loose.join(', ')}`;
  return changed.length || data.length ? `changed after the seal: ${[...changed, ...data].join(', ')}` : null;
}
if (process.argv[1] && process.argv[1].endsWith('seal.mjs')) {
  if (process.argv[2] === '--check') {
    const why = check();
    console.log(why === null ? `every sealed file has the bytes it froze (${Object.keys(JSON.parse(readFileSync('SEAL.json', 'utf8')).files).length} files, and every data file and vendored organ they pin)` : why);
    process.exit(why === null || !existsSync('SEAL.json') ? 0 : 1);
  }
  if (existsSync('data/run.json')) { console.log('the run was made under the seal that is here: a seal is made once'); process.exit(1); }
  const files = Object.fromEntries(sealed().map((f) => { const b = readFileSync(f); if (b.includes(13)) throw new Error(`${f} has a carriage return: the seal hashes LF bytes only`); return [f, sha(b)]; }));
  writeFileSync('SEAL.json', JSON.stringify({ v: 'alpha-sieve-seal/1', note: 'every file that can change a result, frozen before the sealed run', files }, null, 1) + '\n');
  console.log(`SEAL.json: ${Object.keys(files).length} files · seal sha256 ${sha(readFileSync('SEAL.json'))}`);
}
