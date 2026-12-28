// paper.mjs — the write-up and the two-page brochure, as print sheets, from the same records the page is written from.
// scripts/make-paper.mjs prints them with Chrome; test/paper.test.mjs reads the printed files back with the page's own
// document reader and holds every verdict and count in them to the record.
import * as T from './tell.mjs';
import * as G from './figures.mjs';
import { NAMES } from './names.mjs';
import { REDS, SMALLER } from './failed.mjs';
import { ASKED, GOOD, KONOMI, DSI, REPO, reach, found } from './below.mjs';
import { costs, table, usd } from './costs.mjs';

const tiny = (x) => { const [a, b] = x.toExponential(1).split('e'); return `${a}&nbsp;×&nbsp;10<sup>${b.replace('-', '−')}</sup>`; };
const many = (x) => Number(x).toLocaleString('en-GB'), sum = (l, f) => l.reduce((s, x) => s + f(x), 0), LIVE = 'https://sjgant80-hub.github.io/alpha-sieve/';
const CSS = `
@font-face{font-family:'Fraunces';src:url('../vendor/fonts/fraunces/files/fraunces-latin-full-normal.woff2') format('woff2');font-weight:100 900}
@font-face{font-family:'Fraunces';src:url('../vendor/fonts/fraunces/files/fraunces-latin-full-italic.woff2') format('woff2');font-weight:100 900;font-style:italic}
@font-face{font-family:'Hanken Grotesk';src:url('../vendor/fonts/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2') format('woff2');font-weight:100 900}
@font-face{font-family:'JetBrains Mono';src:url('../vendor/fonts/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2') format('woff2');font-weight:100 800}
@page{size:A4;margin:17mm 17mm 16mm}*{box-sizing:border-box}body{margin:0;font:400 10.2pt/1.5 'Hanken Grotesk',sans-serif;color:#10202b;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font:500 29pt/1.06 'Fraunces',serif;letter-spacing:-.015em;margin:0 0 4mm}h1 em{color:#0b7d6a}h2{font:500 16pt/1.15 'Fraunces',serif;margin:8mm 0 2mm;break-after:avoid}h3{font:600 10.6pt/1.3 'Hanken Grotesk',sans-serif;margin:4mm 0 1mm;break-after:avoid}
p{margin:0 0 2.4mm}ul,ol{margin:0 0 3mm;padding-left:5.5mm}li{margin:0 0 1.2mm}a{color:#0b6b5b;text-decoration:none}code{font:500 8.8pt 'JetBrains Mono',monospace}
.k{font:600 8pt/1 'JetBrains Mono',monospace;letter-spacing:.2em;text-transform:uppercase;color:#0b7d6a;margin:0 0 4mm}.by{font:500 8.6pt/1.6 'JetBrains Mono',monospace;color:#4c6373;border-top:.4pt solid #b9c8d1;padding-top:2.5mm;margin:4mm 0 0}
table{width:100%;border-collapse:collapse;font:500 8.1pt/1.4 'JetBrains Mono',monospace;margin:2mm 0 4mm}th{text-align:left;font-weight:600;color:#4c6373;border-bottom:.7pt solid #10202b;padding:1.2mm 2mm 1.2mm 0;vertical-align:bottom}td{border-bottom:.3pt solid #cbd7de;padding:1.2mm 2mm 1.2mm 0;vertical-align:top}.n{text-align:right;white-space:nowrap}th.n,td.n{padding-right:3.4mm}tr{break-inside:avoid}
svg{width:100%;height:auto;background:#02070c;border-radius:2mm;margin:1.5mm 0 3mm;break-inside:avoid;display:block}.good{color:#0b7d6a;font-weight:700}.bad,.fail{color:#c0322f;font-weight:700}.tie{color:#96690a;font-weight:700}
.nums{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm;margin:5mm 0}.nums div{border-top:1.2pt solid #0b7d6a;padding-top:2mm;font-size:8.8pt;line-height:1.35}.nums b{display:block;font:700 18pt/1.1 'JetBrains Mono',monospace;letter-spacing:-.03em;margin-bottom:1mm}.two,.pair{display:grid;grid-template-columns:1fr 1fr;gap:3mm 7mm}.two h3{margin-top:0}.page{break-before:page}`;
const sheet = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${body}</body></html>`;
const verdict = (v) => `<span class="${GOOD[v] ? 'good' : v === 'TIES' ? 'tie' : 'bad'}">${v}</span>`;
const facts = ({ run }) => { const lived = run.series.filter((s) => s.arms.instrument.alive >= 1); return { by: Object.fromEntries(run.rulings.map((x) => [x.id, x])), lived, alarms: sum(run.noise, (x) => x.shuffle.alarms + x.walk.alarms + x.shuffle.first + x.walk.first), noise: sum(run.noise, (x) => x.shuffle.runs + x.walk.runs + 2), held: run.rulings.filter((x) => GOOD[x.verdict]).length }; };

export function paper(d) {
  const { run, gates, receipt: r, path, seal, engine, organs, sources, bars } = d, { by, lived, alarms, noise, held } = facts(d), n = run.series.length;
  const alive = r.peaks.findIndex((p) => p.alive), dead = r.peaks.map((p, k) => [p, k]).filter(([p]) => !p.alive).sort((a, b) => b[0].early - a[0].early)[0][1], arms = [['instrument', 'instrument'], ['wrong', 'dial held wrong'], ['searched', 'low-disc. search'], ['blind', 'low-disc. blind']], short = (s) => NAMES[s.id].split(',')[0];
  return sheet('Alpha Sieve: an instrument that can say it cannot tell', `
