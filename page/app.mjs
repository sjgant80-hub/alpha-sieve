// The page's own script. Every number on the instrument comes from the kernels imported here, straight from the gated files.
import { mount } from './vendor/house/crystal.js';
import { reveal, light } from './vendor/house/house.js';
import { sha256, hex } from './vendor/light/sha256.mjs';
import { disc2, starDisc, goldenPoints } from './vendor/fifth-number/src/quasi.mjs';
import { halton, kronecker } from './vendor/fifth-number/src/sampling.mjs';
import { rng } from './vendor/fifth-number/src/rng.mjs';
import { kind, text, excel, word, inside as opened } from './src/drop.mjs';
import { rung } from './src/ladder.mjs';
import { kinds } from './src/nulls.mjs';
import { crowd, against } from './src/trial.mjs';
import { bar, signer } from './src/receipt.mjs';
import { csv, named, folder, zip } from './src/export.mjs';
import { RULES2 } from './src/rules2.mjs';
import { SEATS, READERS, PAIRS } from './src/gate.mjs';
import { rulings } from './src/rulings.mjs';
import { rulings2 } from './src/rulings2.mjs';
import { rulings3 } from './src/rulings3.mjs';
import { rulings4 } from './src/rulings4.mjs';
import { rulings5 } from './src/rulings5.mjs';
import { bill, over, DESK } from './src/cost.mjs';
import * as T from './page/tell.mjs';
import * as M from './page/pulse.mjs';
import { costs, usd } from './page/costs.mjs';
import { spectrum, windows, under, barAt, INK } from './page/draw.mjs';

