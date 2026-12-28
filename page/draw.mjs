// draw.mjs — the two drawings of the instrument: the spectrum with every trial on it, and the two windows with the wall
// between them. Both draw only what is in the receipt and the two saved tables, at any size, and can be asked what is
// under a pointer.
import { period, bar, few } from './tell.mjs';

export const INK = { bg: '#02070c', cyan: '#49e8c8', gold: '#ffcf6a', red: '#ff6b6b', ink: '#e9f2f6', soft: '#aebecb', muted: '#8298aa', line: 'rgba(255,255,255,.07)' };
const MONO = "'JetBrains Mono', ui-monospace, monospace", TAU = 2 * Math.PI;
const steps = (lo, hi) => [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].filter((x) => x >= lo && x <= hi);
const logs = (a, b, from, to) => ({ at: (x) => from + ((Math.log(x) - Math.log(a)) / (Math.log(b) - Math.log(a))) * (to - from), back: (p) => Math.exp(Math.log(a) + ((p - from) / (to - from)) * (Math.log(b) - Math.log(a))) });

/** fit(canvas) → its context at the screen's own sharpness, and its size in page units */
export function fit(canvas) {
  const w = canvas.clientWidth || 600, h = canvas.clientHeight || 300, d = Math.min(2, globalThis.devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
  return { c, w, h };
}
/** plan(view, w, h) → where every period and height falls */
export function plan(view, w, h) {
  const ps = view.curve ? view.curve.map((r) => r[0]) : view.peaks.map((p) => p.period), lo = Math.min(...ps), hi = Math.max(...ps), one = lo === hi;
  let top = 12;
  for (const p of view.peaks) top = Math.max(top, p.early || 1, p.later || 1, p.carried || 1, p.trial ? bar(p) : 1);
  if (view.curve) for (const r of view.curve) top = Math.max(top, r[1], r[2]);
  const small = w < 560, box = { l: small ? 34 : 46, r: w - (small ? 10 : 18), t: small ? 34 : 30, b: h - 30 };
  return { box, small, x: logs(one ? lo / 2 : lo, one ? hi * 2 : hi, box.l, box.r), y: logs(0.25, top * 1.5, box.b, box.t), lo, hi, top };
}
const text = (c, s, x, y, colour, size = 11, align = 'left', weight = 500) => { c.font = `${weight} ${size}px ${MONO}`; c.fillStyle = colour; c.textAlign = align; c.fillText(s, x, y); };
const line = (c, x0, y0, x1, y1, colour, width = 1, dash = []) => { c.setLineDash(dash); c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); };
const tall = (g, v) => Math.max(g.box.t - 8, Math.min(g.box.b, g.y.at(Math.max(0.25, v))));

/** the tallest height on every pixel column, so no peak is ever lost to the width of a screen */
function columns(view, g, k) {
  const out = new Map();
  for (const r of view.curve) { const x = Math.round(g.x.at(r[0])); out.set(x, Math.max(out.get(x) ?? 0, r[k])); }
  return [...out].sort((a, b) => a[0] - b[0]);
}
const trace = (c, pts, g, grow) => pts.forEach(([x, v], i) => { const y = g.box.b - (g.box.b - tall(g, v)) * grow; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });

