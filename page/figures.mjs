// figures.mjs — the diagrams of the explanation, drawn from the reading that opens the page and from nothing else: the two
// windows and the wall, the dial's five scores, two cycles on trial, a hand of the calendar, the market's clock before and
// after the layer, and two readers whose product is exactly zero.
import * as T from './tell.mjs';
import { HAND } from './pulse.mjs';
import { SEATS } from '../src/gate.mjs';

const C = { cyan: '#49e8c8', gold: '#ffcf6a', red: '#ff6b6b', ink: '#e9f2f6', soft: '#aebecb', muted: '#8298aa', line: 'rgba(255,255,255,.12)', bg: '#02070c' };
const F = "font-family=\"'JetBrains Mono',monospace\"";
const at = (x) => Number(x.toFixed(1));
const word = (x, y, s, colour = C.soft, size = 13, more = '') => `<text x="${at(x)}" y="${at(y)}" fill="${colour}" font-size="${size}" ${F} ${more}>${T.esc(s)}</text>`;
const sheet = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${T.esc(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

/** wall(receipt, path) → the series through both windows, the wall, and the verdict at every later bar */
export function wall(r, path) {
  const w = 1000, h = 320, l = 16, right = 984, mid = 500, top = 52, low = 238, n = r.windows.moves, vs = path.map((p) => p[1]), lo = Math.min(...vs), hi = Math.max(...vs);
  const X = (j) => l + (j / (2 * n - 1)) * (right - l), Y = (v) => low - 6 - ((v - lo) / (hi - lo)) * (low - top - 12);
  const run = (some, colour) => `<polyline fill="none" stroke="${colour}" stroke-width="1.3" points="${some.map(([j, v]) => `${at(X(j))},${at(Y(v))}`).join(' ')}"/>`;
  const inks = { R: C.cyan, F: C.gold, O: '#3d5568', N: C.red }, wide = (right - mid) / n, runs = [];
  for (let j = 0, from = 0; j < n; j++) if (j + 1 === n || r.gate.strip[j + 1] !== r.gate.strip[from]) { runs.push(`<rect x="${at(mid + from * wide)}" y="252" width="${at(Math.max(0.6, (j + 1 - from) * wide))}" height="18" fill="${inks[r.gate.strip[from]]}"/>`); from = j + 1; }
  return sheet(w, h, `The British power price through both windows: ${n} moves before the wall, ${n} after it`,
    `<rect x="${l}" y="${top}" width="${mid - l}" height="${low - top}" fill="rgba(255,207,106,.06)"/><rect x="${mid}" y="${top}" width="${right - mid}" height="${low - top}" fill="rgba(73,232,200,.06)"/>`
    + run(path.filter((p) => p[0] <= n), C.gold) + run(path.filter((p) => p[0] >= n), C.cyan)
    + `<line x1="${mid}" y1="34" x2="${mid}" y2="276" stroke="${C.ink}" stroke-width="3"/>`
    + word(l, 24, 'Everything is chosen here', C.gold, 15) + word(l, 42, 'the dial and the cycles', C.muted) + word(right, 24, 'and tried here', C.cyan, 15, 'text-anchor="end"') + word(right, 42, 'strictly later in time', C.muted, 13, 'text-anchor="end"')
    + runs.join('') + word(mid - 10, 266, 'the gate, at every later bar', C.muted, 12.5, 'text-anchor="end"')
    + word(l, 300, T.day(r.windows.validation[0]), C.muted, 12.5) + word(mid + 8, 300, T.day(r.windows.test[0]), C.muted, 12.5) + word(right, 300, T.day(r.windows.test[1]), C.muted, 12.5, 'text-anchor="end"'));
}

/** dial(receipt) → the five settings and what each scored inside the earlier window */
export function dial(r) {
  const w = 1000, h = 190, rows = r.dial.rows;
  return sheet(w, h, `The dial's five settings and their scores; ${r.dial.sigma} was chosen`, rows.map((row, k) => {
    const x = 40 + k * 190, tall = Math.max(0, (row.auc - 0.5) / 0.5) * 230, on = row.sigma === r.dial.sigma;
    return `<rect x="${x}" y="${at(130 - tall)}" width="150" height="${at(tall)}" rx="5" fill="${on ? C.gold : 'rgba(255,207,106,.2)'}"/>` + word(x + 75, 122 - tall, row.auc.toFixed(3), on ? C.gold : C.soft, 15, 'text-anchor="middle"') + word(x + 75, 153, `σ ${row.sigma}`, on ? C.gold : C.soft, 15, 'text-anchor="middle"') + word(x + 75, 173, on ? 'chosen' : `${row.periods} cycles`, C.muted, 12.5, 'text-anchor="middle"');
  }).join('') + `<line x1="24" y1="130" x2="976" y2="130" stroke="${C.line}"/>` + word(24, 20, 'score inside the earlier window: the line is a coin toss, 0.5', C.muted, 12.5));
}

const nameOf = { phase: 'same spectrum, beat destroyed', iaaft: 'same values, same spectrum, beat destroyed', block: 'real moves in real runs, reshuffled' };
/** trial(receipt, k) → one cycle against every copy of the three kinds: where the copies got to, the bar, and where it stood */
export function trial(r, k) {
  const p = r.peaks[k], w = 1000, h = 292, l = 372, right = 940, kinds = ['phase', 'iaaft', 'block'].map((kind) => { const n = r.nulls[p.trial[kind].name], usual = n.usual[k]; return { kind, tallest: n.tallest, bar: p.trial[kind].bar / usual, score: p.carried / usual, p: p.trial[kind].p, reached: p.trial[kind].reached }; });
  const most = Math.max(...kinds.map((q) => Math.max(q.score, q.tallest[0]))) * 1.04, X = (v) => l + (Math.max(0, v) / most) * (right - l), bins = 90;
  const rows = kinds.map((q, i) => {
    const y = 118 + i * 74, counts = new Array(bins).fill(0); for (const t of q.tallest) counts[Math.min(bins - 1, Math.floor((t / most) * bins))]++;
    const top = Math.max(...counts), step = (right - l) / bins, lives = q.p <= r.rules.alpha, ink = lives ? C.cyan : C.red;
    return counts.map((c, b) => (c ? `<rect x="${at(l + b * step)}" y="${at(y - (c / top) * 46)}" width="${at(step - 0.8)}" height="${at(Math.max(1, (c / top) * 46))}" fill="rgba(174,190,203,.42)"/>` : '')).join('')
      + `<line x1="${l}" y1="${y}" x2="${right}" y2="${y}" stroke="${C.line}"/><line x1="${at(X(q.bar))}" y1="${y - 52}" x2="${at(X(q.bar))}" y2="${y + 5}" stroke="${C.red}" stroke-width="2.4"/><circle cx="${at(X(q.score))}" cy="${y - 8}" r="7" fill="${ink}"/><line x1="${at(X(q.score))}" y1="${y}" x2="${at(X(q.score))}" y2="${y - 34}" stroke="${ink}" stroke-width="2"/>`
      + word(16, y - 26, { phase: 'Phase-randomised', iaaft: 'IAAFT', block: `Shuffled blocks of ${p.trial.block.name.split(' ')[1]}` }[q.kind], C.ink, 14.5) + word(16, y - 8, nameOf[q.kind], C.muted, 11.5) + word(16, y + 10, `${q.reached.toLocaleString('en-GB')} of ${r.rules.draws.toLocaleString('en-GB')} reached it, p ${T.chance(q.p)}`, ink, 12.5);
  }).join('');
  return sheet(w, h, `The ${T.cycle(p.period, r.series.unit)} cycle on trial: it ${p.alive ? 'lives' : 'dies'}`,
    word(16, 28, `The ${T.cycle(p.period, r.series.unit)} cycle`, p.alive ? C.cyan : C.red, 19) + word(16, 50, `stood ${T.times(p.early)} above background in the earlier window and carried ${T.times(p.carried)} into the later one: it ${p.alive ? 'lives' : 'dies'}`, C.soft, 14) + rows
    + word(l, 286, 'grey: where the copies got to', C.muted, 12) + word(640, 286, 'red line: the bar', C.red, 12) + word(right, 286, `● the real one`, p.alive ? C.cyan : C.red, 12, 'text-anchor="end"'));
}

/** hand(receipt, k) → one hand of the calendar: the shape the earlier window taught, and what the later one did */
export function hand(r, k) {
  const q = r.pulse.hands[k], H = HAND[q.name], w = 1000, h = 300, l = 60, right = 984, base = 236, n = q.shape.length, top = Math.max(...q.shape, ...q.later) * 1.06, wide = (right - l) / n, up = (x) => (x / top) * (base - 62), ink = q.alive ? C.cyan : C.red;
  const one = base - up(1), some = Math.max(1, Math.round(n / 12));
  return sheet(w, h, `${H.title}: how big the moves are at each place, earlier and later`,
    word(16, 28, `${H.title}: it ${q.alive ? 'lives' : 'dies'}`, ink, 19) + word(16, 50, `1 is the usual move. The shape met the later moves with a correlation of ${q.carried.toFixed(2)}`, C.soft, 14)
    + q.later.map((x, b) => `<rect x="${at(l + b * wide + 3)}" y="${at(base - up(x))}" width="${at(wide - 6)}" height="${at(up(x))}" rx="3" fill="${ink}" opacity=".55"/>`).join('')
    + `<line x1="${l}" y1="${at(one)}" x2="${right}" y2="${at(one)}" stroke="${C.soft}" stroke-dasharray="5 6" opacity=".6"/>` + word(l - 10, one + 4, '1', C.soft, 12.5, 'text-anchor="end"')
    + q.shape.map((x, b) => `<line x1="${at(l + b * wide + 1)}" y1="${at(base - up(x))}" x2="${at(l + (b + 1) * wide - 1)}" y2="${at(base - up(x))}" stroke="${C.gold}" stroke-width="3.4"/>`).join('')
    + `<line x1="${l}" y1="${base}" x2="${right}" y2="${base}" stroke="${C.line}"/>` + q.shape.map((_, b) => (b % some ? '' : word(l + (b + 0.5) * wide, base + 20, H.place(b), C.muted, 12.5, 'text-anchor="middle"'))).join('')
    + word(l, 288, 'gold line: the shape the earlier window taught', C.gold, 12.5) + word(right, 288, 'bars: how big the later moves were', ink, 12.5, 'text-anchor="end"'));
}

/** clock(receipt, { own, even }) → the later window's clock against a straight line, as the market keeps it and evened */
export function clock(r, { own, even, was, now }) {
  const w = 1000, h = 300, l = 60, right = 984, mid = 150, n = r.windows.moves, off = (ticks) => ticks.map((t, k) => [t, k + 0.5 - (ticks.length * (t - ticks[0])) / (ticks[ticks.length - 1] - ticks[0])]), A = off(own), B = off(even);
  const most = Math.max(...A.map((p) => Math.abs(p[1]))) * 1.06, X = (t) => l + (t / n) * (right - l), Y = (v) => mid - (v / most) * 84;
  const line = (some, ink, thick) => `<polyline fill="none" stroke="${ink}" stroke-width="${thick}" points="${some.filter((_, k) => k % Math.max(1, Math.floor(some.length / 700)) === 0).map(([t, v]) => `${at(X(t))},${at(Y(v))}`).join(' ')}"/>`;
  return sheet(w, h, 'The clock of the later window, against one that ticks evenly: as the market keeps it, and after the layer',
    word(16, 28, 'The market’s clock, against one that ticks evenly', C.ink, 19) + word(16, 50, 'up: a busy spell, ahead of itself. down: a quiet one, behind', C.soft, 14)
    + `<line x1="${l}" y1="${mid}" x2="${right}" y2="${mid}" stroke="${C.line}"/>` + word(l - 10, Y(most / 1.06) + 4, `+${Math.round(most / 1.06)}`, C.muted, 12.5, 'text-anchor="end"') + word(l - 10, mid + 4, '0', C.muted, 12.5, 'text-anchor="end"')
    + line(A, C.red, 1.6) + line(B, C.cyan, 2.2)
    + word(l, 268, `red: as the market keeps it. A stretch due 20 ticks gets 20, give or take ${Math.sqrt(was).toFixed(1)}`, C.red, 13) + word(l, 288, `cyan: after the layer, give or take ${Math.sqrt(now).toFixed(1)}. By pure chance it would be ${Math.sqrt(20).toFixed(1)}`, C.cyan, 13));
}

const cells = (v, y, ink, name, seats) => word(16, y + 21, name, C.ink, 14) + Array.from({ length: 16 }, (_, k) => {
  const x = 262 + k * 45, on = Number(v[k]) !== 0;
  return `<rect x="${x}" y="${y}" width="40" height="32" rx="6" fill="${on ? ink : 'rgba(255,255,255,.035)'}" stroke="${seats && seats.includes(k) ? C.soft : 'none'}"/>` + word(x + 20, y + 21, String(v[k]).replace('-', '−'), on ? '#021310' : C.muted, 14, 'text-anchor="middle"');
}).join('');
/** product(last, pair, title) → two readers as sixteen numbers each, and their product */
export function product(last, pair, title) {
  const [a, b] = pair.who, zero = pair.silent;
  return sheet(1000, 232, `${T.NAMES[a]} times ${T.NAMES[b]}: ${zero ? 'exactly zero' : 'not zero'}`,
    word(16, 28, title, zero ? C.red : C.cyan, 17) + Array.from({ length: 16 }, (_, k) => word(262 + k * 45 + 20, 56, T.unit(k), C.muted, 12, 'text-anchor="middle"')).join('')
    + cells(last.vectors[a], 66, C.gold, `${T.NAMES[a]}: ${T.says(last.evidence[a])}`, SEATS[a]) + cells(last.vectors[b], 108, C.gold, `${T.NAMES[b]}: ${T.says(last.evidence[b])}`, SEATS[b])
    + `<line x1="16" y1="152" x2="978" y2="152" stroke="${C.line}"/>` + cells(pair.product, 162, C.cyan, 'their product', []) + word(16, 220, zero ? 'Sixteen exact zeros. Neither reader is zero, and nothing was compared with a threshold.' : 'Not zero: the two can be read together.', zero ? C.red : C.cyan, 13.5));
}