const $ = (id) => document.getElementById(id), html = (id, s) => { $(id).innerHTML = s; }, say = (id, s) => { $(id).textContent = s; };
const json = async (p) => { const r = await fetch(p); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, scope = $('instrument');
const first = JSON.parse($('first').textContent);
const S = { turn: 0, receipt: null, view: null, last: null, bar: null, on: null, hover: null, grow: 1, rain: null, file: null, source: null, key: null, held: null, noise: 0, busy: false };

// ── the machine: which rung it stands on, and its crew of workers ───────────────────────────────────────────────────
const machine = { touch: matchMedia('(pointer: coarse)').matches, cores: navigator.hardwareConcurrency || 4, memory: navigator.deviceMemory || 8, small: Math.min(screen.width, screen.height) < 700 };
const level = rung(first.rungs, machine) || { id: 'laptop', title: 'Laptop', workers: 2, rule: RULES2 };
const crew = [];
const hire = () => { while (crew.length < level.workers) { const w = new Worker(new URL('./page/worker.mjs', document.baseURI), { type: 'module' }), wait = new Map(); w.onmessage = ({ data }) => { const ok = wait.get(data.id); wait.delete(data.id); ok(data); }; w.onerror = (e) => { for (const ok of wait.values()) ok({ ok: false, why: e.message || 'a worker stopped' }); wait.clear(); }; crew.push({ w, wait, n: 0 }); } };
const ask = (i, q, move = []) => { hire(); const c = crew[i % crew.length], id = ++c.n; return new Promise((ok) => { c.wait.set(id, ok); c.w.postMessage({ ...q, id }, move); }); };

// ── the key: thirty-two random bytes, made here and kept here ───────────────────────────────────────────────────────
const KEY = 'alpha-sieve-key', bytesOf = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
function seed() { let h = null; try { h = localStorage.getItem(KEY); } catch { /* storage is off: the key lives as long as the page */ } h = h || S.key; if (!/^[0-9a-f]{64}$/.test(h || '')) { h = hex(crypto.getRandomValues(new Uint8Array(32))); try { localStorage.setItem(KEY, h); } catch { /* as above */ } } S.key = h; return bytesOf(h); }

// ── what is on the screen ───────────────────────────────────────────────────────────────────────────────────────────
const viewOf = (r, curve, path) => ({ unit: r.series.unit, peaks: r.peaks, curve, path, n: r.windows.moves, strip: r.gate.strip, windows: [r.windows.validation[0], r.windows.test[0], r.windows.test[1]].map(T.day) });
let crystal = null, frame = 0, plan = null, place = null;
const redraw = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (!S.view) return; if (S.view.peaks.length || S.view.curve) plan = spectrum($('spectrum'), S.view, { grow: S.grow, rain: S.rain, hover: S.hover, on: S.on }); place = windows($('time'), S.view, { bar: S.bar }); }); };
function rise() { if (still) { S.grow = 1; return redraw(); } const t0 = performance.now(); const go = (t) => { S.grow = 1 - (1 - Math.min(1, (t - t0) / 700)) ** 3; redraw(); if (S.grow < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }
const WORD = { RISING: 'R', FALLING: 'F', OPEN: 'O', 'NO READ': 'N' };

function lamp(last, words) {
  S.last = last;
  const r = S.receipt, faces = new Array(32).fill(0);
  if (last) {
    for (const who of READERS) if (last.evidence[who][0] + last.evidence[who][1]) for (const e of SEATS[who]) faces[e] = 1;
    for (const p of last.pairs) for (const e of T.landing(p.who, SEATS)) faces[16 + e] = p.silent ? 3 : 1;
  }
  if (crystal) { crystal.setFaces(faces); crystal.setEnergy(!last || last.verdict === 'NO READ' ? 0.5 : 1); }
  const word = words ? words.word : last.verdict;
  $('word').className = `word ${WORD[word] || 'N'}`; say('word', word); say('why', words ? words.why : T.why(last, r.kind));
  for (const who of READERS) {
    const e = last ? last.evidence[who] : [0, 0], [up, down] = e;
    $(`r-${who}`).style.cssText = `--n:${up};--m:${Math.max(1, up)}`; $(`f-${who}`).style.cssText = `--n:${down};--m:${Math.max(1, down)}`; say(`s-${who}`, last ? T.says(e) : 'waiting');
  }
  const cut = last ? last.pairs.filter((p) => p.silent) : [], opposed = cut.find((p) => p.space);
  html('where', !last ? '' : opposed ? `${T.NAMES[opposed.who[0]]} × ${T.NAMES[opposed.who[1]]} = 0, on the space of ${opposed.space.map((v) => T.esc(T.vector(v))).join(', ')}` : cut.length ? `${cut.map((p) => `${T.NAMES[p.who[0]]} × ${T.NAMES[p.who[1]]} = 0`).join(' · ')}` : last.pairs.map((p) => `${T.NAMES[p.who[0]]} × ${T.NAMES[p.who[1]]} ≠ 0`).join(' · '));
  algebra(last);
}
function algebra(last) {
  if (!last) return html('algebra', '<p>There is nothing to multiply until three readers have spoken.</p>');
  const v = Object.fromEntries(READERS.map((who) => [who, last.vectors[who]]));
  html('algebra', `${READERS.map((who) => `<div><b>${T.NAMES[who]}</b> = ${T.vector(v[who])}</div>`).join('')}<br>${last.pairs.map((p) => `<div><b>${T.NAMES[p.who[0]]} × ${T.NAMES[p.who[1]]}</b> = ${T.vector(p.product)}${p.silent ? ` <span class="fail">cancelled, ${p.why}</span>` : ' <span class="pass">heard</span>'}${p.space ? `<br>&nbsp;&nbsp;everything ${T.NAMES[p.who[0]]} destroys: ${p.space.map(T.vector).join(' &nbsp;·&nbsp; ')}` : ''}</div>`).join('')}`);
}
/** at(j) → the lamp at one later bar, with that bar's own receipt; null is the last bar */
function at(j) {
  const r = S.receipt; if (!r || r.kind !== 'series' || r.refused) return;
  S.bar = j; const one = j === null ? null : bar(r, j), n = r.windows.moves, k = j ?? n - 1;
  lamp(one || r.gate.last);
  const c = r.gate.counts; html('bar', `bar <b>${(k + 1).toLocaleString('en-GB')}</b> of ${n.toLocaleString('en-GB')}${one ? ` · its own receipt <b>${one.hash.slice(0, 12)}</b>` : ' · the last one'} · over the window: <span class="cy">rising ${c.RISING}</span> · <span class="gd">falling ${c.FALLING}</span> · open ${c.OPEN} · <span class="rd">no read ${c['NO READ']}</span>`);
  redraw();
}
function dial(r, held) {
  const rows = r && r.dial ? r.dial.rows : [];
  for (const b of document.querySelectorAll('.stop')) {
    const row = rows.find((x) => String(x.sigma) === b.dataset.sigma);
    b.style.setProperty('--auc', row ? Math.min(1, Math.max(0, (row.auc - 0.5) / 0.3)).toFixed(3) : 0); b.classList.toggle('set', !!r && !!r.dial && r.dial.sigma === Number(b.dataset.sigma)); b.classList.toggle('held', held === Number(b.dataset.sigma)); b.disabled = S.busy || !row; b.title = row ? `σ ${b.dataset.sigma}: scored ${row.auc.toFixed(3)} on the earlier window, from ${row.periods} periods` : '';
  }
  html('dialsay', held ? `held by hand at <b>${held}</b>: never signed` : r && r.dial ? T.dial(rows, r.dial.sigma) : 'waiting for a series');
}
const heading = (r) => { const a = r.kind === 'series' && !r.refused ? r.forward.alive : null; return a === null ? T.esc(T.heading(r)) : T.esc(T.heading(r)).replace(/(None lives|\d+ lives?)/, `<b${a ? '' : ' class="none"'}>$1</b>`); };
function peakLine(k) {
  const v = S.view, p = v && v.peaks[k]; if (!p) return '';
  if (!p.trial) return `<b>${T.period(p.period, v.unit)}</b> · stood <span class="gd">${T.times(p.early)}</span> above background in the earlier window · on trial`;
  const by = T.missed(p, S.receipt.rules.alpha);
  return `<b>${T.period(p.period, v.unit)}</b> · earlier <span class="gd">${T.times(p.early)}</span> · carried forward <span class="${p.alive ? 'cy' : 'rd'}">${T.times(p.carried)}</span> · bar <span class="rd">${T.times(T.bar(p))}</span> · ${p.alive ? `<span class="cy">lives</span>, worst p ${T.chance(T.worst(p))}` : `<span class="rd">dead</span>: beaten by ${by}`}`;
}
function legend() { const v = S.view; html('peak', S.on !== null ? peakLine(S.on) : S.hover && S.hover.row ? `<b>${T.period(S.hover.row[0], v.unit)}</b> · earlier <span class="gd">${T.times(S.hover.row[1])}</span> · later <span class="cy">${T.times(S.hover.row[2])}</span> background` : '<span class="gd">○ earlier window</span> · <span class="cy">● lives</span> · <span class="rd">● dead</span> · <span class="rd">▬ the bar its copies set</span> · point at a cycle'); }

/** beat(hands, title) → the hands of the calendar on the screen: when it moves, in both windows */
function beat(hands, title, alpha) { S.hands = hands; html('beattitle', title); html('beats', hands ? M.charts(hands, alpha) : ''); $('beat').classList.toggle('none', !hands); aim(); }
const aim = (h, b) => html('beatsay', h ? M.point(h, b) : S.hands ? '<span class="gd">▬ taught earlier</span> · <span class="cy">▮ later</span> · point at a bar' : '');
/** show(receipt, curve, path, more) → a finished reading on the screen, whether it was made here, reopened or shipped */
function show(r, curve, path, more = {}) {
  Object.assign(S, { receipt: r, curve, path, rain: null, bar: null, on: null, hover: null, held: more.held || null });
  const filing = r.kind === 'filing', no = !filing && r.refused;
  scope.classList.toggle('filing', filing); scope.classList.toggle('blank', !!no || (!filing && !curve)); scope.classList.remove('turning');
  beat(r.pulse ? r.pulse.hands : null, filing || no ? '' : M.heading(r), r.rules && r.rules.alpha); $('beat').hidden = filing || !!no;
  html('title', heading(r)); say('from', T.from(r)); $('from').title = T.came(r) ? `Each window is held against its own usual move: ${T.few(r.size.early)} earlier, ${T.few(r.size.late)} later` : '';
  if (filing) {
    S.view = null; html('lines', r.lines.length ? `<table><thead><tr><th>reader</th><th>line</th><th class="n">this year</th><th class="n">last year</th><th>says</th><th class="n">${r.pages.count > 1 ? 'page' : 'row'}</th></tr></thead><tbody>${r.lines.map((l) => `<tr><td>${T.NAMES[l.reader]}</td><td>${T.esc(l.label)}</td><td class="n">${l.now.toLocaleString('en-GB')}</td><td class="n">${l.before.toLocaleString('en-GB')}</td><td class="${l.way > 0 ? 'pass' : 'pend'}">${l.way === 0 ? 'unchanged' : l.way > 0 ? 'a rise' : 'a fall'}</td><td class="n">${r.pages.count > 1 ? l.page : l.row ?? l.page}</td></tr>`).join('')}</tbody></table>` : '<p>No line of any of the three statements was found in this document.</p>');
    html('peak', (r.file.broken ? `<span class="gd">${T.broken(r.file.broken)}</span>. ` : '') + (r.pages.unread.length ? `<span class="gd">${T.plural(r.pages.unread.length, 'page')} could not be read as text</span>: ${r.pages.unread.slice(0, 8).map((p) => `${p.page} (${p.state})`).join(', ')}${r.pages.unread.some((p) => p.state === 'cut off') ? '. Cut off: printed wider than its paper. Print it smaller, or drop the web page itself' : ''}` : 'every page was read as text')); html('bar', ''); lamp(r.gate.last);
  } else if (no) {
    S.view = null; document.querySelector('.hold').dataset.empty = `${r.refused.word === 'FLAT' ? 'Nothing moves in one of the two windows.' : `${r.refused.have} moves is too short.`} The instrument does not answer.`;
    lamp(null, { word: r.refused.word, why: `${r.refused.why}. This has ${r.refused.have}; it needs ${r.refused.need}.` }); html('peak', ''); html('bar', ''); for (const id of ['spectrum', 'time']) { const c = $(id); c.width = c.width; }
  } else {
    S.view = viewOf(r, curve, path); document.querySelector('.hold').dataset.empty = 'This receipt carries its numbers and not its picture. Drop the replay, or the data, to see the spectrum.';
    at(null); legend(); if (more.still) redraw(); else rise();
  }
  dial(filing || no ? null : r, S.held);
  const signed = Boolean(r.signature);
  for (const id of ['save-receipt', 'save-replay']) $(id).disabled = !signed || S.busy; $('save-png').disabled = !S.view || !curve || S.busy; $('save-csv').disabled = (filing ? !r.lines.length : !S.view || !curve) || S.busy; $('save-beat').disabled = !r.pulse || S.busy; $('save-replay').disabled ||= !curve; $('noise').disabled = !S.source || S.busy;
}
const tell = (s, share = null) => { html('tell', `${share === null ? '' : `<span class="meter"><i style="width:${(100 * share).toFixed(1)}%"></i></span>`}<span>${s}</span>`); };
/** outcome() → what a request came to: the reading on the screen, and what was said about it. fault(why) → { why }. A request that
 *  lost its turn to a later one comes to nothing */
const outcome = () => ({ receipt: S.receipt, curve: S.curve, path: S.path, look: S.source ? S.look : null, source: S.source && { ...S.source, text: null }, said: $('tell').innerHTML });
const fault = (why) => { S.busy = false; scope.classList.remove('turning'); tell(`<span class="bad">Not read: ${T.esc(why)}.</span>${S.receipt ? ' The last reading is still on the screen.' : ''}`); if (S.receipt) show(S.receipt, S.curve, S.path, { still: true, held: S.held }); return { why }; };
function working() { S.busy = true; for (const id of ['save-receipt', 'save-replay', 'save-csv', 'save-png', 'save-beat', 'noise']) $(id).disabled = true; for (const b of document.querySelectorAll('.stop')) b.disabled = true; }

// ── a reading ───────────────────────────────────────────────────────────────────────────────────────────────────────
/** pending(job, view) → the cycles as they stand before their trial */
const pending = (job) => job.found.map((p, k) => ({ period: p.period, u: p.u, early: p.height, later: job.later[k], carried: job.carried[k] }));
async function read(source, held = null, me = ++S.turn) {
  const t0 = performance.now(), rule = level.rule, own = () => me === S.turn, key = `r${me}`, q = { text: source.text, name: source.name, choice: source.choice, noise: source.noise || 0, rule };
  S.source = source; working(); scope.classList.remove('filing', 'blank'); if (!held) scope.classList.add('turning'); S.rain = null; S.on = null; S.bar = null;
  tell(held ? `Holding the dial at ${held}` : 'Finding the two windows');
  if (!held) {
    const look = await ask(1, { ask: 'look', ...q }); if (!own()) return;
    if (look.why && !look.series) return fault(look.why);
    choices(look.series, source);
    if (look.path) { S.view = { unit: 'row', peaks: [], curve: null, path: look.path, n: look.size, strip: null, windows: null }; place = windows($('time'), S.view, {}); tell(`Turning the dial on the earlier ${look.size.toLocaleString('en-GB')} moves. The later ${look.size.toLocaleString('en-GB')} are not looked at`); }
  }
  const got = await ask(0, held ? { ask: 'hold', from: S.kept, key, sigma: held, rule } : { ask: 'open', key, ...q }); if (!own()) return;
  if (got.why && !got.job) return fault(got.why);
  const { job } = got, file = source.file;
  if (job.refused) { const c = await ask(0, { ask: 'close', key, sheets: null, file, rule, seed: seed() }); if (!own()) return; S.busy = false; tell(`Refused, in ${((performance.now() - t0) / 1000).toFixed(1)} s. A refusal is a result: it is signed and can be saved.`); show(c.receipt, null, null); return outcome(); }
  if (!held) S.kept = key;
  scope.classList.remove('turning');
  // the calendar owes nothing to the dial: a reading held by hand keeps the trial the free one gave it
  const { P } = got, names = kinds(job.size), tried = P && !held, total = names.length * (rule.draws + (tried ? rule.beats : 0)), peaks = pending(job), rain = peaks.map(() => []);
  S.view = { unit: job.unit, peaks, curve: got.curve, path: got.path, n: job.size, strip: null, windows: S.view && S.view.windows }; S.rain = rain; legend(); rise();
  if (tried) { beat(P.hands, `When it moves: ${T.plural(P.hands.length, 'hand')} of the calendar on trial`); $('beat').hidden = false; }
  html('title', `${T.plural(peaks.length, 'cycle')} on trial, each against ${total.toLocaleString('en-GB')} scrambled copies`); say('from', source.name);
  await Promise.all(crew.map((_, i) => (i === 0 ? null : ask(i, { ask: 'keep', key, series: got.series, job, P })))); if (!own()) return;
  const cut = (of, draws, step) => names.flatMap((name) => Array.from({ length: Math.ceil(draws / step(name)) }, (_, i) => [name, i * step(name), Math.min(draws, (i + 1) * step(name)), of]));
  const jobs = [...cut('peaks', rule.draws, (name) => (name === 'iaaft' ? 25 : name === 'phase' ? 111 : 250)), ...(tried ? cut('beats', rule.beats, (name) => (name === 'iaaft' ? 25 : 60)) : [])].sort((a, b) => a[1] - b[1]);
  const blank = (draws) => Object.fromEntries(names.map((n) => [n, new Array(draws)])), sheets = blank(rule.draws), beats = blank(rule.beats); let done = 0, drawn = 0, broken = null;
  await Promise.all(crew.map(async (_, i) => {
    for (let j = jobs.shift(); j && own() && !broken; j = jobs.shift()) {
      const a = await ask(i, { ask: 'sheet', key, name: j[0], from: j[1], to: j[2], of: j[3], rule }); if (!own()) return;
      if (!a.rows) { broken = a.why; return; }
      if (a.of === 'beats') { a.rows.forEach((row, b) => { beats[a.name][a.from + b] = row; }); done += a.rows.length; continue; }
      a.rows.forEach((row, b) => { sheets[a.name][a.from + b] = row; if ((a.from + b) % Math.ceil(total / 900) === 0) row.forEach((v, k) => rain[k].push([((a.from + b) * 0.618034) % 1, Math.abs(v)])); }); done += a.rows.length;
      if (performance.now() - drawn > 160) { drawn = performance.now(); tell(`${done.toLocaleString('en-GB')} of ${total.toLocaleString('en-GB')} copies have tried to reach them, on ${T.plural(crew.length, 'worker')}`, done / total); standing(job, sheets, peaks, rule); redraw(); }
    }
  }));
  if (!own()) return; if (broken) return fault(broken);
  const c = await ask(0, { ask: 'close', key, sheets, beats, file, rule, seed: seed(), held }); if (!own()) return;
  if (!c.receipt) return fault(c.why || 'the reading could not be finished');
  if (held && S.free && S.free.receipt.pulse) c.receipt.pulse = S.free.receipt.pulse;
  S.busy = false; if (!held) say('keyprint', signer(c.receipt)); const took = ((performance.now() - t0) / 1000).toFixed(1);
  show(c.receipt, got.curve, got.path, { held }); tell(`${total.toLocaleString('en-GB')} copies tried in ${took} s on this ${level.title.toLowerCase()}, ${T.plural(crew.length, 'worker')}. ${held ? '<span class="gold">The dial is held by hand, so this is shown and never signed.</span>' : source.noise ? `<span class="gold">This is your series with its order destroyed (shuffle ${source.noise}): what lives here is luck.</span>` : same(source, c.receipt, c.was)}`); return outcome();
}
/** the peaks' standing while the copies are still coming in */
function standing(job, sheets, peaks, rule) {
  const now = Object.values(sheets).map((rows) => rows.filter(Boolean)).filter((rows) => rows.length >= 30).map((rows) => against(job.carried, crowd(rows), rule.alpha)).filter(Boolean);
  if (now.length === 5 || now.length === Object.keys(sheets).length) peaks.forEach((p, k) => { const b = Math.max(...now.map((t) => t[k].bar)); p.trial = { phase: { bar: b, p: 1 }, iaaft: { bar: b, p: 1 }, block: { bar: b, p: 1 } }; p.alive = now.every((t) => t[k].p <= rule.alpha) ? true : undefined; });
}
/** same(source, receipt, was) → this machine's receipt held against the one made elsewhere: the one the page shipped with, or a
 *  sealed run's. A receipt has come to hold more since the first two runs, so theirs are held against what it held then */
const RUN = { 1: ['round one’s sealed run made', ' This one also says when it moves, and how much of its size arrived.'], 2: ['round two’s sealed run made', ' This one also says how much of its size arrived.'], 3: ['the third sealed run made', ''] };
function same(source, r, was) {
  const plain = !source.choice || (!source.choice.column && !source.choice.how), shipped = plain && source.id === 'gb-power', run = plain && level.id === 'laptop' ? [3, 2, 1].find((k) => first.sealed[k][source.id]) : undefined, by = ` Signed by ${signer(r)}.`;
  if (!shipped && !run) return `<span class="ok">Signed with this machine's key, ${signer(r)}.</span>`;
  const [whose, since] = shipped ? ['this page shipped with', ''] : RUN[run], here = shipped || run === 3 ? r.receiptHash : was[run], there = (shipped ? first.hashes.rungs[level.id] : first.sealed[run][source.id]).receiptHash;
  return here === there ? `<span class="ok">The same receipt, digit for digit, as the one ${whose}: ${here.slice(0, 16)}.${since}${by}</span>` : `<span class="bad">This is not the receipt ${whose}: ${String(here).slice(0, 16)}, not ${there.slice(0, 16)}.</span>`;
}
function choices(s, source) {
  const many = s.columns.length > 1, own = !source.id; S.look = s;
  $('pick').classList.toggle('on', own || many);
  html('column', s.columns.map((c) => `<option${c === s.column ? ' selected' : ''}>${T.esc(c)}</option>`).join('')); $('taken').value = (source.choice && source.choice.how) || 'auto';
  say('picked', `${s.rows.toLocaleString('en-GB')} rows${s.skipped ? `, ${s.skipped.toLocaleString('en-GB')} without a number` : ''}${s.dates ? `, dates read as ${s.dates}` : ', no dates found: rows are counted'}${s.bar ? `, ticks made into ${s.bar}-second bars` : ''}${s.volume ? ', with volume' : ''}${T.laid(s.laid)}`);
}

// ── what can be dropped ─────────────────────────────────────────────────────────────────────────────────────────────
// each thing asked for takes one turn, when it is asked for, and keeps it to the end: whichever file opens first, the last one
// asked for is the one on the screen
async function take(file) {
  const me = ++S.turn, own = () => me === S.turn;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer()), k = kind(bytes); if (!own()) return; $('example').value = '';
    if (!k || k.kind === null) return fault(k ? k.why : 'this file could not be opened');
    const about = { name: file.name, bytes: bytes.length, sha256: hex(sha256(bytes)) }, table = (t) => read({ text: t, name: file.name, file: about }, null, me);
    if (k.kind === 'table') return await table(text(bytes));
    if (k.kind === 'zip') { const z = await opened(bytes); return own() ? fault(z.why) : undefined; }                        // several() has opened every archive that opens
    if (k.kind === 'excel') { const x = await excel(bytes); if (!own()) return; if (!x.ok) return fault(x.why); return await table(x.text); }
    if (k.kind === 'replay') { tell('Opening the replay'); const r = await ask(0, { ask: 'reopen', bytes }); if (!own()) return; if (!r.receipt) return fault(r.why); S.busy = false; S.source = null; show(r.receipt, r.curve.length ? r.curve : null, r.path); tell(`<span class="ok">A replay, reopened. Its receipt verifies, signed by ${signer(r.receipt)}.</span>`); return outcome(); }
    if (k.kind === 'receipt') return await check(text(bytes), me);
    if (k.kind === 'word') { const d = await word(bytes); if (!own()) return; if (!d.ok) return fault(d.why); return await filing({ kind: 'word', pages: d.pages, file: about }, me); }
    return await filing({ kind: k.kind, bytes, text: k.kind === 'web' ? text(bytes) : null, file: about }, me);
  } catch (e) { return own() ? fault(e && e.message ? e.message : 'this file could not be opened') : undefined; }
}
async function filing(q, me = ++S.turn) {
  const t0 = performance.now(); working(); S.source = null; $('pick').classList.remove('on'); tell(`Reading ${T.esc(q.file.name)} on this machine`);
  const r = await ask(0, { ask: 'filing', ...q, rule: level.rule, seed: seed() }); if (me !== S.turn) return; if (!r.receipt) return fault(r.why);
  S.busy = false; show(r.receipt, null, null); tell(`Read in ${((performance.now() - t0) / 1000).toFixed(1)} s. A filing holds this year and last year: the gate reads it, and there is nothing in it for a spectrum. <span class="ok">Signed with this machine's key, ${signer(r.receipt)}.</span>`); return outcome();
}
async function check(paper, me = ++S.turn) {
  tell('Working the receipt out again'); const { verdict: v } = await ask(0, { ask: 'check', text: paper }); if (me !== S.turn) return;
  if (!v || !v.valid) return fault(`this receipt does not verify. ${v ? v.why : 'It cannot be read'}`);
  S.busy = false; S.source = null; show(v.receipt, null, null); tell(`<span class="ok">This receipt verifies: ${v.checks.map((c) => c.name).join(', ')}. Signed by ${v.signer}.</span>`); return outcome();
}
const get = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(`${path} could not be fetched: it is kept for offline use once it has been opened`); return new Uint8Array(await r.arrayBuffer()); };
async function example(id) {
  const x = first.sources.find((s) => s.id === id); if (!x) return;
  const me = ++S.turn;
  try { $('example').value = id; working(); tell(`Opening ${T.esc(x.title)}`); const bytes = await get(x.file); if (me !== S.turn) return; const about = { name: x.name, bytes: bytes.length, sha256: hex(sha256(bytes)) }; if (about.sha256 !== x.sha256) return fault('this worked example no longer has the bytes it was pinned at'); if (x.filing) return await filing({ kind: 'pdf', bytes, file: about }, me); await read({ id, text: text(bytes), name: x.name, file: about }, null, me); } catch (e) { if (me === S.turn) fault(e.message); }
}

