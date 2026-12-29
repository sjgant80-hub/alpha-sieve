// paper.mjs — the write-up and the two-page brochure, as print sheets, from the same records the page is written from.
// scripts/make-paper.mjs prints them with Chrome; test/paper.test.mjs reads the printed files back with the page's own
// document reader and holds every verdict and count in them to the record.
import * as T from './tell.mjs';
import * as G from './figures.mjs';
import { HAND } from './pulse.mjs';
import { NAMES } from './names.mjs';
import { FAILED, SMALLER, LAYER } from './failed.mjs';
import { ASKED, GOOD, KONOMI, DSI, REPO, reach, heard, found, tally, proven, fooled, periods, beats } from './below.mjs';
import { costs, table, usd } from './costs.mjs';

const tiny = (x) => { const [a, b] = x.toExponential(1).split('e'); return `${a}&nbsp;×&nbsp;10<sup>${b.replace('-', '−')}</sup>`; };
const many = (x) => Number(x).toLocaleString('en-GB'), cap = (s) => s[0].toUpperCase() + s.slice(1), LIVE = 'https://sjgant80-hub.github.io/alpha-sieve/';
const CSS = `
@font-face{font-family:'Fraunces';src:url('../vendor/fonts/fraunces/files/fraunces-latin-full-normal.woff2') format('woff2');font-weight:100 900}
@font-face{font-family:'Fraunces';src:url('../vendor/fonts/fraunces/files/fraunces-latin-full-italic.woff2') format('woff2');font-weight:100 900;font-style:italic}
@font-face{font-family:'Hanken Grotesk';src:url('../vendor/fonts/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2') format('woff2');font-weight:100 900}
@font-face{font-family:'JetBrains Mono';src:url('../vendor/fonts/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2') format('woff2');font-weight:100 800}
@page{size:A4;margin:17mm 17mm 16mm}*{box-sizing:border-box}body{margin:0;font:400 10.2pt/1.5 'Hanken Grotesk',sans-serif;color:#10202b;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font:500 29pt/1.06 'Fraunces',serif;letter-spacing:-.015em;margin:0 0 4mm}h1 em{color:#0b7d6a}h2{font:500 16pt/1.15 'Fraunces',serif;margin:8mm 0 2mm;break-after:avoid}h3{font:600 10.6pt/1.3 'Hanken Grotesk',sans-serif;margin:4mm 0 1mm;break-after:avoid}
p{margin:0 0 2.4mm}ul,ol{margin:0 0 3mm;padding-left:5.5mm}li{margin:0 0 1.2mm}a{color:#0b6b5b;text-decoration:none}code{font:500 8.8pt 'JetBrains Mono',monospace}
.k{font:600 8pt/1 'JetBrains Mono',monospace;letter-spacing:.2em;text-transform:uppercase;color:#0b7d6a;margin:0 0 4mm}.by{font:500 8.6pt/1.6 'JetBrains Mono',monospace;color:#4c6373;border-top:.4pt solid #b9c8d1;padding-top:2.5mm;margin:4mm 0 0}
table{width:100%;border-collapse:collapse;font:500 8.1pt/1.4 'JetBrains Mono',monospace;margin:2mm 0 4mm}th{text-align:left;font-weight:600;color:#4c6373;border-bottom:.7pt solid #10202b;padding:1.2mm 2mm 1.2mm 0;vertical-align:bottom}td{border-bottom:.3pt solid #cbd7de;padding:1.2mm 2mm 1.2mm 0;vertical-align:top}.n{text-align:right;white-space:nowrap}th.n,td.n{padding-right:3.4mm}.wide{font-size:7.1pt}.wide th.n{white-space:normal}.wide th,.wide td{padding-right:2mm}.wide td:first-child{white-space:nowrap}.wide.long td:first-child{white-space:normal;min-width:56mm}tr{break-inside:avoid}
svg{width:100%;height:auto;background:#02070c;border-radius:2mm;margin:1.5mm 0 3mm;break-inside:avoid;display:block}.good{color:#0b7d6a;font-weight:700}.bad,.fail{color:#c0322f;font-weight:700}.tie{color:#96690a;font-weight:700}
.nums{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm;margin:5mm 0}.nums div{border-top:1.2pt solid #0b7d6a;padding-top:2mm;font-size:8.8pt;line-height:1.35}.nums b{display:block;font:700 18pt/1.1 'JetBrains Mono',monospace;letter-spacing:-.03em;margin-bottom:1mm}.two,.pair{display:grid;grid-template-columns:1fr 1fr;gap:3mm 7mm}.two h3{margin-top:0}.page{break-before:page}`;
const sheet = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${body}</body></html>`;
const verdict = (v) => `<span class="${GOOD[v] ? 'good' : v === 'TIES' ? 'tie' : 'bad'}">${v}</span>`;
const short = (s) => NAMES[s.id].split(',')[0], yes = (ok) => (ok ? '<span class="good">yes</span>' : '<span class="bad">no</span>');
const rules = (run, round) => table(['', 'Ruling', 'Predicted', '#Count', 'Verdict'], run.rulings.map((x) => [String(x.id), ASKED(x, round)[0], x.predicted ?? 'none, as sealed', `${many(x.count)} of ${many(x.of)}`, verdict(x.verdict)]));
const held = (run) => { const n = tally(run).held, all = run.rulings.length; return n === all ? `All ${T.count(all)} held` : `${cap(T.count(n))} of ${all} held`; };

export function paper(d) {
  const { run, first, third, gates, receipt: r, path, seal, engine, organs, sources, bars } = d, once = first.run, { by, n, lived, beating, alarms, tries } = tally(run), was = tally(once), more = tally(third.run), then = tally(third.again), old = more.lived.map((s) => s.arms.instrument.arrived);
  const alive = r.peaks.findIndex((p) => p.alive), dead = r.peaks.map((p, k) => [p, k]).filter(([p]) => !p.alive).sort((a, b) => b[0].early - a[0].early)[0][1], arms = [['instrument', 'instrument'], ['wrong', 'dial held wrong'], ['searched', 'low-disc. search'], ['blind', 'low-disc. blind']], share = (a) => (a.hands.length ? a.share.toFixed(3) : '');
  return sheet('Alpha Sieve: an instrument that can say it cannot tell', `
