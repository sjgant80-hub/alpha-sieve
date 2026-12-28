// below.mjs — everything under the instrument, written from the records. Nothing here is typed in by hand that a file in
// this repository can say: the build reads the run, the gate record, the prices and the reading that opens the page, and
// test/page.test.mjs holds the page to being exactly this.
import * as T from './tell.mjs';
import * as G from './figures.mjs';
import { NAMES, SPOKEN } from './names.mjs';
import { REDS, SMALLER } from './failed.mjs';
import { costs, table, usd } from './costs.mjs';

export const KONOMI = 'Powered by the Konomi architecture, created by Thomas Frumkin.';
export const DSI = 'DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.';
export const REPO = 'https://github.com/sjgant80-hub/alpha-sieve';
const many = (x) => Number(x).toLocaleString('en-GB'), src = (href, s) => `<a class="src" href="${href}">${s}</a>`, sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
export const GOOD = { MEASURED: 1, MET: 1, WINS: 1 };
const tagOf = (v) => (GOOD[v] ? 'cy' : v === 'TIES' ? 'gd' : 'rd');
const fold = (id, title, hint, body, open = false) => `<details class="honest" id="${id}"${open ? ' open' : ''}><summary>${title}<span>${hint}</span></summary><div class="in">${body}</div></details>`;

/** what each ruling asks, in one plain sentence, and how its count is said */
export const ASKED = (r) => ({
  1: ['Cycles outlive copies with the same spectrum', 'Phase-randomised: every height kept, the beat destroyed.', 'series'],
  2: ['Cycles outlive copies with the same values too', 'IAAFT: the same numbers and the same spectrum, the beat destroyed.', 'series'],
  3: ['Cycles outlive real moves, reshuffled in blocks', 'The block bootstrap, at the hardest of three block lengths.', 'series'],
  4: ['Shuffle a series, and no cycle lives', `${r.detail.more} false alarms in ${many(r.detail.runs)} more shuffles, where luck allows ${r.detail.limit}.`, 'series'],
  5: ['On a random walk matched to it, no cycle lives', `${r.detail.more} false alarms in ${many(r.detail.runs)} more walks, where luck allows ${r.detail.limit}.`, 'series'],
  6: ['What the dial found earlier arrives later, at its size', 'Between a third and three times the size the earlier window promised.', 'series'],
  7: ['Against a low-discrepancy search with as many looks', `Wins ${r.detail.wins}, ties ${r.detail.ties}, losses ${r.detail.losses}. Mean gap ${Number(r.detail.mean) >= 0 ? '+' : '−'}${Math.abs(Number(r.detail.mean)).toFixed(3)} of the later window foretold.`, 'series'],
  8: ['It refuses if and only if the product is zero', `${many(r.detail.silent)} pairs refused and ${many(r.detail.heard)} heard, each asked both ways.`, 'pairs'],
  9: ['The same bar gives the same verdict and the same hash', 'Every series read again in a fresh process, and again in Chrome.', 'readings'],
  10: ['Two readers set against each other: always NO READ', 'Every pair, both ways round, at every later bar.', 'contradictions'],
  11: ['A receipt rejects one altered digit', 'One digit changed at a time, and the whole receipt checked again.', 'digits'],
  12: ['The rigidity layer holds on market series', 'The engine’s own four rules, fixed on prime numbers, tried on markets.', 'series'],
  13: ['It never answers a series too short for its window', 'The first 1 to 127 moves refused, the first 128 answered.', 'lengths'],
}[r.id]);

export const ruling = (r) => {
  const [title, note, unit] = ASKED(r), as = r.predicted === null ? 'no prediction, as sealed' : `predicted ${r.predicted}${r.predicted === r.verdict ? '' : ': it was wrong'}`;
  return `<div class="srow rule${GOOD[r.verdict] ? '' : r.verdict === 'TIES' ? ' gold' : ' red'}"><span class="d">${String(r.id).padStart(2, '0')}</span><div><b>${title}</b><span class="pre">${note}</span></div><span class="c">${many(r.count)} of ${many(r.of)} ${unit}</span><div class="v"><span class="tag ${tagOf(r.verdict)}">${r.verdict}</span><span class="pre">${as}</span></div></div>`;
};

/** worth(lived) → how much of the later window's movement each series' living cycles foretold, the most first */
const worth = (lived) => { const by = (s) => T.share(s.arms.instrument.foretold), [top, ...rest] = [...lived].sort((a, b) => b.arms.instrument.foretold - a.arms.instrument.foretold); return T.and([`${by(top)} of the later window’s movement in ${SPOKEN[top.id]}`, ...rest.map((s) => `${by(s)} in ${SPOKEN[s.id]}`)]); };