/** spectrum(canvas, view, ui) → draws it. ui: { grow 0..1, rain: [[k, height] …], hover: { x } | null, on: peak index | null } */
export function spectrum(canvas, view, ui = {}) {
  const { c, w, h } = fit(canvas), g = plan(view, w, h), { box } = g, grow = ui.grow ?? 1;
  for (const v of steps(0.3, g.top * 1.4)) { const y = g.y.at(v); line(c, box.l, y, box.r, y, v === 1 ? 'rgba(255,255,255,.2)' : INK.line, 1, v === 1 ? [2, 4] : []); text(c, `${v}×`, box.l - 6, y + 3.5, v === 1 ? INK.soft : INK.muted, 10, 'right'); }
  let last = -99;
  for (const v of [0.1, 0.2, 0.5, 1, 2, 3, 5, 7, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 5000, 12, 24, 48].filter((v) => v > g.lo * 1.02 && v < g.hi * 0.98).sort((a, b) => a - b)) { const x = g.x.at(v); if (x - last < 46) continue; last = x; line(c, x, box.t, x, box.b, INK.line); text(c, few(v).replace(/\.0+$/, ''), x, box.b + 15, INK.muted, 10, 'center'); }
  text(c, `period, in ${view.unit}s`, box.r, box.b + 27, INK.muted, 10, 'right');
  if (view.curve) {
    const later = columns(view, g, 2), early = columns(view, g, 1);
    c.save(); c.beginPath(); c.moveTo(later[0][0], box.b); later.forEach(([x, v]) => c.lineTo(x, box.b - (box.b - tall(g, v)) * grow)); c.lineTo(later[later.length - 1][0], box.b); c.closePath();
    const fill = c.createLinearGradient(0, box.t, 0, box.b); fill.addColorStop(0, 'rgba(73,232,200,.42)'); fill.addColorStop(1, 'rgba(73,232,200,.02)'); c.fillStyle = fill; c.fill();
    c.beginPath(); trace(c, early, g, grow); c.strokeStyle = 'rgba(255,207,106,.5)'; c.lineWidth = 1; c.stroke();
    c.beginPath(); trace(c, later, g, grow); c.strokeStyle = 'rgba(73,232,200,.95)'; c.lineWidth = 1.2; c.shadowColor = INK.cyan; c.shadowBlur = 10; c.stroke(); c.restore();
  }
  const labels = [];
  view.peaks.forEach((p, k) => {
    const x = g.x.at(p.period), up = p.alive === true, tried = Boolean(p.trial), wide = g.small ? 4 : 6, on = ui.on === k;
    if (tried) { const y = tall(g, bar(p)); c.fillStyle = up ? 'rgba(73,232,200,.13)' : 'rgba(255,107,107,.16)'; c.fillRect(x - wide, y, wide * 2, box.b - y); line(c, x - wide - 3, y, x + wide + 3, y, INK.red, on ? 2.5 : 1.6); }
    if (ui.rain && ui.rain[k]) { c.fillStyle = 'rgba(255,107,107,.5)'; for (const [a, v] of ui.rain[k]) c.fillRect(x + (a - 0.5) * wide * 2.6, tall(g, v), 1.4, 1.4); }
    if (p.early) { const y = tall(g, p.early); c.strokeStyle = INK.gold; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.stroke(); }
    if (p.carried !== undefined) {
      const y = tall(g, p.carried), colour = !tried ? INK.soft : up ? INK.cyan : INK.red;
      line(c, x, box.b, x, y, colour, up ? 2 : 1, up ? [] : [3, 3]);
      c.save(); if (up) { c.shadowColor = INK.cyan; c.shadowBlur = 18; } c.fillStyle = colour; c.beginPath(); c.arc(x, y, up ? 5 : 3.4, 0, TAU); c.fill(); c.restore();
      if (tried && !up) { c.strokeStyle = INK.red; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 3.2, box.b - 8); c.lineTo(x + 3.2, box.b - 1.6); c.moveTo(x + 3.2, box.b - 8); c.lineTo(x - 3.2, box.b - 1.6); c.stroke(); }
      if (up || on) labels.push({ x, y: Math.min(y, tried ? tall(g, bar(p)) : y, tall(g, p.early || 0.25)) - 12, s: period(p.period, view.unit), colour });
    }
  });
  const taken = [];
  for (const l of labels) { c.font = `700 ${g.small ? 11 : 12.5}px ${MONO}`; const half = c.measureText(l.s).width / 2 + 5, x = Math.max(box.l + half, Math.min(box.r - half, l.x)); let y = Math.max(box.t - 6, l.y); while (taken.some((t) => Math.abs(t.x - x) < t.half + half && Math.abs(t.y - y) < 15)) y -= 15; taken.push({ x, y, half }); text(c, l.s, x, Math.max(11, y), l.colour, g.small ? 11 : 12.5, 'center', 700); }
  if (ui.hover && ui.hover.x > box.l && ui.hover.x < box.r) line(c, ui.hover.x, box.t, ui.hover.x, box.b, 'rgba(255,255,255,.28)');
  return g;
}