<p class="k">Alpha Sieve · round 2 · ${T.day(seal.at.slice(0, 10))}</p>
<h1>An instrument for cycles that can say <em>“I can’t tell”</em>, and prove why</h1>
<p><b>Summary.</b> We built an instrument that reads a price, an economic series or a set of accounts, finds the cycles in an earlier window, tries them in a strictly later one against three strong kinds of scrambled copy, and passes what is left through a refusal that rests on exact arithmetic in sixteen dimensions. In round one, two of thirteen rulings failed: a receipt let two altered digits through, and the engine’s rigidity layer ironed the cycles out of every market it was tried on. This is round two. Both were rebuilt on data already seen, one new question was added, when a series moves most, and eighteen rulings were fixed and published before twelve fresh series were read. ${cap(T.count(lived.length))} of ${n} kept a cycle into later time and ${T.count(beating.length)} a rhythm. In ${many(tries)} tries on matched noise it raised ${alarms} false alarms. The rebuilt layer holds on ${by[12].count} of ${by[12].of}, where round one’s held on none, and ${by[11].count === by[11].of ? `all ${many(by[11].of)} altered digits were refused` : `${many(by[11].of - by[11].count)} of ${many(by[11].of)} altered digits got through`}. ${proven(run, third.run).replace(/^.*?had read\. /, '')} In those twelve a cycle lived in ${T.count(more.lived.length)}, and a rhythm in ${T.count(more.beating.length)}.</p>
<p class="by">Live: <a href="${LIVE}">${LIVE.slice(8)}</a> · Code, data and record: <a href="${REPO}">${REPO.slice(8)}</a><br>${KONOMI}<br>${DSI}<br>Built by Kar for AI Native Solutions. MIT licence.</p>