<p class="k">Alpha Sieve · round 1 · ${T.day(run.series[0] ? seal.at.slice(0, 10) : '')}</p>
<h1>An instrument for cycles that can say <em>“I can’t tell”</em>, and prove why</h1>
<p><b>Summary.</b> We built an instrument that reads a price, an economic series or a set of accounts, finds the cycles in an earlier window, tries them in a strictly later one against three strong kinds of scrambled copy, and passes what is left through a refusal that rests on exact arithmetic in sixteen dimensions. Thirteen rulings were fixed, with a prediction for all but one, and published before the run. On ${n} real series the engine had never seen, ${lived.length} kept a cycle into later time. In ${many(noise)} readings of matched noise it raised ${alarms} false alarms. The refusal agreed with the algebra on all ${many(by[8].of)} pairs of readers. ${held} rulings held and ${13 - held} did not. Those are reported here at the same length, with their causes.</p>
<p class="by">Live: <a href="${LIVE}">${LIVE.slice(8)}</a> · Code, data and record: <a href="${REPO}">${REPO.slice(8)}</a><br>${KONOMI}<br>${DSI}<br>Built by Kar for AI Native Solutions. MIT licence.</p>

<h2>1. The question, and the fault this round fixes</h2>
<p>The engine, fifth-number, has one dial and a refusal, and until now it had only been fed prime numbers and the zeros of the zeta function. This round changes what goes in, and nothing downstream of it. Does the instrument find repeating structure in series it has never seen, does that structure turn up again later in time, and does it refuse when it should?</p>
<p>The engine’s own ledger names its fault. Its best number, ${Math.round(engine.plain / engine.golden)} times better than a plain random generator (${tiny(engine.golden)} against ${tiny(engine.plain)} star discrepancy, 100,000 points on a line), was measured against a weak control. Against a proper low-discrepancy sequence, over 1,000 points in a square, it loses: ${engine.kronecker.toFixed(4)} against ${engine.halton.toFixed(4)}. So every control here is a strong one, matched to the series it is tried on.</p>