// ── several files at once: read in turn, each kept in the tray with its own receipt ─────────────────────────────────
// asking for anything else while they are being read takes the turn, as it always does; the files not yet read wait in the tray
const tray = { list: [], run: 0, on: null }, NOISE = /^(\.|desktop\.ini$|thumbs\.db$)/i;
const lives = (r) => (r.kind === 'filing' ? T.plural(r.lines.length, 'line') : r.refused ? `${r.refused.have} moves` : `${r.forward.alive} of ${r.peaks.length} live`);
function shelf() {
  const { list } = tray, held = document.activeElement && document.activeElement.dataset.i, left = list.filter((x) => x.state === 'waiting').length, read = list.filter((x) => x.got).length, going = list.some((x) => x.state === 'reading');
  $('tray').classList.toggle('on', list.length > 1);
  html('tray', `<div class="tray-row">${list.map((x, i) => { const r = x.got && x.got.receipt, word = r && (r.kind === 'series' && r.refused ? r.refused.word : r.gate.last.verdict); return `<button type="button" class="tray-file ${r ? WORD[word] || 'N' : x.state}${x === tray.on ? ' at' : ''}" data-i="${i}" aria-pressed="${x === tray.on}" title="${T.esc(x.name)}"><i></i><b>${T.esc(x.name)}</b><span>${r ? `${word} · ${lives(r)}` : x.state === 'bad' ? 'not read' : x.state}</span></button>`; }).join('')}</div><div class="tray-do">${left && !going ? `<button type="button" class="mini" data-do="onward">Read the other ${left}</button>` : ''}<button type="button" class="mini" data-do="all"${read ? '' : ' disabled'}>Save all ${read}</button><button type="button" class="mini" data-do="clear">Clear</button></div>`);
  const at = $('tray').querySelector(held ? `[data-i="${held}"]` : '.tray-file.reading'); if (at && held) at.focus(); if (at) at.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const pause = () => { tray.run++; for (const x of tray.list) if (x.state === 'reading') x.state = 'waiting'; };
async function onward(one) {
  pause(); const run = tray.run;
  for (one = one || tray.list.find((x) => x.state === 'waiting'); one; one = tray.list.find((x) => x.state === 'waiting')) {
    one.state = 'reading'; tray.on = one; shelf();
    const end = await take(one.file); if (run !== tray.run) return;
    if (!end) { one.state = 'waiting'; tray.on = null; return shelf(); }
    Object.assign(one, end.receipt ? { state: 'read', got: end } : { state: 'bad', why: end.why }); shelf();
  }
  const bad = tray.list.filter((x) => x.state === 'bad').length;
  tell(`<span class="ok">${T.plural(tray.list.length - bad, 'file')} read, one after another${bad ? `, and ${bad} could not be: press ${bad === 1 ? 'it' : 'one'} for the reason` : ''}.</span> Press any to see its reading. Save all puts the receipts, a table and the verifier in one zip.`);
}
/** unpacked(file) → a zip archive is the files it holds that can be read here, each under its own name; anything else, and an archive that will not open, is itself */
async function unpacked(file) {
  if (hex(new Uint8Array(await file.slice(0, 4).arrayBuffer())) !== '504b0304') return [file];
  const bytes = new Uint8Array(await file.arrayBuffer()), z = kind(bytes)?.kind === 'zip' ? (tell(`Opening ${T.esc(file.name)}`), await opened(bytes)) : { ok: false };
  return z.ok ? z.files.map((f) => new File([f.bytes], f.name)) : [file];
}
/** several(files) → one file is read; more than one, or any more while the tray is out, join the tray */
async function several(files) {
  const at = S.turn, list = (await Promise.all(files.filter((f) => !NOISE.test(f.name)).map((f) => unpacked(f).catch(() => [f])))).flat().sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  if (S.turn !== at && !tray.list.length) return;                                                                          // something else was asked for while an archive was being opened
  if (!list.length) return fault('there is no file in what was dropped');
  if (list.length === 1 && !tray.list.length) return take(list[0]);
  tray.list.push(...list.map((file) => ({ file, name: file.name, state: 'waiting', got: null, why: null })));
  if (tray.list.some((x) => x.state === 'reading')) return shelf();
  return onward();
}
/** bring(one) → a reading from the tray back on the screen, with its data behind it so that it can be shuffled or held by hand */
async function bring(one) {
  if (one.state === 'waiting') return onward(one);
  if (one.state === 'reading') return;
  pause(); const me = ++S.turn; S.busy = false; tray.on = one; scope.classList.remove('turning');
  if (one.why) { shelf(); return fault(one.why); }
  const g = one.got; Object.assign(S, { source: null, kept: null });
  if (g.source) choices(g.look, g.source); else $('pick').classList.remove('on');
  show(g.receipt, g.curve, g.path); html('tell', g.said); shelf();
  if (g.source) try { const bytes = new Uint8Array(await one.file.arrayBuffer()), t = kind(bytes).kind === 'excel' ? (await excel(bytes)).text : text(bytes); if (me === S.turn) { S.source = { ...g.source, text: t }; $('noise').disabled = false; } } catch { /* the file has moved since: its reading is still here, and nothing more can be asked of it */ }
}
$('tray').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.i) return bring(tray.list[b.dataset.i]);
  if (b.dataset.do === 'onward') return onward();
  if (b.dataset.do === 'clear') { const going = tray.list.some((x) => x.state === 'reading'); pause(); Object.assign(tray, { list: [], on: null }); shelf(); if (going) { S.turn++; S.busy = false; if (S.receipt) show(S.receipt, S.curve, S.path, { still: true }); tell('Stopped. The last finished reading is on the screen.'); } return; }
  save('alpha-sieve-receipts.zip', [zip([...folder(tray.list.filter((x) => x.got || x.why).map((x) => ({ name: x.name, receipt: x.got && x.got.receipt, why: x.why }))), { name: 'verify.mjs', bytes: await get('./verify.mjs') }])], 'application/zip');
});
/** inside(entry) → every file in a dropped folder, to the bottom */
const inside = (entry) => new Promise((ok) => {
  if (entry.isFile) return entry.file((f) => ok([f]), () => ok([]));
  const reader = entry.createReader(), all = [], more = () => reader.readEntries(async (some) => { if (!some.length) return ok((await Promise.all(all.map(inside))).flat()); all.push(...some); more(); }, () => ok([])); more();
});
const dropped = async (d) => { const files = [...d.files], entries = [...d.items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean); return entries.some((e) => e.isDirectory) ? (await Promise.all(entries.map(inside))).flat() : files; };