<h2>1. The questions, and the two faults this round fixes</h2>
<p>The engine, fifth-number, has one dial and a refusal, and before round one it had only been fed prime numbers and the zeros of the zeta function. Does it find repeating structure in series it has never seen, does that structure turn up again later in time, and does it refuse when it should? Round one asked that of twelve series. Round two asks it again of twelve others, with the same code, and adds what follows.</p>
<h3>The receipt</h3>
<p>Round one altered ${many(was.by[11].of)} digits one at a time and ${was.by[11].of - was.by[11].count} got through. Both were in the name written beside the signature, which was under neither hash and was not signed. The signature is now made over that name and over the key as well as over the hash, and a receipt is checked as the text it was saved as.</p>
<h3>The rigidity layer</h3>
<p>The engine’s layer straightens a set of points by moving them. Prime numbers keep their peaks under it. A market’s moves come in busy and quiet spells, and the layer took those for drift, moved every point to iron them out, and ironed the cycles out too. It held on ${was.by[12].count} of ${was.by[12].of}. The fix round one named: the earlier window’s calendar becomes a condition the layer must keep, and the target evenness is learned from that window.</p>
<h3>Strong controls</h3>
<p>The engine’s own ledger carries the reason every control here is a strong one. Its best number, ${Math.round(engine.plain / engine.golden)} times better than a plain random generator (${tiny(engine.golden)} against ${tiny(engine.plain)} star discrepancy, 100,000 points on a line), was measured against a weak control. Against a proper low-discrepancy sequence, over 1,000 points in a square, it loses: ${engine.kronecker.toFixed(4)} against ${engine.halton.toFixed(4)}.</p>

<h2>2. The instrument</h2>
<h3>Two windows and a wall</h3>
<p>A price becomes log returns; a rate that can reach zero becomes differences. The last 2n moves are cut into two windows of n, at most ${many(run.rules.cap)} and at least ${run.rules.least}. Everything is chosen in the first and tried in the second. Figure 1 is the reading that opens the page: the British power price, half-hourly.</p>${G.wall(r, path)}
<h3>One dial</h3>
<p>The spectrum is the engine’s windowed structure factor, taken at the series’ own time stamps, with each move as a weight under a Gaussian taper of width σ. Height is measured against the median of the octave around it, so noise sits at 1. σ takes one of five values. Each is scored inside the earlier window by the trial in small: each half foretells the other, against ${run.rules.copies} copies of each kind, and the engine’s own rule picks the best.</p>
<h3>Carried height</h3>
<p>A phase-randomised copy of a series has exactly the same spectrum, so no peak can stand above its own copies on height. What a copy cannot keep is phase. Each cycle found in the earlier window is given its size and beat by least squares and run on, unchanged, into the later one. The statistic is the part of the later window’s spectral height that arrives on that beat, over the background.</p>
<h3>Three nulls, one level</h3>
<p>Every cycle faces ${many(run.rules.draws)} copies of the later window of each kind: phase-randomised in segments, which keeps every segment’s spectrum exactly; IAAFT, which keeps the values exactly and the spectrum closely; and a circular block bootstrap at three block lengths (n to the one third, n to the one half, n over 8), of which the hardest counts. Each period is measured against its own copies’ usual height, and the bar comes from the tallest period in each copy, which holds the family-wise error at ${100 * run.rules.alpha}%. A cycle lives when it beats all three.</p>${G.trial(r, alive)}${G.trial(r, dead)}
<h3>When it moves</h3>
<p>The hands of the calendar are read off the dates: the minute, hour, weekday, day of the month, month or quarter, each tried when the earlier window sees it go round at least ${run.rules.cycles} times. The earlier window teaches the mean size of the moves at each place, over the usual size. That shape is laid along the later window, unchanged, and its correlation with the later sizes is the statistic. It stands trial as the cycles do: ${run.rules.beats} copies of each kind, the bar set by the tallest hand in each copy, and a hand lives when it beats all three kinds.</p>${G.hand(r, r.pulse.hands.findIndex((h) => h.alive))}
<h3>The size that arrives, and how long is long enough</h3>
<p>Both were corrected after round two’s sealed run, and section 4 tries them. The part of a cycle’s size that arrives is measured in the usual move of each window, the mean size of its moves about their mean, so a market that has quietened is not mistaken for a cycle that has shrunk. And a series that does not say whether its numbers are levels or moves is answered only when it is long enough either way.</p>
<h3>The layer, rebuilt</h3>
<p>Busy and quiet spells can pass for a calendar, so they are weighed out first. The market’s clock ticks each time the moves add up to one more usual move. The engine’s pin, unchanged, straightens that clock, and the ratio of the old gap to the new one at each move is read as a pace. Each move’s size is multiplied by the pace; no move changes place. The calendar’s shape is lifted out before the pin runs, twice over, so the pin cannot take it for a spell. Of the pin’s ten settings, one that costs any hand more than one standard error of what it carries with no pin is out, judged by the two halves of the earlier window. The evenest clock among the rest is chosen, and if none is left there is no pin. Every copy goes through the same layer as the data.</p>${G.clock(r, d.clocks)}
<h3>Three readers and a refusal</h3>
<p>The macro reader runs the surviving cycles forward. The order-flow reader sums signed volume over ${run.rules.flow} moves. The risk reader watches drawdown, climb and volatility against limits read off the earlier window. Each hands over how far it supports a rise, and a fall, in whole numbers from 0 to ${run.rules.strength}. A pair (rise, fall) becomes the sedenion (rise + fall) e<sub>i</sub> + (rise − fall) e<sub>j</sub>, with macro at units 1 and 10, order flow at 4 and 15, and risk at 6 and 13. For these seats, opposite one-sided readings multiply to exactly zero for every pair of readers, and like readings never do. The verdict is NO READ if and only if a product vanishes. The same question is asked a second way, by projecting one reader onto the four-dimensional space the other annihilates.</p>${G.product(bars.no[0], bars.no[1], `Bar ${bars.no[0].bar + 1}: NO READ`)}
<h3>The receipt</h3>
<p>A reading leaves as one file that holds the dial’s table, both windows, every cycle, every hand of the calendar, every copy’s tallest score, every reader at every bar and the gate. Two SHA-256 hashes hold it still, an ML-DSA-44 signature over the hash, the key and its own name says whose it is, and a verifier of one file works every decision out again, or repeats the whole reading from the data.</p>