/** found(run) → what lived and what did not, said in words; null unless every cycle that lived is a beat of the calendar and
 *  every series without one was NO READ at every bar, which is what the words say */
export function found(run) {
  const spoken = (list) => T.and(list.map((s) => SPOKEN[s.id])), lived = run.series.filter((s) => s.arms.instrument.alive >= 1), none = run.series.filter((s) => !s.arms.instrument.alive), yearly = lived.filter((s) => s.unit === 'month'), beats = (s) => s.arms.instrument.periods.map((p) => T.calendar(p, s.unit));
  if (!lived.length || !none.length || !lived.every((s) => beats(s).every(Boolean)) || !none.every((s) => s.counts['NO READ'] === s.moves)) return null;
  return `What lived was the calendar every time: ${T.and([...lived.filter((s) => s.unit !== 'month').map((s) => `${T.and(beats(s))} in ${SPOKEN[s.id]}`), ...(yearly.length ? [`the year or a clean fraction of it in ${spoken(yearly)}`] : [])])}. In ${spoken(none)} it found no steady cycle at all, and said NO READ at every bar.`;
}

export function below(d) {
  const { run, after, gates, prices, sources, receipt: r, path, seal, bill, five, cpi, engine, organs, kernels, bars, sizes } = d;
  const by = Object.fromEntries(run.rulings.map((x) => [x.id, x])), n = run.series.length, lived = run.series.filter((s) => s.arms.instrument.alive >= 1), alarms = sum(run.noise, (x) => x.shuffle.alarms + x.walk.alarms + x.shuffle.first + x.walk.first), noise = sum(run.noise, (x) => x.shuffle.runs + x.walk.runs + 2);
  const alive = r.peaks.findIndex((p) => p.alive), dead = r.peaks.map((p, k) => [p, k]).filter(([p]) => !p.alive).sort((a, b) => b[0].early - a[0].early)[0][1], unit = r.series.unit;
  const row = (s) => {
    const x = run.noise.find((q) => q.id === s.id), c = s.counts, all = s.moves, bad = x.shuffle.alarms + x.walk.alarms + x.shuffle.first + x.walk.first;
    return [`<b>${NAMES[s.id]}</b>`, many(s.moves), String(s.dial.sigma), `${s.arms.instrument.tried}→<b class="${s.arms.instrument.alive ? 'pass' : 'fail'}">${s.arms.instrument.alive}</b>`, s.arms.instrument.alive ? `${[...s.arms.instrument.periods].sort((a, b) => b - a).map(T.few).join(', ')} ${s.unit}s` : '—', `${Math.round((100 * c['NO READ']) / all)}%`, `${bad}/${x.shuffle.runs + x.walk.runs + 2}`, `<button type="button" data-open="${s.id}" aria-label="Read ${NAMES[s.id]} here">Read it</button>`];
  };
  const words = found(run), cap = (s) => s[0].toUpperCase() + s.slice(1);

  return `
<section class="pad alt" id="run"><div class="wrap sec">
  <p class="kline">The sealed run: rules first, data second</p>
  <h2 class="claim" style="max-width:26ch"><b>${lived.length} of ${n}</b> series kept a cycle into later time. Noise fooled it <em>${alarms} times in ${many(noise)}</em>.</h2>
  <p class="lede">Every rule and every prediction was written down, hashed and published before the first of twelve series was read. That is the seal: nothing could be bent afterwards to fit the answer.</p>
  <div class="stats">
    <div class="stat"><div class="n"><span class="now">${lived.length}</span><span class="was">/${n}</span></div><div class="lab">series where a cycle found earlier <b>came back later, on the beat</b>, past all three kinds of copy</div>${src('data/run.json', 'the record')}</div>
    <div class="stat"><div class="n"><span class="${alarms ? 'wait' : 'now'}">${alarms}</span><span class="was">/${many(noise)}</span></div><div class="lab"><b>false alarms</b>, on the same series shuffled and on random walks matched to them</div>${src('CLAIMS.md', 'the rule that was sealed')}</div>
    <div class="stat"><div class="n"><span class="now">${by[8].count === by[8].of ? 0 : many(by[8].of - by[8].count)}</span><span class="was">/${T.few(by[8].of / 1000)}k</span></div><div class="lab"><b>disagreements</b> between the refusal and the algebra, over every pair of readers at every later bar</div>${src('src/gate.mjs', 'the refusal, as code')}</div>
    <div class="stat"><div class="n"><span class="now">${by[9].count}</span><span class="was">/${by[9].of}</span></div><div class="lab">readings made again, in Node and in Chrome, with <b>the same hash to the last digit</b></div>${src('data/run.json', 'every hash')}</div>
    <div class="stat"><div class="n"><span class="${by[11].count === by[11].of ? 'now' : 'wait'}">${by[11].of - by[11].count}</span><span class="was">/${T.few(by[11].of / 1000)}k</span></div><div class="lab"><b>altered digits got through</b> the receipt check, tried one at a time.${by[11].count === by[11].of ? '' : ' <a href="#failed">Why, and the fix</a>'}</div>${src('data/run.json', 'the record')}</div>
    <div class="stat"><div class="n"><span class="now">${gates.killed}</span><span class="was">/${gates.total}</span></div><div class="lab"><b>faults planted in the code</b> and caught by its own tests, across ${Object.keys(gates.files).length} files. None excused</div>${src('data/gates.json', 'file by file')}</div>
  </div>
  <p class="words"><b>MEASURED</b> it is there, past a bar fixed beforehand. <b class="no">VOID</b> it is not. <b>MET</b> the rule held every time. <b class="no">NOT MET</b> it broke at least once.</p>
  <div class="stack" id="rulings">${run.rulings.map(ruling).join('')}</div>
  <p class="fnote">Sealed ${T.day(seal.at)} UTC in commit <a href="${REPO}/commit/${seal.commit}">${seal.commit.slice(0, 7)}</a>, ${seal.files} files, SHA-256 <a href="SEAL.json">${seal.sha.slice(0, 16)}…${seal.sha.slice(-8)}</a>. The run began after that commit was public. <button class="mini" type="button" id="again">Work all thirteen out again here</button> <span id="againsay" role="status"></span></p>
</div></section>

<section class="pad" id="series"><div class="wrap sec">
  <p class="kline">Series by series</p>
  <h2 class="claim" style="max-width:24ch">${words ? `${cap(T.count(lived.length))} kept a cycle. The other ${T.count(n - lived.length)} got <em>NO READ</em>, at every bar.` : 'Twelve series, one row each, whatever they showed.'}</h2>
  ${table(['Series', '#moves a window', '#σ', '#cycles tried→lived', 'what lived', '#bars NO READ', '#fooled by noise', ''], run.series.map(row))}
  <p class="fnote">Press to read the same file again, here.${words ? ' Every cycle that lived is a beat of the calendar: the day, the week or the year, or a clean fraction of one.' : ''}</p>
</div></section>

<section class="pad deep" id="engine"><div class="wrap sec">
  <p class="kline">The engine’s best number, beside the one it loses</p>
  <h2 class="claim" style="max-width:25ch">A win against a weak control is not a win. Here are both.</h2>
  <div class="duel">
    <div class="win"><div class="wn">${Math.round(engine.plain / engine.golden)}× better</div><p>Than a plain random generator at spreading 100,000 points along a line: <b>${engine.golden.toFixed(6)}</b> against ${engine.plain.toFixed(4)}, where lower is more even.</p></div>
    <div class="win lost"><div class="wn">${(engine.kronecker / engine.halton).toFixed(2)}× worse</div><p>Than a proper low-discrepancy sequence, over 1,000 points in a square: <b>${engine.kronecker.toFixed(4)}</b> against Halton’s ${engine.halton.toFixed(4)}. It loses.</p></div>
  </div>
  <p class="lede">The first number was the engine’s headline until the second was measured. So every control in this run is a strong one. Against a low-discrepancy search with as many looks, over ${T.count(by[7].of)} series, the instrument <b>won ${T.count(by[7].detail.wins)}, tied ${T.count(by[7].detail.ties)} and lost ${T.count(by[7].detail.losses)}</b>.</p>
  <p class="fnote"><button class="mini" type="button" id="duel">Run both comparisons here</button> <span id="duelsay" role="status"></span></p>
</div></section>

<section class="pad" id="hands"><div class="wrap sec">
  <p class="kline">What it will not do</p>
  <h2 class="claim" style="max-width:24ch">It cannot leak your data, and it cannot place a trade.</h2>
  <p class="lede"><b>Nothing leaves the browser, and there is no execution surface to attack.</b> No broker, no exchange key, no field for one, no button that places, sizes or routes anything, and no code that could.</p>
</div></section>

<section class="pad alt" id="more"><div class="wrap sec">
  <p class="kline">Everything behind it</p>
  <h2 class="claim">Open what you need.</h2>
${fold('start', 'Start here', 'six steps, with your own file', `
  <ol>
    <li><b>Load something.</b> Drop one file, several, or a whole folder anywhere on this page, or press the green button. A CSV, a tab-separated file or an Excel sheet with dates in one column and numbers in another. Ticks with a time, a price and a size. A filing as PDF, Word or a web page. Nothing to hand? Pick a worked example: ${sources.series.length} real series and ${sources.filings.length} real filings are here.</li>
    <li><b>Watch the dial settle.</b> The last stretch of your series is cut into two windows. The dial, σ, sets how much of a window the spectrum looks through. It is turned on the earlier window only, and the stop it chose is the one marked in gold.</li>
    <li><b>Read the spectrum.</b> Gold is the earlier window, cyan the later. Each cycle has a red bar, set by its own scrambled copies, and a dot where the cycle got to. A cyan dot above its bar lives. A red one died, and stays on the chart. The heading says how much of the later window’s movement the living ones foretold.</li>
    <li><b>Read the lamp.</b> RISING or FALLING: the evidence of all three readers allows that side alone. OPEN: neither side is excluded. NO READ: two readers cancel, and it names them. Drag along the lower chart, or use the arrow keys, to see the verdict at any later bar.</li>
    <li><b>Try to fool it.</b> Press <b>Feed it noise</b> and your own series is shuffled and read again. Hold the dial at another stop and see what changes: a reading held by hand is shown and never signed.</li>
    <li><b>Take it with you.</b> Save the signed receipt, the replay, the picture and the numbers. Save <b>verify.mjs</b> once, and anyone with Node can check any receipt with no network: <code>node verify.mjs receipt.json your-file.csv</code></li>
  </ol>
  <p><b>Several files at once</b> go into a tray. Each is read in turn and shows its verdict, and a press on one brings its reading back. <b>Save all</b> gives you one zip: every receipt, a table of what was said of each file, and the verifier. A folder of receipts can be dropped in the same way, and each is checked.</p>
  <p>It needs at least 129 rows: two windows of 64 moves. It reads up to the last 4,097. With fewer than 129 it refuses, and says how many it needs. A file it cannot read is refused with the reason, and the last reading stays on the screen.</p>
  <p>If the wrong column was picked, choose another under the buttons. The same place lets you say whether moves are log returns, differences, or already moves.</p>`)}
${fold('how', 'How it works', 'the reading that opens this page, step by step', `
  <h3>1. Two windows, and a wall between them</h3>
  <p>This is the reading at the top of the page: the British power price, ${many(r.series.rows)} half-hours of it. Its last ${many(2 * r.windows.moves)} moves are cut in two. The code that chooses is handed the earlier window and nothing else.</p>
  ${G.wall(r, path)}
  <h3>2. One dial, set on the earlier window</h3>
  <p>σ decides how much of a window the spectrum looks through. Each of five settings is scored inside the earlier window: each half has to foretell the other, against ${r.rules.copies} scrambled copies of each kind. The score is how often a real cycle stands above a copy of itself, taken against the kind that is hardest on it: 1 is every time, 0.5 is a coin toss, and a slot with no cycle in it counts as 0.5. σ ${r.dial.sigma} came out best.</p>
  ${G.dial(r)}
  <h3>3. A tall peak proves nothing</h3>
  <p>Scramble a series the right way and the copy has <b>exactly the same spectrum</b>. So a peak can never beat its own copies on height. What a copy cannot keep is the beat. Every cycle found in the earlier window is therefore run on, unchanged, into the later one, and only the part that arrives on the beat counts. That is the height it <b>carried</b>.</p>
  <h3>4. The trial</h3>
  <p>Each cycle stands against ${many(r.rules.draws)} copies of each kind, and its bar is set by the tallest cycle in each copy, so looking at ${r.peaks.length} cycles buys no extra luck. It lives when it clears all three at the ${100 * r.rules.alpha}% level. Two from this reading, one of each fate:</p>
  ${G.trial(r, alive)}
  ${G.trial(r, dead)}
  <p>${(() => { const p = r.peaks.filter((x) => !x.alive && T.missed(x, r.rules.alpha) === 'shuffled blocks').sort((a, b) => b.carried - a.carried)[0]; return p ? `The ${T.cycle(p.period, unit)} cycle is the instructive one: it carried ${T.times(p.carried)} and beat both spectral copies, and shuffled blocks reached it one time in ${Math.round(1 / p.trial.block.p)} (p ${T.chance(p.trial.block.p)}). One kind is enough. It is drawn dead.` : `${T.plural(r.peaks.length - r.forward.alive, 'cycle')} died in this reading, and every one is drawn.`; })()}</p>
  <h3>5. Three readers that cannot see each other’s evidence</h3>
  <ul>
    <li><b>Macro</b> takes the cycles that lived and asks which way they are due next. If none lived it has nothing to say.</li>
    <li><b>Order flow</b> adds up signed volume over the last ${r.rules.flow} moves. With no volume in the file, each move counts once.</li>
    <li><b>Risk</b> watches how far the series has fallen, climbed and thrashed, against limits read off the earlier window. Past a limit it withdraws one side. Past both, or too wild, it signs nothing.</li>
  </ul>
  <p>Each hands over two whole numbers: how much of eight it supports a rise, and a fall. For a filing the same three read the income statement, the cash-flow statement and the balance sheet, and no line is counted twice.</p>
  <h3>6. The refusal</h3>
  <p>Each reader’s two numbers take two seats among sixteen units, and the readers are multiplied. In sixteen dimensions, two numbers that are not zero can multiply to exactly zero: there are 336 ordered pairs of them. The three readers sit on seats where opposite one-sided readings always do, and like readings never do.</p>
  ${G.product(bars.no[0], bars.no[1], `Bar ${bars.no[0].bar + 1} of this reading: NO READ`)}
  ${G.product(bars.yes[0], bars.yes[1], `Bar ${bars.yes[0].bar + 1} of this reading: heard`)}
  <p>So a refusal is a fact about the algebra, asked twice: is the product zero, and does one reader lie wholly inside the four-dimensional space the other destroys? The two answers agreed on all ${many(by[8].of)} pairs. There is no threshold in that file to tune.</p>
  <p>Here is the arithmetic for the bar on the instrument right now:</p>
  <div class="algebra box" id="algebra"></div>
  <h3>7. The receipt</h3>
  <p>The receipt carries σ and all five scores, both windows, every cycle, the tallest of every copy, the three readers at every bar and the gate’s verdict. Two hashes and a signature built to stand against quantum computers (ML-DSA-44, FIPS 204) cover it, and the data file’s own hash is inside. <b>verify.mjs</b> works every decision out again from the numbers underneath, and given the data file it repeats the whole reading.</p>`)}
${fold('blueprint', 'Blueprint', 'organ by organ, with every commit', `
  <p>${KONOMI}</p>
  <p>${DSI}</p>
  <p>The page imports the same files that were tested, gated and sealed. There is no second copy of the logic: open <a href="src/gate.mjs">the refusal</a> and that is the code that lit the lamp. Every organ it borrows is copied byte for byte from one named commit and pinned by SHA-256.</p>
  ${table(['Organ', 'What it does here', 'Pinned at'], organs.map((o) => [`<b>${o.organ}</b>`, o.role, `<a href="${o.repo}/tree/${o.commit}">${o.commit.slice(0, 7)}</a>`]))}
  <h3>Its own kernels</h3>
  <p>Each is a pure function file. A gate plants faults in it one at a time, and its tests have to notice every one.</p>
  ${table(['File', 'What it does', '#faults caught'], Object.entries(gates.files).map(([f, g]) => [`<a href="${f}">${f.split('/').pop()}</a>`, kernels[f], `${g.killed} of ${g.total}`]))}`)}
${fold('desk', 'For a desk or a risk function', 'how it goes to work, week by week', `
  <h3>On a desk</h3>
  <ol>
    <li><b>Day one.</b> Drop in the ten series you already trade on a seasonal or cyclical argument, all at once. Each takes about half a minute. Any whose cycle dies is an argument that only worked in the window it was found in.</li>
    <li><b>Week one.</b> Pin the receipt to the strategy note. The note now says which cycle, at what period, past which copies, and in which later window.</li>
    <li><b>Every week.</b> Read the series again as new data comes in. A cycle that stops arriving shows up as a dead one, with the date.</li>
  </ol>
  <h3>In a risk function</h3>
  <ol>
    <li><b>Ask for the receipt.</b> One rule: a position that rests on a cycle comes with a signed receipt, and the receipt verifies.</li>
    <li><b>Keep the refusals.</b> NO READ is signed like any other verdict. It names the pair that cancelled, so the file shows why a position was not taken.</li>
    <li><b>Check without trusting anyone.</b> <code>node verify.mjs receipt.json data.csv</code> repeats the reading from the data, on an auditor’s machine, with no network.</li>
    <li><b>For the model file.</b> <a href="#paper">The paper</a> sets out the method, its limits, how it was tested and both failures. The sealed claims, the record and the tests are in the repository, and any reading can be made again from its data.</li>
  </ol>
  <h3>For an analyst with a folder of filings</h3>
  <p>Drop the folder in. Each set of accounts is read in turn, and the lines its verdict stands on come back with their page numbers: this year beside last year, sorted by statement. ${(() => { const no = run.filings.filter((f) => f.verdict === 'NO READ'), f = run.filings.find((x) => x.verdict !== 'NO READ') || no[0]; return `Of the ${T.count(run.filings.length)} sets of accounts in the sealed run, ${T.count(no.length)} came out NO READ${f === no[0] ? '' : ` and the ${NAMES[f.id].split(',')[0]} came out ${f.verdict}`}.`; })()} A page that is only a picture is named, so nobody assumes it was read.</p>`)}
${fold('people', 'What it does for each of you', 'trader, risk, technology, compliance, finance', `
  <div class="roles">
    <div class="box"><h4>The trader or quant</h4><p>Your series never goes through anyone else’s cloud. You find out in half a minute whether a cycle lives outside the window you found it in, and which test killed it if it does not. ${alarms} false alarms in ${many(noise)} noise readings is the rate you are working with.</p></div>
    <div class="box"><h4>The risk officer</h4><p>A refusal you can file. It names the two readers that contradict each other and the exact space they cancel on, it is signed, and it comes out the same on any machine, every time: ${by[9].count} of ${by[9].of} repeats to the last digit.</p></div>
    <div class="box"><h4>The CTO</h4><p>A folder of static files. No server, no database, no account, no API key to rotate, no package to patch: nothing is installed. The browser is told by the page itself to refuse any connection to anywhere else.</p></div>
    <div class="box"><h4>The compliance lead</h4><p>Nothing is uploaded, so there is no processor to assess and no transfer to record. Every reading leaves a receipt with the rules it was made under, and a verifier that works offline on your own machine.</p></div>
    <div class="box"><h4>The CFO</h4><p>For the desk set out below, twelve months of this work costs ${usd(bill.now)} now, against ${T.dollars(bill.here)} of electricity. Change any number of it. Without the terminal it is still ${usd(d.bare.now)}.</p></div>
    <div class="box"><h4>The researcher</h4><p>A walk-forward split you cannot leak through by accident, three strong nulls at family-wise 1%, and a record of what was predicted before the run. The backtest that only works where it was fitted dies here first.</p></div>
  </div>`)}
${fold('cost', 'What it replaces, and what that costs you now', 'change any number', `
  <p class="big"><span class="was" id="costnow">${usd(bill.now)}</span> → <span id="costhere">${T.dollars(bill.here)}</span></p>
  <p>That is one year of the work this does, at published prices, for the desk below: <b id="costsaved">${usd(bill.saved)} saved</b>, of which <span id="costtools">${usd(bill.tools)}</span> goes to vendors and the rest is analysts’ time. Over five years, with both sides rising at the last twelve months’ US inflation (${(100 * cpi.rise).toFixed(1)}%), the saving is <b id="costfive">${usd(five.saved)}</b>.</p>
  <div class="sum" id="sum">${[['seats', 'Analysts with a MATLAB seat'], ['terminals', 'Terminals kept only for their analytics'], ['series', 'Series retested each week'], ['testing', 'Minutes to test one by hand'], ['filings', 'Filings read each month'], ['pages', 'Pages in each'], ['reading', 'Minutes to pull the lines by hand']].map(([k, l]) => `<label>${l}<input type="number" min="0" max="100000" step="1" inputmode="numeric" data-desk="${k}" value="${d.desk[k]}"></label>`).join('')}</div>
  <div id="costlines">${costs(bill)}</div>
  <p>The machines are the ones already on the desk, so they are on neither side. An hour is the median analyst’s pay with nothing added for employing them, so the staff lines are a floor. A desk that keeps its terminals for data and messaging sets that box to 0. <button class="mini" type="button" id="save-cost">Save this case as CSV</button></p>
  <h3>Where the prices come from</h3>
  ${table(['What', '#amount', 'Source, checked ' + T.day(prices.checked)], prices.prices.map((p) => [p.what, `${p.amount.toLocaleString('en-GB', { maximumFractionDigits: 4 })} ${p.unit.split(' ')[0]}`, `<a href="${p.url}">${p.by}</a>`]))}`)}
${fold('security', 'Security and data protection', 'the questions a CISO asks', `
  <p><b>Nothing leaves the browser, and there is no execution surface to attack.</b></p>
  <ul>
    <li><b>What is sent out?</b> Nothing. The page carries a policy that makes the browser itself refuse any connection to another address, and every change is opened in Chrome with the network recorded: one request to anywhere else fails it. The first chip at the top of this page counts what has left your own machine.</li>
    <li><b>Where does my file go?</b> Into this tab’s memory, and out of it when you close the tab. It is never written to disk unless you save something.</li>
    <li><b>What is kept on this machine?</b> The page’s own files, so that it opens offline, and one random signing key. <button class="mini" type="button" id="forget">Remove both now</button> <span id="forgetsay" role="status"></span></li>
    <li><b>Can it trade?</b> No. There is no order path and no place to put a credential.</li>
    <li><b>Can a receipt be forged?</b> A changed digit is caught: ${many(by[11].count)} of ${many(by[11].of)} were in the sealed run${by[11].count === by[11].of ? '' : `, and ${after.rejected === after.of ? `all ${many(after.of)}` : many(after.rejected)} are now that <a href="#failed">the gap it found</a> is closed`}. Someone can sign a different reading with a different key, so a receipt shows its signer. Yours is <b id="keyprint">shown once you have made a reading</b>, and <code>--signer</code> makes the verifier insist on it.</li>
    <li><b>Is there personal data?</b> The instrument asks for none and sends none. Because nothing is sent, nobody processes it for you: under UK or EU data protection law there is no processing agreement to sign, no sub-processor to list and no transfer abroad to assess.</li>
    <li><b>Who sees that I opened it?</b> The first load comes from GitHub’s servers, which see an address asking for files, as any web host does. Put the folder on your own server and nobody outside sees even that.</li>
    <li><b>What about the supply chain?</b> No package manager and no download at run time. ${sum(organs, (o) => o.files.length)} borrowed files each have their SHA-256 written down, and every change is checked against that list, byte for byte.</li>
  </ul>`)}
${fold('rollout', 'Putting it in, owning it, getting help', 'an afternoon, not a project', `
  <ul>
    <li><b>Use it from here.</b> Open this page once. It is then on the machine, all ${sizes.shell} of it, and works with the network off.</li>
    <li><b>Host it yourself.</b> <a href="${REPO}">Copy the repository</a> to any web server you own. It is static files: no build step, no database, nothing to install.</li>
    <li><b>Check it on the way in.</b> <code>node --test test/*.test.mjs</code>, then <code>node scripts/seal.mjs --check</code> and <code>node scripts/vendor.mjs --check</code>. Three commands, no packages.</li>
    <li><b>On a phone or a small box.</b> It reads the machine and picks a rung: a laptop runs 2,048 moves against 1,999 copies, a phone 1,024 against 999, a small node 512 against 499. The receipt records the rung it was made on.</li>
    <li><b>Which browser.</b> Chrome. Every change is walked in it from end to end, as a laptop and as a phone, before it is released.</li>
    <li><b>Ownership.</b> The code is under the MIT licence: no licence fee, and it keeps running without us. The receipts are yours.</li>
    <li><b>Help.</b> Supplied by <a href="https://www.ai-nativesolutions.com">AI Native Solutions</a>. Support, service levels, warranty and liability are agreed for each deployment, in that deployment’s agreement.</li>
  </ul>`)}
${fold('risks', 'The hard questions, answered', 'including where it stops', `
  <h3>“A spectral reader always finds something in noise.”</h3>
  <p>That is why the noise came first. Each of the twelve series was shuffled ${run.noise[0].shuffle.runs + 1} times and matched with ${run.noise[0].walk.runs + 1} random walks: ${many(noise)} readings in all, ${alarms} false alarms. At this level luck puts a survivor in three or more of twelve series less than once in a thousand runs. ${cap(T.count(lived.length))} had one.</p>
  <h3>“How did you choose the twelve?”</h3>
  <p>Before any value of them was analysed, and by name, in <a href="CLAIMS.md">the sealed claims</a>: power, oil, gas, a currency, a yield, four economic releases and three banks’ filings. Each had to be public, free to pass on and long enough for two windows. Twelve went in and twelve are reported. Five others were used to build the instrument and are never counted.</p>
  <h3>“Everyone knows power prices have a daily shape.”</h3>
  <p>They do, and it is a fair first test: ${T.plural(r.peaks.length, 'cycle')} stood out in the earlier window of the British price, and ${r.peaks.length - r.forward.alive} of them died in the later one. Knowing which is the point.</p>
  ${words ? `<p>The sealed run is the harder version. ${words}</p>` : ''}
  <h3>“So is a living cycle a trade?”</h3>
  <p>It is a fact about the series, and it has a size. The cycles that lived foretold ${worth(lived)}. A small one can be real and still cost more to trade than it gives. The number is on the screen and in the receipt, to set against your own costs.</p>
  <h3>“How strong must a cycle be before it is seen?”</h3>
  <p>Measured, on made series with one 23-move wave in them, read through windows of 512 moves, ${run.limits.length ? run.limits[0].runs : 40} tries at each strength:</p>
  ${reach(run.limits)}
  <h3>“What if the cycle drifts?”</h3>
  <p>A wave that loses its beat inside the window is not a steady cycle, and carrying it forward would be a mistake. The second table is waves like that, and how often each was taken for a steady one.</p>
  <h3>“What if your code is wrong?”</h3>
  <p>We broke it on purpose, ${many(gates.total)} times, one fault at a time, and its own tests noticed ${gates.killed === gates.total ? 'every one' : many(gates.killed)}. The reading comes out the same in Node and in Chrome, on Windows and on Linux, to the last digit. And you need not take our word: the verifier is one file you can read, and it repeats the whole reading from your data.</p>
  <h3>“What if you disappear?”</h3>
  <p>You have the folder. Nothing in it calls home.</p>`)}
${fold('sign', 'The case for whoever signs', 'one page', `
  <p><b>What it is.</b> An instrument that tells a desk whether a cycle in a market, an economic series or a set of accounts is real enough to have come back, and says NO READ when its evidence contradicts itself.</p>
  <p><b>What it replaces.</b> In twelve months: toolboxes, one analytics terminal, page-by-page document reading and ${many(Math.round(bill.hours))} analyst hours. ${usd(bill.now)} at published prices, against ${T.dollars(bill.here)} of electricity on machines you own.</p>
  <p><b>What is proven.</b> Thirteen rulings with bounds fixed and published before the run. ${run.rulings.filter((x) => GOOD[x.verdict]).length} held. ${run.rulings.filter((x) => !GOOD[x.verdict]).length} did not, and they are on this page with their causes.</p>
  <p><b>What the exposure is.</b> It cannot move money, it cannot leak a position, and it leaves a signed file of every answer, the refusals included.</p>
  <p><b>What to decide.</b> Let one desk drop its ten most-used cyclical arguments in this week and keep the zip of receipts. That costs an afternoon.</p>`)}
${fold('failed', 'What failed, and what comes next', 'every one, with its cause', REDS(run, d))}
${fold('smaller', 'What was made smaller, and why', 'named, not hidden', SMALLER(run, d))}
${fold('sources', 'Where the data came from', `${sources.series.length} series, ${sources.filings.length} filings, every licence`, `
  <p>Each file is pinned by SHA-256 in <a href="data/sources.json">data/sources.json</a> with its publisher, its licence, its address and the day it was fetched, ${T.day(sources.series[0].retrieved)}. No value was changed or invented. Every economic release here is the one published before seasonal adjustment.</p>
  ${table(['Series or filing', 'Publisher', 'Licence', '#rows', 'File'], [...sources.series.map((s) => [`<b>${NAMES[s.id]}</b><br>${{ sealed: 'sealed test', development: 'used to build it, never counted', example: 'opens the page' }[s.role]}`, `<a href="${s.page}">${s.publisher}</a>`, s.licence, many(s.rows), `<a href="${s.file}" download>CSV</a>`]), ...sources.filings.map((s) => [`<b>${NAMES[s.id]}</b>`, `<a href="${s.page}">${s.publisher}</a>`, s.licence, '', `<a href="${s.file}" download>PDF</a>`])])}
  <p>Contains BMRS data © Elexon Limited copyright and database right 2026, under the <a href="https://www.elexon.co.uk/bsc/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/">BMRS data licence</a>. Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>. German prices: Bundesnetzagentur | SMARD.de, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, reshaped into two columns.</p>`)}
${fold('paper', 'The full write-up', 'two PDFs to keep or pass on', `
  <p><a href="paper/alpha-sieve-paper.pdf" download>The paper</a>: the method, the thirteen rulings against their predictions, every series, what failed and how to repeat it.</p>
  <p><a href="paper/alpha-sieve-brochure.pdf" download>The brochure</a>: two pages for whoever signs.</p>
  <p><a href="CLAIMS.md">The claims, as sealed</a>: what was promised before the run, word for word.</p>
  <p><a href="docs/walkthrough.md">Read cold, in the roles of six buyers</a>: what each role could not find on this page, and what was changed for it.</p>`)}
</div></section>
<footer><div class="wrap sec">
  <p class="fnote" style="font-size:13px;color:var(--soft)">${KONOMI}</p>
  <p class="fnote" style="font-size:13px;color:var(--soft)">${DSI}</p>
  <p class="fnote">Built by Kar for <a href="https://www.ai-nativesolutions.com">AI Native Solutions</a>. The code is under the MIT licence and the data under its publishers’. <a href="${REPO}">The repository</a>.</p>
</div></footer>`;
}

/** reach(limits) → how strong a steady wave must be, and how long a wandering one keeps being believed */
export function reach(limits) {
  const of = (what) => limits.filter((l) => l.what === what).sort((a, b) => a.strength - b.strength), long = (x) => (x === 1 ? 'one window' : x === 2 ? 'two windows' : `${{ 0.5: 'half', 0.25: 'a quarter', 0.125: 'an eighth' }[x] ?? x} of a window`);
  return `<div class="pair">${table(['A steady wave holding this much of the movement', '#found'], of('planted').map((s) => [`${Number((100 * s.strength).toPrecision(3))}%`, `${s.near} times in ${s.runs}`]))}${table(['A wave of 50%, keeping its beat for', '#taken for steady'], of('drifting').map((s) => [long(s.strength), `${s.near} times in ${s.runs}`]))}</div>`;
}