// ── what leaves the machine: only what its owner saves ──────────────────────────────────────────────────────────────
function save(name, parts, type) { const a = document.createElement('a'), url = URL.createObjectURL(new Blob(parts, { type })); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
$('save-receipt').addEventListener('click', () => save(named(S.receipt.file.name, 'receipt.json'), [JSON.stringify(S.receipt, null, 1) + '\n'], 'application/json'));
$('save-csv').addEventListener('click', () => S.receipt.kind === 'filing' ? save(named(S.receipt.file.name, 'lines.csv'), [csv(['reader', 'line', 'this_year', 'last_year', 'says', 'page', 'row'], S.receipt.lines.map((l) => [l.reader, `"${l.label.split('"').join('""')}"`, l.now, l.before, l.way === 0 ? 'unchanged' : l.way > 0 ? 'rise' : 'fall', l.page, l.row ?? '']))], 'text/csv') : save(named(S.receipt.file.name, 'spectrum.csv'), [csv([`period_${S.view.unit}s`, 'height_earlier_window', 'height_later_window'], S.curve)], 'text/csv'));
$('save-beat').addEventListener('click', () => save(named(S.receipt.file.name, 'when-it-moves.csv'), [csv(['hand', 'place', 'earlier_window', 'later_window', 'trial'], M.rows(S.receipt.pulse.hands))], 'text/csv'));
$('save-replay').addEventListener('click', async () => { const { bytes } = await ask(0, { ask: 'pack', receipt: S.receipt, curve: S.curve, path: S.path }); if (bytes) save(named(S.receipt.file.name, 'replay.sieve'), [bytes], 'application/octet-stream'); });
$('save-png').addEventListener('click', () => {
  const r = S.receipt, sheet = document.createElement('canvas'), c = sheet.getContext('2d'), sky = document.createElement('canvas'), low = document.createElement('canvas'); sheet.width = 2000; sheet.height = 1250;
  for (const [el, w, h] of [[sky, 1000, 400], [low, 1000, 160]]) Object.defineProperty(el, 'clientWidth', { value: w }), Object.defineProperty(el, 'clientHeight', { value: h });
  spectrum(sky, S.view, {}); windows(low, S.view, { bar: S.bar }); c.fillStyle = INK.bg; c.fillRect(0, 0, 2000, 1250); c.drawImage(sky, 0, 90, 2000, 800); c.drawImage(low, 0, 905, 2000, 285);
  c.fillStyle = INK.ink; c.font = "600 34px 'Fraunces', serif"; c.fillText(T.heading(r), 30, 58); c.fillStyle = INK.muted; c.font = "500 20px 'JetBrains Mono', monospace"; c.fillText(`${r.file.name} · σ ${S.held ? `${S.held}, held by hand` : r.dial.sigma} · ${S.last.verdict} · ${S.held ? 'never signed' : `receipt ${r.receiptHash}`}`, 30, 1228);
  sheet.toBlob((b) => save(named(r.file.name, 'spectrum.png'), [b], 'image/png'), 'image/png');
});

// ── the controls ────────────────────────────────────────────────────────────────────────────────────────────────────
$('open').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => { const f = [...$('file').files]; $('file').value = ''; if (f.length) several(f); });
if (matchMedia('(max-width:700px)').matches) $('example').options[0].text = 'Examples';
$('example').addEventListener('change', () => { if ($('example').value) example($('example').value); });
$('noise').addEventListener('click', () => { S.noise += 1; read({ ...S.source, noise: S.noise }); });
// another column, or another way to take moves, reads the file again; if it came from the tray, the tray keeps the new reading
const again = async () => {
  if (!S.source) return; const one = tray.list.find((x) => x.got && x.got.source && x.got.source.file === S.source.file);
  const end = await read({ ...S.source, noise: 0, choice: { column: $('column').value, ...($('taken').value === 'auto' ? {} : { how: $('taken').value }) } });
  if (one && end && end.receipt) { one.got = end; shelf(); }
};
$('column').addEventListener('change', again); $('taken').addEventListener('change', again);
for (const b of document.querySelectorAll('.stop')) b.addEventListener('click', async () => {
  const sigma = Number(b.dataset.sigma); if (S.busy || !S.receipt || !S.receipt.dial) return;
  if (sigma === S.receipt.dial.sigma && !S.held) return tell(`σ ${sigma} is where the earlier window set the dial.`);
  if (!S.source) return tell('<span class="gold">A reopened reading carries no data to turn the dial on. Load the file itself to hold the dial by hand.</span>');
  if (S.held && sigma === S.free.receipt.dial.sigma) { const f = S.free; show(f.receipt, f.curve, f.path); return tell('<span class="ok">Let go: the dial is back where the earlier window set it.</span>'); }
  if (!S.held) S.free = { receipt: S.receipt, curve: S.curve, path: S.path };
  if (!S.kept) { await read(S.source); S.free = { receipt: S.receipt, curve: S.curve, path: S.path }; }
  read(S.source, sigma);
});
const over_ = (e) => { const i = e.target.closest('.bars i'); if (i && S.hands) aim(S.hands[i.parentElement.dataset.k], Number(i.dataset.b)); else aim(); };
$('beats').addEventListener('pointerover', over_); $('beats').addEventListener('pointerdown', over_); $('beats').addEventListener('pointerleave', () => aim());
const sky = $('spectrum'), time = $('time');
sky.addEventListener('pointermove', (e) => { if (!S.view || !plan || !S.view.peaks.length) return; const x = e.clientX - sky.getBoundingClientRect().left, u = under(S.view, plan, x); S.hover = { x, row: u.row }; S.on = u.on; legend(); redraw(); });
sky.addEventListener('pointerleave', () => { S.hover = null; S.on = null; if (S.view) { legend(); redraw(); } });
const scrub = (e) => { if (S.busy || !place || !S.view || !S.view.strip) return; const j = barAt(place, e.clientX - time.getBoundingClientRect().left); if (j !== null) at(j); };
time.addEventListener('pointerdown', (e) => { time.setPointerCapture(e.pointerId); scrub(e); }); time.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') scrub(e); }); time.addEventListener('pointerleave', (e) => { if (!e.buttons && !S.busy && S.bar !== null) at(null); });
time.addEventListener('keydown', (e) => { const step = { ArrowLeft: -1, ArrowRight: 1, PageUp: -50, PageDown: 50 }[e.key]; if (!step || !S.view || !S.view.strip) return; e.preventDefault(); const n = S.view.strip.length; at(Math.max(0, Math.min(n - 1, (S.bar ?? n - 1) + step))); });
sky.addEventListener('keydown', (e) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step || !S.view || !S.view.peaks.length) return; e.preventDefault(); const order = S.view.peaks.map((p, k) => k).sort((a, b) => S.view.peaks[a].period - S.view.peaks[b].period), i = order.indexOf(S.on); S.on = order[i < 0 ? 0 : (i + step + order.length) % order.length]; legend(); redraw(); });
new ResizeObserver(redraw).observe(sky); new ResizeObserver(redraw).observe(time);
let deep = 0; addEventListener('dragenter', (e) => { e.preventDefault(); deep++; $('dropnow').classList.add('on'); }); addEventListener('dragleave', () => { if (--deep <= 0) { deep = 0; $('dropnow').classList.remove('on'); } }); addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); deep = 0; $('dropnow').classList.remove('on'); if (e.dataTransfer) dropped(e.dataTransfer).then(several); });