<h2>3. Round two’s sealed run</h2>
<p>The claims, the kernels, the runner and the pins of every data file were hashed into SEAL-2.json (SHA-256 <code>${seal.sha}</code>, ${seal.files} files) and pushed as commit <code>${seal.commit.slice(0, 7)}</code> at ${T.day(seal.at)} UTC, before any sealed series was read. The run was made in public from that commit, on GitHub’s own machines: <a href="${seal.run}">${seal.run.slice(8)}</a>.</p>
<h3>The eighteen rulings</h3>
${rules(run, 2)}
<h3>Series by series</h3>
${table(['Series', '#n', '#σ', '#Tried', '#Lived', 'Cycles that lived', '#Arrived', 'When it moves', '#NO READ', '#False alarms'], run.series.map((s) => { const a = s.arms.instrument, [bad, of] = fooled(run.noise.find((q) => q.id === s.id)); return [NAMES[s.id], many(s.moves), String(s.dial.sigma), String(a.tried), String(a.alive), a.alive ? periods(s) : 'none', a.arrived === null ? '' : `${a.arrived.toFixed(2)}×`, beats(s) === '—' ? 'none' : beats(s), `${Math.round((100 * s.counts['NO READ']) / s.moves)}%`, `${bad} of ${of}`]; }), 'wide')}
<p>“Arrived” is how much of the size the earlier window promised turned up, on the beat, in the later one. Beside a rhythm stands the share of the later sizes’ variance that it foretold. False alarms are over shuffles, matched random walks and storms, each tried for a cycle and for a rhythm.</p>
<h3>The instrument beside its rivals</h3>
<p>The share of the later window’s variance that each arm’s surviving waves foretold, with the number that survived. The low-discrepancy search takes as many looks at the spectrum as the instrument took, spread evenly by a Halton sequence, and keeps the tallest peaks among them. The blind one lays down as many periods without looking, and keeps the best of its spreads on the earlier window. Both get the instrument’s own trial from there on.</p>
${table(['Series', ...arms.map(([, name]) => `#${name}`)], run.series.map((s) => [short(s), ...arms.map(([a]) => `${s.arms[a].foretold.toFixed(3)} (${s.arms[a].alive})`)]))}
<h3>The layer’s five rules</h3>
<p>How unevenly the later clock ticks (the variance of its count over twenty ticks, where chance gives 20), as the market keeps it and after the layer, and the five rules on each series. The same five were put to a layer that does nothing: it passes all of them on ${T.count(by[12].detail.nothing)} of ${by[12].of}. The engine’s own layer, untouched, holds its own four on ${T.count(by[12].detail.engine)}.</p>
${table(['Series', '#own', '#evened', 'rigid', 'even', 'alike', 'kept', 'carried', 'holds'], LAYER(run).map((x) => [short(x), x.own === null ? '' : x.own.toFixed(2), x.evened === null ? '' : x.evened.toFixed(2), ...['rigid', 'even', 'alike', 'kept', 'carried', 'holds'].map((k) => yes(x[k]))]))}
<h3>When it moves, with the layer and without</h3>
<p>The share of the later sizes’ variance the living hands foretold: with the layer, with nothing done to the spells, and with each move divided by the average move around it, at the width that serves the earlier window best.</p>
${table(['Series', 'Hands tried', 'Hands that lived', '#with the layer', '#with nothing', '#running average'], run.series.map((s) => { const p = s.pulse, name = (h) => HAND[h.name].short.replace(/^the /, ''); return [short(s), p.pinned.hands.map(name).join(', ') || 'none', p.pinned.hands.filter((h) => h.alive).map((h) => `${name(h)} (p ${T.chance(Math.max(...Object.values(h.p)))})`).join(', ') || 'none', share(p.pinned), share(p.bare), share(p.average)]; }), 'wide')}
<h3>Reach, and the tape</h3>
<p>How strong a rhythm must be before it is seen, on made series with one weekday rhythm under busy and quiet spells, in windows of ${run.reach[0].moves} moves:</p>
${heard(run.reach)}
<p>The tape is ${many(run.tape.trades)} accepted bids and offers from Great Britain’s balancing market over five days. The page put them in ${many(run.tape.read)} bars of ${run.tape.bar} seconds, and every one was counted again by hand: ${many(run.tape.counted)} trades in the right bar, ${many(run.tape.right)} of ${many(run.tape.bars)} bars with the right price and volume.</p>