<h2>2. The instrument</h2>
<h3>Two windows and a wall</h3>
<p>A price becomes log returns; a rate that can reach zero becomes differences. The last 2n moves are cut into two windows of n, at most ${many(run.rules.cap)} and at least ${run.rules.least}. Everything is chosen in the first and tried in the second. Figure 1 is the reading that opens the page: the British power price, half-hourly.</p>
<h3>One dial</h3>
<p>The spectrum is the engine’s windowed structure factor, taken at the series’ own time stamps, with each move as a weight under a Gaussian taper of width σ. Height is measured against the median of the octave around it, so noise sits at 1. σ takes one of five values. Each is scored inside the earlier window by the trial in small: each half foretells the other, against ${run.rules.copies} copies of each kind, and the engine’s own rule picks the best.</p>
<h3>Carried height</h3>
<p>A phase-randomised copy of a series has exactly the same spectrum, so no peak can stand above its own copies on height. What a copy cannot keep is phase. Each cycle found in the earlier window is given its size and beat by least squares and run on, unchanged, into the later one. The statistic is the part of the later window’s spectral height that arrives on that beat, over the background.</p>${G.wall(r, path)}
<h3>Three nulls, one level</h3>
<p>Every cycle faces ${many(run.rules.draws)} copies of the later window of each kind: phase-randomised in segments, which keeps every segment’s spectrum exactly; IAAFT, which keeps the values exactly and the spectrum closely; and a circular block bootstrap at three block lengths (n to the one third, n to the one half, n over 8), of which the hardest counts. Each period is measured against its own copies’ usual height, and the bar comes from the tallest period in each copy, which holds the family-wise error at ${100 * run.rules.alpha}%. A cycle lives when it beats all three.</p>${G.trial(r, alive)}${G.trial(r, dead)}
<h3>Three readers and a refusal</h3>
<p>The macro reader runs the surviving cycles forward. The order-flow reader sums signed volume over ${run.rules.flow} moves. The risk reader watches drawdown, climb and volatility against limits read off the earlier window. Each hands over how far it supports a rise, and a fall, in whole numbers from 0 to ${run.rules.strength}. A pair (rise, fall) becomes the sedenion (rise + fall) e<sub>i</sub> + (rise − fall) e<sub>j</sub>, with macro at units 1 and 10, order flow at 4 and 15, and risk at 6 and 13. For these seats, opposite one-sided readings multiply to exactly zero for every pair of readers, and like readings never do. The verdict is NO READ if and only if a product vanishes. The same question is asked a second way, by projecting one reader onto the four-dimensional space the other annihilates.</p>${G.product(bars.no[0], bars.no[1], `Bar ${bars.no[0].bar + 1}: NO READ`)}
<h3>The receipt</h3>
<p>A reading leaves as one file that holds the dial’s table, both windows, every cycle, every copy’s tallest score, every reader at every bar and the gate. Two SHA-256 hashes hold it still, an ML-DSA-44 signature says whose it is, and a verifier of one file works every decision out again, or repeats the whole reading from the data.</p>

