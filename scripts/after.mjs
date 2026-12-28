// after.mjs — ruling 11's own test, made again after the run with the check the page uses now (src/strict.mjs): the same
// receipts, and every digit the sealed run changed, changed the same way. It is not part of the sealed run and changes
// nothing in it: the ruling stays as it fell.
//   node scripts/after.mjs            all of them, shared between this machine's cores → data/after.json
//   node scripts/after.mjs --check    the record is of this strict.mjs and these receipts, and the digits the sealed run let through are refused
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { availableParallelism, setPriority, constants } from 'node:os';
import { strict } from '../src/strict.mjs';

const RUN = 'data/run', sha = (b) => createHash('sha256').update(b).digest('hex'), load = (f) => JSON.parse(readFileSync(f, 'utf8'));
const ids = load('data/run.json').series.map((s) => s.id), paper = (id) => JSON.stringify(load(`${RUN}/receipts/${id}.json`));
const changed = (text, i) => text.slice(0, i) + ((Number(text[i]) + 1) % 10) + text.slice(i + 1);
/** the digits the sealed run changed in one receipt: every one, or one in so many, exactly as many as its own record says */
const digits = (id, text) => {
  const was = load(`${RUN}/digits/${id}.json`), at = [...text.matchAll(/\d/g)].map((m) => m.index);
  const every = [...Array(at.length)].map((_, k) => k + 1).find((e) => Math.ceil(at.length / e) === was.of), tried = at.filter((_, k) => k % every === 0);
  if (at.length !== was.digits || tried.length !== was.of || was.accepted.some((i) => !tried.includes(i))) throw new Error(`${id}: these are not the digits the sealed run changed`);
  return { tried, accepted: was.accepted };
};
const prints = () => ({ strict: sha(readFileSync('src/strict.mjs')), receipts: Object.fromEntries(ids.map((id) => [id, sha(paper(id))])) });

const [mode, part, of] = process.argv.slice(2);
if (mode === 'part') {
  setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
  const out = ids.map((id) => {
    const text = paper(id), { tried } = digits(id, text), mine = tried.filter((_, k) => k % Number(of) === Number(part));
    if (!strict(text).valid) throw new Error(`${id}: the untouched receipt is refused`);
    return { id, of: mine.length, accepted: mine.filter((i) => strict(changed(text, i)).valid) };
  });
  process.stdout.write(JSON.stringify(out));
} else if (mode === '--check') {
  const kept = load('data/after.json'), now = prints(), through = ids.flatMap((id) => { const text = paper(id); return digits(id, text).accepted.filter((i) => strict(changed(text, i)).valid); });
  const ok = kept.strict === now.strict && JSON.stringify(kept.receipts) === JSON.stringify(now.receipts) && through.length === 0 && ids.every((id) => strict(paper(id)).valid);
  console.log(ok ? `after the run: ${kept.rejected} of ${kept.of} altered digits refused by the check the page uses now, and the digits the sealed run let through are refused here` : 'data/after.json is not of this strict.mjs and these receipts, or a digit gets through: run node scripts/after.mjs');
  process.exit(ok ? 0 : 1);
} else {
  const n = Math.max(1, Math.min(8, availableParallelism() - 2));
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((done, fail) => {
    const p = spawn(process.execPath, ['scripts/after.mjs', 'part', i, n].map(String), { stdio: ['ignore', 'pipe', 'inherit'] }); let out = '';
    p.stdout.on('data', (d) => { out += d; }); p.on('close', (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`part ${i} ended with ${code}`))));
  })));
  const series = ids.map((id, k) => { const all = parts.map((p) => p[k]), of_ = all.reduce((s, x) => s + x.of, 0), accepted = all.flatMap((x) => x.accepted); return { id, of: of_, rejected: of_ - accepted.length, accepted }; });
  const total = series.reduce((s, x) => s + x.of, 0), rejected = series.reduce((s, x) => s + x.rejected, 0);
  writeFileSync('data/after.json', JSON.stringify({ what: "ruling 11's own digits, changed again after the run and given to the check the page uses now", of: total, rejected, ...prints(), series }, null, 1) + '\n');
  console.log(`${rejected} of ${total} refused`);
}