<h2>4. The third run: the two that fell, tried again</h2>
<p>Two rulings fell in round two. Each cause was found on data already seen and put right, no bound was moved, and the rules were hashed again into SEAL-3.json (SHA-256 <code>${third.seal.sha}</code>, ${third.seal.files} files) and pushed as commit <code>${third.seal.commit.slice(0, 7)}</code> at ${T.day(third.seal.at)} UTC, before any of twelve more series was read. It was run in public: <a href="${third.seal.run}">${third.seal.run.slice(8)}</a>. Beside the two, what the instrument claims to find was looked for again.</p>
${rules(third.run, 3)}
<p>What the corrections change is seen where round two fell. Its twelve series were read again with both in place, as a rehearsal and in public (<a href="${third.seal.rehearsal}">${third.seal.rehearsal.slice(8)}</a>). Each gave its sealed receipt again, digit for digit, but for the size. Ruling 6 holds there on ${T.count(then.by[6].count)} of ${T.count(then.by[6].of)}, where it held on ${T.count(by[6].count)}. Of ${many(then.by[13].of)} short pieces the old rule answers ${many(then.by[13].detail.before)} and the new one ${then.by[13].count === then.by[13].of ? 'none' : many(then.by[13].of - then.by[13].count)}.</p>
<p>On the twelve fresh series both hold. ${more.by[13].detail.before ? `The old rule would have answered ${many(more.by[13].detail.before)} of the short pieces.` : 'None of them has the trap of ruling 13 in it: the old rule refuses every piece too.'} The size that arrived runs from ${more.by[6].detail.least.toFixed(2)} to ${more.by[6].detail.most.toFixed(2)} of the promise by the corrected ruler, and from ${Math.min(...old).toFixed(2)} to ${Math.max(...old).toFixed(2)} by the old one.</p>
${table(['Series', '#n', '#σ', '#Tried', '#Lived', 'Cycles that lived', '#Arrived', '#Usual move', 'When it moves', '#NO READ'], third.run.series.map((s) => { const a = s.arms.instrument; return [NAMES[s.id], many(s.moves), String(s.dial.sigma), String(a.tried), String(a.alive), a.alive ? periods(s) : 'none', a.alive ? `${s.size.arrived.toFixed(2)}×` : '', (s.size.late / s.size.early).toFixed(2), beats(s) === '—' ? 'none' : beats(s), `${Math.round((100 * s.counts['NO READ']) / s.moves)}%`]; }), 'wide')}
<p>“Usual move” is the later window’s over the earlier one’s: under 1, the series moved less.</p>