// ── below the instrument ────────────────────────────────────────────────────────────────────────────────────────────
const unfold = () => { const el = location.hash.length > 1 && $(location.hash.slice(1)); if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView(); } };
addEventListener('hashchange', unfold); for (const a of document.querySelectorAll('a[href^="#"]')) a.addEventListener('click', () => setTimeout(unfold)); unfold();
for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => { scope.scrollIntoView(); example(b.dataset.open); });
$('again').addEventListener('click', async () => {
  say('againsay', 'working them out from the record');
  try { const [one, run, three, four, five] = await Promise.all(['run', 'run-2', 'run-3', 'run-4', 'run-5'].map((f) => json(`./data/${f}.json`))), as = (made, r) => JSON.stringify(made) === JSON.stringify(r.rulings); html('againsay', as(rulings2(run), run) && as(rulings(one), one) && as(rulings3(three), three) && as(rulings4(four), four) && as(rulings5(five), five) ? `<span class="pass">All eighteen come out the same, from ${run.series.length} series, ${run.rulings[14].of.toLocaleString('en-GB')} noise readings and ${run.again.length} repeats. So do round one’s thirteen, the third run’s six, the fourth’s five and the fifth’s six.</span>` : '<span class="fail">They do not come out the same.</span>'); } catch (e) { say('againsay', e.message); }
});
$('duel').addEventListener('click', () => {
  say('duelsay', 'spreading the points'); setTimeout(() => {
    const plain = Array.from({ length: 20 }, (_, s) => { const r = rng(s + 1); return starDisc(Array.from({ length: 100000 }, () => r())); }).reduce((a, b) => a + b, 0) / 20, golden = starDisc(goldenPoints(100000)), a = disc2(kronecker(1000, [Math.LN2, Math.log(3)]), 24), b = disc2(halton(1000, [2, 3]), 24);
    html('duelsay', `On this machine: <span class="pass">${golden.toExponential(1)} against ${plain.toExponential(1)}, ${Math.round(plain / golden)}× better</span>; and <span class="fail">${a.toFixed(4)} against ${b.toFixed(4)}, ${(a / b).toFixed(2)}× worse</span>.`);
  }, 30);
});
const desk = { ...DESK }; let cost = bill(first.prices, desk);
for (const i of document.querySelectorAll('[data-desk]')) i.addEventListener('input', () => {
  const v = Number(i.value); if (i.value === '' || !Number.isFinite(v) || v < 0) return; desk[i.dataset.desk] = v; const b = bill(first.prices, desk); if (!b) return; cost = b; const f = over(b, 5, first.cpi.rise);
  say('costnow', usd(b.now)); say('costhere', T.dollars(b.here)); say('costsaved', `${usd(b.saved)} saved`); say('costtools', usd(b.tools)); say('costfive', usd(f.saved)); html('costlines', costs(b));
});
$('save-cost').addEventListener('click', () => save('alpha-sieve-cost.csv', [csv(['line', 'usd_a_year_now', 'usd_a_year_with_this'], [...cost.lines.map((l) => [l.id, l.now.toFixed(2), l.here.toFixed(2)]), ['total', cost.now.toFixed(2), cost.here.toFixed(2)]])], 'text/csv'));
$('forget').addEventListener('click', async () => {
  try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ } S.key = null;
  if ('caches' in globalThis) for (const k of await caches.keys()) if (k.startsWith('alpha-sieve')) await caches.delete(k);
  if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope.startsWith(new URL('.', document.baseURI).href)) await r.unregister();
  say('forgetsay', 'Removed. The next reading makes a new key, and the next visit fetches the page again.'); say('keyprint', 'removed'); $('off').className = 'lamp-chip'; say('off', 'not kept offline');
});