<h2>3. The sealed run</h2>
<p>The claims, the kernels, the runner and the pins of every data file were hashed into SEAL.json (SHA-256 <code>${seal.sha}</code>, ${seal.files} files) and pushed as commit <code>${seal.commit.slice(0, 7)}</code> at ${T.day(seal.at)} UTC, before any sealed series was read.</p>
<h3>The thirteen rulings</h3>
${table(['', 'Ruling', 'Predicted', '#Count', 'Verdict'], run.rulings.map((x) => [String(x.id), ASKED(x)[0], x.predicted ?? 'none, as sealed', `${many(x.count)} of ${many(x.of)}`, verdict(x.verdict)]))}
<h3>Series by series</h3>
${table(['Series', '#n', '#σ', '#Tried', '#Lived', 'Periods that lived', '#Arrived', '#NO READ', '#False alarms'], run.series.map((s) => { const x = run.noise.find((q) => q.id === s.id), a = s.arms.instrument; return [NAMES[s.id], many(s.moves), String(s.dial.sigma), String(a.tried), String(a.alive), a.alive ? `${[...a.periods].sort((p, q) => q - p).map(T.few).join(', ')} ${s.unit}s` : 'none', a.arrived === null ? '' : `${a.arrived.toFixed(2)}×`, `${Math.round((100 * s.counts['NO READ']) / s.moves)}%`, `${x.shuffle.alarms + x.walk.alarms + x.shuffle.first + x.walk.first} of ${x.shuffle.runs + x.walk.runs + 2}`]; }))}
<p>“Arrived” is how much of the size the earlier window promised turned up, on the beat, in the later one. ${found(run) || ''}</p>
<h3>The instrument beside its rivals</h3>
<p>The share of the later window’s variance that each arm’s surviving waves foretold, with the number that survived. The low-discrepancy search takes as many looks at the spectrum as the instrument took, spread evenly by a Halton sequence, and keeps the tallest peaks among them. The blind one lays down as many periods without looking, and keeps the best of its spreads on the earlier window. Both get the instrument’s own trial from there on.</p>
${table(['Series', ...arms.map(([, name]) => `#${name}`)], run.series.map((s) => [short(s), ...arms.map(([a]) => `${s.arms[a].foretold.toFixed(3)} (${s.arms[a].alive})`)]))}
<h3>Noise, reach and filings</h3>
<p>Every series was shuffled ${run.noise[0].shuffle.runs + 1} times and matched with ${run.noise[0].walk.runs + 1} random walks of its own volatility and length: ${many(noise)} readings, ${alarms} false alarms, where a 1% level allows about ${Math.round(noise * run.rules.alpha)}. How strong a cycle must be, and how long one must keep its beat, on made series with a 23-move wave, read through windows of 512 moves:</p>
${reach(run.limits)}
${table(['Filing', '#Pages', 'Macro', 'Order flow', 'Risk', 'Verdict'], run.filings.map((f) => [NAMES[f.id], String(f.pages), T.says(f.readers.macro), T.says(f.readers.flow), T.says(f.readers.risk), f.verdict]))}