/** under(view, g, x) → what is under a pointer: the nearest row of the spectrum, and the peak within reach of it */
export function under(view, g, x) {
  const at = g.x.back(x), row = view.curve ? view.curve.reduce((a, b) => (Math.abs(Math.log(b[0] / at)) < Math.abs(Math.log(a[0] / at)) ? b : a)) : null;
  let on = null, best = 13;
  view.peaks.forEach((p, k) => { const d = Math.abs(g.x.at(p.period) - x); if (d < best) { best = d; on = k; } });
  return { row, on };
}

const STRIP = { R: INK.cyan, F: INK.gold, O: '#3d5568', N: 'rgba(255,107,107,.62)' };
export const field = (w, h) => ({ l: w < 560 ? 8 : 14, r: w - (w < 560 ? 8 : 14), t: 24, b: h - 40, strip: h - 32, deep: 14 });
/** windows(canvas, view, ui) → the series through both windows, the wall, and the verdict at every later bar. ui: { bar } */
export function windows(canvas, view, ui = {}) {
  const { c, w, h } = fit(canvas), f = field(w, h), mid = (f.l + f.r) / 2, n = view.n;
  c.fillStyle = 'rgba(255,207,106,.045)'; c.fillRect(f.l, f.t, mid - f.l, f.b - f.t); c.fillStyle = 'rgba(73,232,200,.05)'; c.fillRect(mid, f.t, f.r - mid, f.b - f.t);
  const small = w < 560; text(c, small ? 'CHOSEN HERE' : 'THE DIAL AND THE CYCLES ARE CHOSEN HERE', f.l, 14, INK.gold, 10.5); text(c, small ? 'TRIED HERE' : 'AND TRIED HERE, LATER IN TIME', f.r, 14, INK.cyan, 10.5, 'right');
  if (view.path && view.path.length > 1) {
    let lo = Infinity, hi = -Infinity; for (const [, v] of view.path) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const X = (j) => f.l + (j / (2 * n - 1)) * (f.r - f.l), Y = (v) => f.b - 5 - ((v - lo) / (hi - lo || 1)) * (f.b - f.t - 10);
    for (const [from, to, colour] of [[f.l, mid, 'rgba(255,207,106,.85)'], [mid, f.r, 'rgba(73,232,200,.9)']]) { c.save(); c.beginPath(); c.rect(from, f.t, to - from, f.b - f.t); c.clip(); c.beginPath(); view.path.forEach(([j, v], i) => (i === 0 ? c.moveTo(X(j), Y(v)) : c.lineTo(X(j), Y(v)))); c.strokeStyle = colour; c.lineWidth = 1.1; c.stroke(); c.restore(); }
  }
  c.save(); c.shadowColor = '#fff'; c.shadowBlur = 12; line(c, mid, f.t - 6, mid, f.strip + f.deep, INK.ink, 2); c.restore();
  if (view.strip) { const wide = (f.r - mid) / view.strip.length; for (let j = 0; j < view.strip.length; j++) { c.fillStyle = STRIP[view.strip[j]]; c.fillRect(mid + 2 + j * wide, f.strip, Math.max(0.7, wide + 0.3), f.deep); } }
  text(c, view.strip ? (small ? 'the gate, bar by bar' : 'the gate at every later bar') : '', mid - 10, f.strip + 11, INK.muted, 10.5, 'right');
  if (view.windows) { text(c, view.windows[0], f.l, h - 4, INK.muted, 10); if (!small) text(c, view.windows[1], mid + 6, h - 4, INK.muted, 10); text(c, view.windows[2], f.r, h - 4, INK.muted, 10, 'right'); }
  if (view.strip && ui.bar !== undefined && ui.bar !== null) { const x = mid + ((ui.bar + 0.5) / view.strip.length) * (f.r - mid); line(c, x, f.t, x, f.strip + f.deep + 3, INK.ink, 1.4); c.fillStyle = INK.ink; c.beginPath(); c.arc(x, f.strip + f.deep / 2, 5, 0, TAU); c.fill(); }
  return { f, mid, bars: view.strip ? view.strip.length : 0 };
}
/** barAt(place, x) → the later bar under a pointer, or null on the earlier side */
export const barAt = ({ f, mid, bars }, x) => (bars === 0 || x < mid ? null : Math.max(0, Math.min(bars - 1, Math.floor(((x - mid) / (f.r - mid)) * bars))));