// ── the first screen: the shipped reading at once, then the same file read again on this machine ────────────────────
crystal = mount($('crystal'), { energy: 0.9, centre: () => [0, 0, 0] });
if (crystal) crystal.onHover((i) => { if (i === null || i < 0 || !S.last) { $('where').dataset.face = ''; return at(S.bar); } const who = READERS.find((w) => SEATS[w].includes(i)), pair = S.last.pairs.find((p) => T.landing(p.who, SEATS).includes(i - 16)); say('where', i < 16 ? (who ? `${T.unit(i)}: one of ${T.NAMES[who]}'s two seats` : `${T.unit(i)}: no reader sits here`) : pair ? `${T.unit(i - 16)}: where ${T.NAMES[pair.who[0]]} × ${T.NAMES[pair.who[1]]} lands. It is ${pair.silent ? 'zero' : 'not zero'}` : `${T.unit(i - 16)}: no pair lands here`); });
show(first.receipt, first.curve, first.path, { still: true }); tell('This reading shipped with the page. Checking it, then reading the same file again here');
reveal(document); light(document);
const outside = () => performance.getEntriesByType('resource').filter((e) => /^(https?|wss?):/.test(e.name) && new URL(e.name).origin !== location.origin).length;
const watch = () => { const n = outside(); $('net').className = `lamp-chip ${n ? 'bad' : 'on'}`; say('net', n ? `${n} requests went elsewhere` : 'nothing has left this machine'); }; watch(); setInterval(watch, 2000);
hire();
// The offline worker comes last. Once every worker of this visit has loaded its kernels, a newer release is asked for: not
// before, so that no visit is handed from one release to the next while it loads, and not left to the browser, which waits
// for the page to fall quiet when a reading on a slow machine is not quiet.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) Promise.all(crew.map((_, i) => ask(i, { ask: 'here' }))).then(() => navigator.serviceWorker.register('./sw.js')).then((r) => { if (r.active && navigator.onLine) r.update().catch(() => 0); return navigator.serviceWorker.ready; }).then(() => { $('off').className = 'lamp-chip on'; say('off', 'works offline now'); }).catch(() => say('off', 'online only here'));
const start = async () => {
  const turn = S.turn, r = await ask(0, { ask: 'reopen', bytes: await get('./data/example/gb-power.sieve') }).catch((e) => ({ why: e.message }));
  if (turn !== S.turn) return; if (!r.receipt) return fault(r.why || 'the shipped reading could not be opened');
  show(r.receipt, r.curve, r.path, { still: true });
  if (level.id === 'laptop') return example('gb-power');
  S.source = null; tell(`<span class="ok">The shipped reading verifies.</span> Choose a series or drop your own, and this ${level.title.toLowerCase()} reads it with ${level.rule.draws} copies of each kind.`);
};
globalThis.__sieve = { S, take, example, level, ready: start() };
