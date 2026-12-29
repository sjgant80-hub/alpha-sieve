// textbook.mjs — the test a statistician reaches for first, beside this instrument. Fisher's g is the tallest peak of a
// periodogram as a share of the whole, and his formula says how often white noise would show one as tall. Here it is given the
// earlier window of every series of the three sealed runs. The one wave it names is set to the very top of its peak, as the
// instrument sets its own, so that it is not lost for being named to the nearest step of a grid. Then it is run on into the later
// window, unchanged, and asked whether it came back on the beat. Made after the runs: it changes nothing in them.
//   node scripts/textbook.mjs            → data/textbook.json
//   node scripts/textbook.mjs --check    the record is what these kernels give of these files, now
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { RULES2 as rule } from '../src/rules2.mjs';
import { open } from '../src/open.mjs';
import { sure } from '../src/enough.mjs';
import { moves } from '../src/moves.mjs';
import { wall } from '../src/wall.mjs';
import { fit, foretold } from '../src/carry.mjs';
import { plan, transform } from '../src/fourier.mjs';
import { climb } from '../src/spectrum.mjs';

/** the level of both tests, and how far out a correlation of nothing at all is found one time in a hundred */
export const LEVEL = 0.01, BAR = 2.3263;
/** chance(g, m) → how often the tallest of m peaks of white noise holds a share g or more of them all (Fisher, 1929) */
export function chance(g, m) {
  let p = 0, choose = 1;
  if (m * (1 - g) ** (m - 1) >= 1) return 1;                              // at least as likely as not: the sum below would lose its digits
  for (let k = 1; k <= m && k * g < 1; k++) { choose *= (m - k + 1) / k; p += (k % 2 ? 1 : -1) * choose * (1 - k * g) ** (m - 1); }
  return Math.min(1, Math.max(0, p));
}
/** tallest(v) → the tallest peak of a window: which of its m waves, and its share of them all */
export function tallest(v) {
  const n = v.length, m = Math.ceil(n / 2) - 1, { re, im } = transform(plan(n), v, new Float64Array(n), -1);
  let sum = 0, best = 0, at = 0; for (let j = 1; j <= m; j++) { const h = re[j] ** 2 + im[j] ** 2; sum += h; if (h > best) { best = h; at = j; } }
  return { m, wave: at, g: best / sum };
}
/** windows(series) → the instrument's own two windows of moves, each about its own mean */
export function windows(s) {
  const t = sure(s, rule), m = moves(t.values, t.how), w = wall(m.v.length, rule), v = m.v.slice(w.validation[0]), level = (l) => { const mean = l.reduce((a, x) => a + x, 0) / l.length; return l.map((x) => x - mean); };
  return { early: level(v.slice(0, w.size)), late: level(v.slice(w.size)) };
}
/** textbook(windows) → what the test says of the earlier window, and what its wave did in the later one */
export function textbook({ early, late }) {
  const n = early.length, { m, wave, g } = tallest(early), p = chance(g, m), row = (from) => Array.from({ length: n }, (_, i) => from + i);
  const bin = (2 * Math.PI) / n, tall = (u) => { let a = 0, b = 0; for (let j = 0; j < n; j++) { a += early[j] * Math.cos(u * j); b += early[j] * Math.sin(u * j); } return a * a + b * b; }, top = climb(tall, (wave - 1) * bin, (wave + 1) * bin, rule.climbs);
  const waves = fit(row(0), early, [top], rule.ridge), share = foretold(row(n), late, waves), beat = Math.sign(share) * Math.sqrt(Math.abs(share) * n);
  return { moves: n, period: (2 * Math.PI) / top, g, p, yes: p <= LEVEL, share, back: beat > BAR };
}

const load = (f) => JSON.parse(readFileSync(f, 'utf8')), RUNS = [['data/sources.json', 'data/run.json'], ['data/sources-2.json', 'data/run-2.json'], ['data/sources-3.json', 'data/run-3.json']];
export function record() {
  const series = RUNS.flatMap(([sources, run], k) => { const was = load(run).series; return load(sources).series.filter((s) => s.role === 'sealed').map((s) => {
    const t = textbook(windows(open(readFileSync(s.file, 'utf8'), s.id))), own = was.find((x) => x.id === s.id).arms.instrument;
    return { id: s.id, run: k + 1, moves: t.moves, period: Number(t.period.toPrecision(6)), g: Number(t.g.toPrecision(6)), p: Number(t.p.toPrecision(3)), yes: t.yes, share: Number(t.share.toFixed(4)), back: t.back, own: own.alive };
  }); });
  const yes = series.filter((s) => s.yes);
  return { what: 'Fisher’s g at 1% on the earlier window of every sealed series, and whether the wave it names came back in the later one', level: LEVEL, bar: BAR, seal: createHash('sha256').update(readFileSync('SEAL-3.json')).digest('hex'), series, said: yes.length, back: yes.filter((s) => s.back).length, gone: yes.filter((s) => !s.back).length, own: series.filter((s) => s.own > 0).length };
}

if (process.argv[1] && process.argv[1].replaceAll('\\', '/').endsWith('scripts/textbook.mjs')) {
  const now = `${JSON.stringify(record(), null, 1)}\n`, r = JSON.parse(now);
  if (process.argv.includes('--check')) { const ok = readFileSync('data/textbook.json', 'utf8').replaceAll('\r\n', '\n') === now; console.log(ok ? `data/textbook.json is what these kernels give: the textbook test says yes to ${r.said} of ${r.series.length}, and ${r.back} of those waves came back` : 'data/textbook.json is not what these kernels give now'); process.exit(ok ? 0 : 1); }
  writeFileSync('data/textbook.json', now);
  for (const s of r.series) console.log(s.id.padEnd(16), String(s.moves).padStart(5), `period ${s.period}`.padEnd(18), `g ${s.g.toFixed(4)}`, `p ${s.p}`.padEnd(14), s.yes ? 'YES' : 'no ', s.back ? 'came back' : 'did not  ', `share ${s.share}`.padEnd(14), `the instrument: ${s.own}`);
  console.log({ said: r.said, back: r.back, gone: r.gone, own: r.own });
}