<h2>4. What failed</h2>
${REDS(run, d)}
<h2>5. What was made smaller than designed</h2>
${SMALLER(run, d)}
<h2>6. How to repeat it</h2>
<p>Node 22 or later, no packages.</p>
<ul><li><code>node scripts/seal.mjs --check</code> confirms nothing sealed has moved.</li><li><code>node scripts/run.mjs series wti</code> makes one sealed reading again; <code>merge</code> works out the rulings from the record.</li><li><code>node verify.mjs receipt.json data.csv</code> repeats any reading from its data.</li><li><code>node --test test/*.test.mjs</code> runs the tests. ${gates.killed} of ${gates.total} faults planted in ${Object.keys(gates.files).length} files are caught by them, and none is excused.</li></ul>
<h2>7. What it stands on</h2>
${table(['Organ', 'What it does here', 'Commit'], organs.map((o) => [o.organ, o.role, o.commit.slice(0, 7)]))}
<h3>The data</h3>
${table(['Series', 'Publisher', 'Licence'], [...sources.series, ...sources.filings].map((s) => [NAMES[s.id], s.publisher, s.licence]))}
<h3>Methods used</h3>
<ul><li>J. Theiler, S. Eubank, A. Longtin, B. Galdrikian and J. D. Farmer, “Testing for nonlinearity in time series: the method of surrogate data”, Physica D 58 (1992).</li><li>T. Schreiber and A. Schmitz, “Improved surrogate data for nonlinearity tests”, Physical Review Letters 77 (1996).</li><li>D. N. Politis and J. P. Romano, “A circular block-resampling procedure for stationary data” (1992).</li><li>P. H. Westfall and S. S. Young, Resampling-Based Multiple Testing (1993).</li><li>J. H. Halton, “On the efficiency of certain quasi-random sequences of points”, Numerische Mathematik 2 (1960).</li><li>G. Moreno, “The zero divisors of the Cayley–Dickson algebras over the real numbers” (1998).</li><li>NIST, FIPS 204, Module-Lattice-Based Digital Signature Standard (2024).</li></ul>`);
}

export function brochure(d) {
  const { run, bill, bare, five, cpi, gates } = d, { by, lived, alarms, noise, held } = facts(d), n = run.series.length;
  return sheet('Alpha Sieve: for whoever signs', `
<p class="k">Alpha Sieve · for whoever signs</p>
<h1>The instrument that says <em>“I can’t tell”</em>, and proves why</h1>
<p>Your desk drops in a price, an economic series or a set of accounts. In about half a minute it learns whether the cycle everyone talks about came back in later data or died there, and it gets NO READ, signed, when the evidence contradicts itself. It runs in the browser on machines you own. Nothing is uploaded, and there is nothing in it that can trade.</p>
<div class="nums"><div><b>${lived.length} of ${n}</b>real series kept a cycle into later time, past three strong kinds of copy</div><div><b>${alarms} in ${many(noise)}</b>false alarms on matched noise</div><div><b>${by[9].count} of ${by[9].of}</b>repeat readings the same to the last digit, in Node and in Chrome</div><div><b>${gates.killed} of ${gates.total}</b>planted faults caught by its own tests</div></div>
<h2>What each of you gets</h2>
<div class="two"><div><h3>Traders and quants</h3><p>Your series stays on your machine. You see which cycles live outside the window they were found in, and which test killed the others.</p></div><div><h3>Risk</h3><p>A refusal you can file: which two readers contradict each other, on what space, signed, and the same on any machine.</p></div><div><h3>Technology</h3><p>A folder of static files. No server, no database, no account, no package. The page tells the browser to refuse every other address.</p></div><div><h3>Compliance</h3><p>Nothing is uploaded, so there is no processor to assess. Every reading leaves a receipt that an auditor can check offline.</p></div></div>
<h2>What it replaces</h2>
<p><b>${usd(bill.now)} now, against ${T.dollars(bill.here)} of electricity</b>, over twelve months for the desk below. Without the terminal it is still ${usd(bare.now)}. Over five years, with both sides rising at the last twelve months’ US inflation (${(100 * cpi.rise).toFixed(1)}%), the saving is ${usd(five.saved)}. Every price is a published one, with its source on the page, and every number of the desk can be changed there.</p>
${costs(bill)}
<h2>What is proven, and what is not</h2>
<p>Thirteen rulings were fixed and published before the run. ${held} held. ${13 - held} did not, and the page and the paper give each one’s cause and the fix that comes next.</p>
${table(['Ruling', '#Count', 'Verdict'], run.rulings.map((x) => [ASKED(x)[0], `${many(x.count)} of ${many(x.of)}`, verdict(x.verdict)]))}
<h2>Security in one line</h2>
<p>Nothing leaves the browser, and there is no execution surface to attack: no broker, no exchange key, no order path, and no code that could hold one.</p>
<h2>How to start</h2>
<ol><li>Open <a href="${LIVE}">${LIVE.slice(8)}</a>, or copy the folder to a server of your own.</li><li>Let one desk run its ten most-used cyclical arguments through it this week, and keep the receipts.</li><li>Make it a rule: a position that rests on a cycle comes with a receipt that verifies.</li></ol>
<p>The code is under the MIT licence, with no licence fee, and it keeps running without us. Supplied by AI Native Solutions, <a href="https://www.ai-nativesolutions.com">www.ai-nativesolutions.com</a>. Support, service levels, warranty and liability are agreed for each deployment, in that deployment’s agreement.</p>
<p class="by">${KONOMI}<br>${DSI}</p>`);
}