<h2>5. Round one, as it fell</h2>
<p>Sealed as commit <code>${first.seal.commit.slice(0, 7)}</code> at ${T.day(first.seal.at)} UTC, on twelve other series. ${held(once)}. Nothing in it has been changed since.</p>
${rules(once, 1)}
${table(['Series', '#n', '#Tried', '#Lived', 'Cycles that lived', '#NO READ', '#False alarms'], once.series.map((s) => { const a = s.arms.instrument, [bad, of] = fooled(once.noise.find((q) => q.id === s.id)); return [NAMES[s.id], many(s.moves), String(a.tried), String(a.alive), a.alive ? periods(s) : 'none', `${Math.round((100 * s.counts['NO READ']) / s.moves)}%`, `${bad} of ${of}`]; }), 'wide')}
<p>${found(once) || ''}</p>
<p>How strong a cycle must be, and how long one must keep its beat, on made series with a 23-move wave, read through windows of 512 moves:</p>
${reach(once.limits)}
${table(['Filing', '#Pages', 'Macro', 'Order flow', 'Risk', 'Verdict'], once.filings.map((f) => [NAMES[f.id], String(f.pages), T.says(f.readers.macro), T.says(f.readers.flow), T.says(f.readers.risk), f.verdict]))}

<h2>6. What failed, and what was done about it</h2>
${FAILED(d)}
<h2>7. What was made smaller than designed</h2>
${SMALLER(run, d)}
<h2>8. How to repeat it</h2>
<p>Node 22 or later, no packages.</p>
<ul><li><code>node scripts/seal.mjs --check</code> confirms nothing sealed has moved, in any of the three runs.</li><li><code>node scripts/run2.mjs series aud</code> makes one sealed reading again; <code>node scripts/all2.mjs</code> makes the whole of round two and its record; <code>node scripts/run3.mjs series zar</code> makes one of the third run’s.</li><li><code>node verify.mjs receipt.json data.csv</code> repeats any reading from its data.</li><li><code>node --test test/*.test.mjs</code> runs the tests. ${gates.killed} of ${gates.total} faults planted in ${Object.keys(gates.files).length} files are caught by them, and none is excused.</li></ul>
<h2>9. What it stands on</h2>
${table(['Organ', 'What it does here', 'Commit'], organs.map((o) => [o.organ, o.role, o.commit.slice(0, 7)]))}
<h3>The data</h3>
${table(['Series', 'Run', 'Publisher', 'Licence'], [...third.sources.series.map((s) => [NAMES[s.id], '3', s.publisher, s.licence]), ...sources.series.map((s) => [NAMES[s.id], s.role === 'tape' ? '2, tape' : '2', s.publisher, s.licence]), ...first.sources.series.map((s) => [NAMES[s.id], { sealed: '1', development: 'built on', example: 'opens the page' }[s.role], s.publisher, s.licence]), ...first.sources.filings.map((s) => [NAMES[s.id], '1', s.publisher, s.licence])], 'wide long')}
<p>${cap(T.count(d.through.length))} of round one’s files came through FRED, the St Louis Fed’s library. Each was compared with its publisher’s own copy, date by date: ${many(d.through.reduce((n, x) => n + x.same, 0))} of ${many(d.through.reduce((n, x) => n + x.rows, 0))} values are the same (data/publishers.json).</p>
<h3>Methods used</h3>
<ul><li>J. Theiler, S. Eubank, A. Longtin, B. Galdrikian and J. D. Farmer, “Testing for nonlinearity in time series: the method of surrogate data”, Physica D 58 (1992).</li><li>T. Schreiber and A. Schmitz, “Improved surrogate data for nonlinearity tests”, Physical Review Letters 77 (1996).</li><li>D. N. Politis and J. P. Romano, “A circular block-resampling procedure for stationary data” (1992).</li><li>P. H. Westfall and S. S. Young, Resampling-Based Multiple Testing (1993).</li><li>J. H. Halton, “On the efficiency of certain quasi-random sequences of points”, Numerische Mathematik 2 (1960).</li><li>G. Moreno, “The zero divisors of the Cayley–Dickson algebras over the real numbers” (1998).</li><li>NIST, FIPS 204, Module-Lattice-Based Digital Signature Standard (2024).</li></ul>`);
}

export function brochure(d) {
  const { run, third, bill, bare, five, cpi, gates } = d, { by, n, lived, beating, alarms, tries } = tally(run);
  return sheet('Alpha Sieve: for whoever signs', `
<p class="k">Alpha Sieve · for whoever signs</p>
<h1>The instrument that says <em>“I can’t tell”</em>, and proves why</h1>
<p>Your desk drops in a price, an economic series or a set of accounts. In about half a minute it learns whether the cycle everyone talks about came back in later data or died there, at which hours, weekdays or months the series really moves, and it gets NO READ, signed, when the evidence contradicts itself. It runs in the browser on machines you own. Nothing is uploaded, and there is nothing in it that can trade.</p>
<div class="nums"><div><b>${lived.length} of ${n}</b>fresh series kept a cycle into later time, and ${beating.length} a rhythm</div><div><b>${alarms} in ${many(tries)}</b>false alarms on matched noise</div><div><b>${by[9].count} of ${by[9].of}</b>repeat readings the same to the last digit, on Linux, in Chrome and on Windows</div><div><b>${gates.killed} of ${gates.total}</b>planted faults caught by its own tests</div></div>
<div class="two"><div><h3>Traders and quants</h3><p>Your series stays on your machine. You see which cycles live outside the window they were found in, and when the series moves most.</p></div><div><h3>Risk</h3><p>A refusal you can file, signed, the same on any machine. And limits that follow the hours that carry the risk.</p></div><div><h3>Technology</h3><p>A folder of static files. No server, no database, no account, no package. The page tells the browser to refuse every other address.</p></div><div><h3>Compliance</h3><p>Nothing is uploaded, so there is no processor to assess. Every reading leaves a receipt that an auditor can check offline.</p></div></div>
<h2>What it replaces</h2>
<p><b>${usd(bill.now)} now, against ${T.dollars(bill.here)} of electricity</b>, over twelve months for the desk below. Without the terminal it is still ${usd(bare.now)}. Over five years, with both sides rising at the last twelve months’ US inflation (${(100 * cpi.rise).toFixed(1)}%), the saving is ${usd(five.saved)}. Every price is a published one, with its source on the page, and every number of the desk can be changed there.</p>
${costs(bill)}
<h2>What is proven, and what is not</h2>
<p>${proven(run, third.run)} The two that failed in round one are ${GOOD[by[11].verdict] && GOOD[by[12].verdict] ? 'both fixed' : 'rulings 11 and 12'}, and the page and the paper give every failure’s cause.</p>
${table(['Ruling', '#Count', 'Verdict'], run.rulings.map((x) => [ASKED(x)[0], `${many(x.count)} of ${many(x.of)}`, verdict(x.verdict)]))}
<h2>Security in one line</h2>
<p>Nothing leaves the browser, and there is no execution surface to attack: no broker, no exchange key, no order path, and no code that could hold one.</p>
<h2>How to start</h2>
<ol><li>Open <a href="${LIVE}">${LIVE.slice(8)}</a>, or copy the folder to a server of your own.</li><li>Let one desk run its ten most-used cyclical arguments through it this week, and keep the receipts.</li><li>Make it a rule: a position that rests on a cycle comes with a receipt that verifies.</li></ol>
<p>The code is under the MIT licence, with no licence fee, and it keeps running without us. Supplied by AI Native Solutions, <a href="https://www.ai-nativesolutions.com">www.ai-nativesolutions.com</a>. Support, service levels, warranty and liability are agreed for each deployment, in that deployment’s agreement.</p>
<p class="by">${KONOMI}<br>${DSI}</p>`);
}
