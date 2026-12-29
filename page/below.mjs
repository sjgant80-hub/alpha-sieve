// below.mjs — everything under the instrument, written from the records. Nothing here is typed in by hand that a file in
// this repository can say: the build reads the five sealed runs' records, the gate record, the prices and the reading that
// opens the page, and test/page.test.mjs holds the page to being exactly this. Round two leads, with the run that tried its
// two failures again; round one is kept whole beneath them.
import * as T from './tell.mjs';
import * as G from './figures.mjs';
import * as M from './pulse.mjs';
import { NAMES, SPOKEN } from './names.mjs';
import { FAILED, SMALLER } from './failed.mjs';
import { costs, table, usd } from './costs.mjs';
import { fourth as whole, counts, pct } from './fourth.mjs';
import { fifth as printed } from './fifth.mjs';
import { asked } from './asked.mjs';
import { SHARES } from '../src/rulings4.mjs';
import { ALIKE } from '../src/rulings5.mjs';

/** ends(sigma) → what a move at the very end of a window counts for, beside one in its middle (spectrum.mjs, taper) */
const ends = (sigma) => { const x = 100 * Math.exp(-0.5 / sigma ** 2); return `${x < 1 ? x.toFixed(1) : Math.round(x)}%`; };

export const KONOMI = 'Powered by the Konomi architecture, created by Thomas Frumkin.';
export const DSI = 'DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.';
export const REPO = 'https://github.com/sjgant80-hub/alpha-sieve';
const many = (x) => Number(x).toLocaleString('en-GB'), src = (href, s) => `<a class="src" href="${href}">${s}</a>`, sum = (list, f) => list.reduce((s, x) => s + f(x), 0), cap = (s) => s[0].toUpperCase() + s.slice(1);
export const GOOD = { MEASURED: 1, MET: 1, WINS: 1 };
const tagOf = (v) => (GOOD[v] ? 'cy' : v === 'TIES' ? 'gd' : 'rd');
const fold = (id, title, hint, body, open = false) => `<details class="honest" id="${id}"${open ? ' open' : ''}><summary>${title}<span>${hint}</span></summary><div class="in">${body}</div></details>`;
/** cut(a, b) → a share in whole per cent, never rounded up */
const cut = (a, b) => `${Math.floor((100 * a) / b)}%`;
const signed = (x, d = 3) => `${Number(x) >= 0 ? '+' : '−'}${Math.abs(Number(x)).toFixed(d)}`;
const duel = (q) => `Won ${q.wins}, tied ${q.ties}, lost ${q.losses}, mean gap ${signed(q.mean)}`;

/** ASKED(ruling, round) → [what it asks in a few plain words, what would count, the unit its count is in] */
export const ASKED = (r, round = 2) => {
  const q = r.detail || {}, two = round === 2, three = round === 3, all = {
    1: () => ['Cycles outlive copies with the same spectrum', `Phase-randomised copies keep every height and lose the beat. At least ${r.need} of ${r.of} series must have a cycle that beats them.`, 'series'],
    2: () => ['Cycles outlive copies with the same values too', `IAAFT copies keep the numbers and the spectrum, and lose the beat. At least ${r.need} of ${r.of}.`, 'series'],
    3: () => ['Cycles outlive real moves, reshuffled in blocks', `The block bootstrap, at the hardest of three block lengths. At least ${r.need} of ${r.of}.`, 'series'],
    4: () => ['Shuffle a series, and no cycle lives', `None in any of the sealed copies, and no more than ${q.limit} in ${many(q.runs)} others. There ${q.more === 1 ? 'was' : 'were'} ${q.more}.`, 'series'],
    5: () => ['On a matched random walk, no cycle lives', `The same, on walks of each series’ own volatility and length. There ${q.more === 1 ? 'was' : 'were'} ${q.more} in ${many(q.runs)}.`, 'series'],
    6: () => ['What is found earlier arrives later, at its size', three ? `In every series with a living cycle, between a third and three times the size promised, each window held against its own usual move. The least that arrived was ${T.share(q.least)} of it, the most ${T.share(q.most)}. Round two’s own ruler would have passed ${T.count(q.before)}.` : 'In every series with a living cycle, between a third and three times the size the earlier window promised.', 'series'],
    7: () => ['Against a low-discrepancy search with as many looks', `${duel(q)} of the later window foretold.`, 'series'],
    8: () => ['It refuses if and only if the product is zero', `${many(q.silent)} pairs refused and ${many(q.heard)} heard, each asked both ways, and every state the readers can be in.`, 'pairs'],
    9: () => ['Same bar, same verdict, same hash', two ? 'Every series read again in a fresh process, in Chrome and on Windows: the same receipt to the last digit.' : 'Every series read again in a fresh process, and again in Chrome.', 'readings'],
    10: () => ['Two readers set at odds: always NO READ', 'Every pair of readers, both ways round, at every later bar.', 'contradictions'],
    11: () => (two ? ['A receipt rejects one altered digit, its signature’s name included', 'Every character of one receipt, and a spread through the other eleven, altered one at a time. Every digit must be refused.', 'digits'] : ['A receipt rejects one altered digit', 'One digit changed at a time, and the whole receipt checked again.', 'digits']),
    12: () => (two ? ['The rebuilt rigidity layer holds on market series', `Five rules, on more than half the series and on more than half of those with a living rhythm. One at a time they held on: rigid ${q.rigid}, even ${q.even}, alike ${q.alike}, kept ${q.kept}, carried ${q.carried}. A layer that does nothing holds all five on ${T.count(q.nothing)}.`, 'series'] : ['The rigidity layer holds on market series', 'The engine’s own four rules, fixed on prime numbers, tried on markets.', 'series']),
    13: () => ['Too short a series is never answered', three ? `Every length too short, every way its moves can be taken, and every stretch of 128 rows anywhere in it. ${q.before ? `Round two’s own rule would have answered ${many(q.before)} of them.` : 'Round two’s own rule would have refused these too.'}` : 'The first 1 to 127 moves of each refused, the first 128 answered.', three ? 'short pieces' : 'lengths'],
    14: () => ['The calendar’s rhythm comes back later', `At least ${r.need} of ${r.of} series have a living hand: an hour, a weekday or a month that moves more than its share.`, 'series'],
    15: () => ['Noise stays within its false-alarm limit', `Shuffles, random walks and storms, ${many(q.shuffle.runs)} of each. No kind may raise more than ${q.shuffle.limit} false rhythms. They raised ${q.shuffle.alarms}, ${q.walk.alarms} and ${q.storm.alarms}.`, 'noise series silent'],
    16: () => ['The layer makes the calendar foretell more', `Over the hands that live either way, on more than half the series, by 0.01 or more on average. ${duel(q)}.`, 'series'],
    17: () => ['The layer against a running average', `The same measure, against dividing each move by the average move around it. ${duel(q)}.`, 'series'],
    18: () => ['A real trade tape goes in whole', 'Every trade counted once, in its own minute, every bar’s price and volume as added up by hand, and the same receipt everywhere.', 'trades'],
    19: () => ['What it reads off British accounts is what the filer’s own tag says', `At least ${100 * SHARES.uk.right}% of the lines a tag can judge. ${many(q.unjudged)} more had none to judge by. Of the first reader’s lines ${many(q.first.count)} of ${many(q.first.of)} were right.`, 'lines'],
    20: () => ['The lines British filers tagged for both years are found', `At least ${100 * SHARES.uk.found}% of them. The first reader found ${many(q.first.count)}.`, 'lines'],
    21: () => ['What it reads off American annual reports is what the filer’s own tag says', `At least ${100 * SHARES.us.right}%. Of the first reader’s lines ${many(q.first.count)} of ${many(q.first.of)} were right.`, 'lines'],
    22: () => ['The lines American filers tagged for both years are found', `At least ${100 * SHARES.us.found}% of them. The first reader found ${many(q.first.count)}.`, 'lines'],
    23: () => ['A filing with two years in it gives at least one line', `At least ${100 * SHARES.read}% of them in each country: ${many(q.uk.read)} of ${many(q.uk.of)} British and ${many(q.us.read)} of ${many(q.us.of)} American. The first reader managed ${many(q.uk.first)} and ${many(q.us.first)}.`, 'filings'],
    24: () => ['What it reads off a print of British accounts is what the filer’s own tag says', `At least ${100 * SHARES.uk.right}% of the lines a tag can judge. Read off the same print before, ${many(q.first.count)} of ${many(q.first.of)} were right.`, 'lines'],
    25: () => ['The lines British filers tagged for both years are found on paper', `At least ${100 * SHARES.uk.found}% of them. Before, ${many(q.first.count)} were.`, 'lines'],
    26: () => ['What it reads off a print of American annual reports is what the filer’s own tag says', `At least ${100 * SHARES.us.right}%. Before, ${many(q.first.count)} of ${many(q.first.of)} were right.`, 'lines'],
    27: () => ['The lines American filers tagged for both years are found on paper', `At least ${100 * SHARES.us.found}% of them. Before, ${many(q.first.count)} were.`, 'lines'],
    28: () => ['A print with two years in it gives at least one line', `At least ${100 * SHARES.read}% of them in each country: ${many(q.uk.read)} of ${many(q.uk.of)} British and ${many(q.us.read)} of ${many(q.us.of)} American. Before, ${many(q.uk.first)} and ${many(q.us.first)}.`, 'filings'],
    29: () => ['What it reads off the web page it reads off its print', `At least ${100 * ALIKE}% of the lines in each country: ${many(q.uk.same)} of ${many(q.uk.of)} British and ${many(q.us.same)} of ${many(q.us.of)} American.`, 'lines'],
  };
  return all[r.id]();
};
const foretold = (r) => (r.predicted === null ? 'no prediction' : r.predicted === r.verdict ? 'as predicted' : `predicted ${r.predicted}: wrong`);
/** ruling(r, round, note) → one row: what was asked, the count, the verdict and the prediction */
export const ruling = (r, round = 2, note = false) => {
  const [title, would, unit] = ASKED(r, round);
  return `<div class="srow rule${GOOD[r.verdict] ? '' : r.verdict === 'TIES' ? ' gold' : ' red'}"><span class="d">${String(r.id).padStart(2, '0')}</span><div><b>${title}</b>${note ? `<span class="pre">${would}</span>` : ''}</div><span class="c">${many(r.count)} of ${many(r.of)} ${unit}</span><div class="v"><span class="tag ${tagOf(r.verdict)}">${r.verdict}</span><span class="pre">${foretold(r)}</span></div></div>`;
};

/** fooled(x) → [false alarms, tries] of one series' noise, over every kind and both views. The first copy of a kind stands on
 *  the record as the cycles that lived in it, and is one try like the others */
export const fooled = (x) => { const kinds = ['shuffle', 'walk', 'storm'].filter((k) => x[k]); return [sum(kinds, (k) => x[k].alarms + (x[k].first ? 1 : 0) + (x.beats ? x.beats[k].alarms : 0)), sum(kinds, (k) => x[k].runs + 1 + (x.beats ? x.beats[k].runs : 0))]; };
/** tally(run) → what both the page and the paper count: the series with a living cycle, with a living rhythm, and the noise */
export const tally = (run) => ({
  by: Object.fromEntries(run.rulings.map((x) => [x.id, x])), n: run.series.length, lived: run.series.filter((s) => s.arms.instrument.alive), beating: run.series.filter((s) => s.pulse && s.pulse.pinned.alive), either: run.series.filter((s) => s.arms.instrument.alive || (s.pulse && s.pulse.pinned.alive)),
  alarms: sum(run.noise || [], (x) => fooled(x)[0]), tries: sum(run.noise || [], (x) => fooled(x)[1]), held: run.rulings.filter((x) => GOOD[x.verdict]).length, tied: run.rulings.filter((x) => x.verdict === 'TIES').length, fell: run.rulings.filter((x) => !GOOD[x.verdict] && x.verdict !== 'TIES').length,
});
/** periods(s) and beats(s) → what lived in a series: its cycles, longest first, and the hands of its calendar */
export const periods = (s) => (s.arms.instrument.alive ? `${[...s.arms.instrument.periods].sort((a, b) => b - a).map(T.few).join(', ')} ${s.unit}s` : '—');
export const beats = (s) => { const up = s.pulse.pinned.hands.filter((h) => h.alive); return up.length ? `${up.map((h) => M.HAND[h.name].short.replace(/^the /, '')).join(', ')} · ${T.share(s.pulse.pinned.share)}` : '—'; };

/** proven(run, third) → what the two sealed runs of this round came to, in a few sentences */
export const proven = (run, third) => {
  const { held, tied, fell } = tally(run), again = [6, 13].map((id) => third.rulings.find((x) => x.id === id)).filter((x) => GOOD[x.verdict]).length;
  return `Eighteen rulings, their bounds fixed and published before the run, on twelve series nobody here had read. ${cap(T.and([`${T.count(held)} held`, ...(tied ? [`${T.count(tied)} with no prediction ${tied === 1 ? 'was a tie' : 'were ties'}`] : []), ...(fell ? [`${T.count(fell)} fell`] : [])]))}. ${fell ? `Each cause was put right and tried again on twelve more unread series: ${again === 2 ? 'both held' : `${T.count(again)} of the two held`}.` : ''}`;
};

/** worth(lived) → how much of the later window's movement each series' living cycles foretold, the most first */
const worth = (lived) => { const by = (s) => T.share(s.arms.instrument.foretold), [top, ...rest] = [...lived].sort((a, b) => b.arms.instrument.foretold - a.arms.instrument.foretold); return T.and([`${by(top)} of the later window’s movement in ${SPOKEN[top.id]}`, ...rest.map((s) => `${by(s)} in ${SPOKEN[s.id]}`)]); };
const size = (lived) => { const by = (s) => T.share(s.pulse.pinned.share), [top, ...rest] = [...lived].sort((a, b) => b.pulse.pinned.share - a.pulse.pinned.share); return T.and([`${by(top)} of what made one move bigger than another in ${SPOKEN[top.id]}`, ...rest.map((s) => `${by(s)} in ${SPOKEN[s.id]}`)]); };

/** found(run) → which cycles lived, said in words; null unless every one is a beat of the calendar and every series without
 *  one was NO READ at every bar, which is what the words say */
export function found(run) {
  const spoken = (list) => T.and(list.map((s) => SPOKEN[s.id])), lived = run.series.filter((s) => s.arms.instrument.alive >= 1), none = run.series.filter((s) => !s.arms.instrument.alive), yearly = lived.filter((s) => s.unit === 'month'), beat = (s) => s.arms.instrument.periods.map((p) => T.calendar(p, s.unit));
  if (!lived.length || !none.length || !lived.every((s) => beat(s).every(Boolean)) || !none.every((s) => s.counts['NO READ'] === s.moves)) return null;
  return `What lived was the calendar every time: ${T.and([...lived.filter((s) => s.unit !== 'month').map((s) => `${T.and(beat(s))} in ${SPOKEN[s.id]}`), ...(yearly.length ? [`the year or a clean fraction of it in ${spoken(yearly)}`] : [])])}. In ${spoken(none)} it found no steady cycle at all, and said NO READ at every bar.`;
}

export function below(d) {
  const { run, gates, prices, sources, receipt: r, path, seal, bill, five, cpi, engine, organs, kernels, bars, sizes, first, third, fourth, fifth } = d, once = first.run, uk = counts(fourth.run.uk), us = counts(fourth.run.us), [ukp, usp] = [fifth.run.uk, fifth.run.us].map(counts), trips = [...fourth.seal.rehearsals, ...fifth.seal.rehearsals], red = trips.filter((x) => x.red), broke = red.filter((x) => x.red === 'broke').length;
  const { by, n, lived, beating, either, alarms, tries } = tally(run), was = tally(once), more = tally(third.run), quiet = n - either.length;
  const alive = r.peaks.findIndex((p) => p.alive), dead = r.peaks.map((p, k) => [p, k]).filter(([p]) => !p.alive).sort((a, b) => b[0].early - a[0].early)[0][1], unit = r.series.unit;
  const row = (s) => { const [bad, of] = fooled(run.noise.find((q) => q.id === s.id)), a = s.arms.instrument; return [`<b>${NAMES[s.id]}</b>`, many(s.moves), `${a.tried}→<b class="${a.alive ? 'pass' : 'fail'}">${a.alive}</b>`, periods(s), beats(s), `${Math.round((100 * s.counts['NO READ']) / s.moves)}%`, `${bad}/${of}`, `<button type="button" data-open="${s.id}" aria-label="Read ${NAMES[s.id]} here">Read</button>`]; };
  const row3 = (s) => { const a = s.arms.instrument; return [`<b>${NAMES[s.id]}</b>`, many(s.moves), `${a.tried}→<b class="${a.alive ? 'pass' : 'fail'}">${a.alive}</b>`, periods(s), a.alive ? T.share(s.size.arrived) : '—', beats(s), `${Math.round((100 * s.counts['NO READ']) / s.moves)}%`, `<button type="button" data-open="${s.id}" aria-label="Read ${NAMES[s.id]} here">Read</button>`]; };
  const now = { 11: by[11], 12: by[12], 6: more.by[6], 13: more.by[13] }, good = Object.values(now).filter((x) => GOOD[x.verdict]).length, slipped = was.by[11], stiff = was.by[12], slow = d.shrunk['us-cash'], trap = tally(third.again).by[13], all = [...sources.series, ...third.sources.series, ...first.sources.series], kinds = ['shuffle', 'walk', 'storm'];
  const noises = sum(run.noise, (x) => sum(kinds, (k) => x[k].runs + 1)), rhythms = sum(run.noise, (x) => sum(kinds, (k) => x.beats[k].alarms)), cycles = alarms - rhythms, both = `${T.count(cycles)} cycles and ${T.count(rhythms)} rhythms`, read = fourth.run.rulings.every((x) => GOOD[x.verdict]), onpaper = fifth.run.rulings.every((x) => x.id === 26 || GOOD[x.verdict]), taken = fifth.run.rulings.find((x) => x.id === 26), wrongly = !GOOD[taken.verdict], mended = good + read + onpaper, failures = 6 + wrongly;
  const card = (id, count, words) => `<div class="win${GOOD[now[id].verdict] ? '' : ' lost'}"><div class="wn">${count}</div><p>${words}</p></div>`;

  return `
<section class="pad alt" id="run"><div class="wrap sec">
  <p class="kline">Round two, sealed</p>
  <h2 class="claim" style="max-width:27ch"><b>${lived.length} of ${n}</b> fresh series kept a cycle into later time, and <b>${beating.length}</b> a rhythm. Noise fooled it <em>${alarms} times in ${many(tries)}</em>.</h2>
  <p class="lede">Every rule and prediction was published first. Then it ran in public.</p>
  <div class="stats">
    <div class="stat"><div class="n"><span class="now">${lived.length}</span><span class="was">/${n}</span></div><div class="lab">series whose earlier cycle <b>came back on the beat</b></div>${src('data/run-2.json', 'the record')}</div>
    <div class="stat"><div class="n"><span class="now">${beating.length}</span><span class="was">/${n}</span></div><div class="lab">series where <b>the hour, weekday or month</b> still said when it moves</div>${src('CLAIMS-2.md', 'the rule')}</div>
    <div class="stat"><div class="n"><span class="${alarms ? 'wait' : 'now'}">${alarms}</span><span class="was">/${many(tries)}</span></div><div class="lab"><b>false alarms</b> on noise</div>${src('data/run-2.json', 'the record')}</div>
    <div class="stat"><div class="n"><span class="${by[11].count === by[11].of ? 'now' : 'wait'}">${by[11].of - by[11].count}</span><span class="was">/${T.few(by[11].of / 1000)}k</span></div><div class="lab"><b>altered digits got through</b> the receipt check</div>${src('src/receipt2.mjs', 'the check')}</div>
    <div class="stat"><div class="n"><span class="now">${by[9].count}</span><span class="was">/${by[9].of}</span></div><div class="lab">readings made again, <b>the same to the last digit</b>: Linux, Chrome, Windows</div>${src(seal.run, 'the log')}</div>
    <div class="stat"><div class="n"><span class="now">${many(gates.killed)}</span><span class="was">/${many(gates.total)}</span></div><div class="lab"><b>faults planted in the code</b>, caught by its tests</div>${src('data/gates.json', 'each file')}</div>
  </div>
  <p class="words"><b>MEASURED</b> it is there. <b class="no">VOID</b> it is not. <b>MET</b> the rule held. <b class="no">NOT MET</b> it broke.</p>
  <div class="stack" id="rulings">${run.rulings.map((x) => ruling(x)).join('')}</div>
  ${fold('asked', 'What each ruling asks, and its bar', 'all eighteen, as sealed', table(['', 'Ruling, and what would count', 'Predicted', '#Count', 'Verdict'], run.rulings.map((x) => { const [title, would, u] = ASKED(x); return [String(x.id), `<b>${title}.</b> ${would}`, x.predicted ?? 'none, as sealed', `${many(x.count)} of ${many(x.of)} ${u}`, `<b class="${GOOD[x.verdict] ? 'pass' : x.verdict === 'TIES' ? 'pend' : 'fail'}">${x.verdict}</b>`]; }), 'cards'))}
  <p class="fnote">Sealed ${T.day(seal.at)} UTC, commit <a href="${REPO}/commit/${seal.commit}">${seal.commit.slice(0, 7)}</a>, SHA-256 <a href="SEAL-2.json">${seal.sha.slice(0, 12)}…</a>, then <a href="${seal.run}">run in public</a>. <button class="mini" type="button" id="again">Work every ruling out again here</button> <span id="againsay" role="status"></span></p>
</div></section>

<section class="pad" id="fixed"><div class="wrap sec">
  <p class="kline">${cap(T.count(failures))} failures</p>
  <h2 class="claim" style="max-width:25ch">${mended === failures ? `All ${T.count(failures)} are <em>fixed</em>, and held on unseen data.` : `${cap(T.count(mended))} ${mended === 1 ? 'is' : 'are'} <em>fixed</em>. ${cap(T.count(failures - mended))} still <em class="no">red</em>.`}</h2>
  <div class="duel">
    ${wrongly ? `<div class="win lost over"><div class="wn">${pct(taken.count, taken.of)}</div><p><b>American lines right off paper.</b> The bar was 97%: some came from the <a href="#failed">wrong table</a>.</p></div>` : ''}
    <div class="win${read ? '' : ' lost'}"><div class="wn">${many(uk.first.read)} → ${many(uk.read)}</div><p><b>Accounts it could read,</b> of one day’s ${many(uk.two)}. ${pct(uk.right, uk.judged)} of its lines match <a href="#fourth">the filer’s own tags</a>.</p></div>
    <div class="win${onpaper ? '' : ' lost'}"><div class="wn">${cut(ukp.first.found, ukp.there)} → ${cut(ukp.found, ukp.there)}</div><p><b>Lines it finds in a PDF.</b> Paper tears names apart. Now each page is <a href="#fifth">mended first</a>.</p></div>
    ${card(12, `${stiff.count} → ${by[12].count} of ${by[12].of}`, `<b>The rigidity layer, on markets.</b> It ironed the cycles out. Now every move stays put.`)}
    ${card(11, `${slipped.of - slipped.count} → ${by[11].of - by[11].count}`, `<b>Altered digits past the receipt check.</b> Both hid in the signature’s own name. Now it is covered: ${many(by[11].of)} tried.`)}
    ${card(6, `${by[6].count} of ${by[6].of} → ${now[6].count} of ${now[6].of}`, `<b>Cycles that arrive at the size promised.</b> One market’s moves had shrunk to ${T.share(slow.late / slow.early)}. Now the promise follows the usual move.`)}
    ${card(13, `${trap.detail.before} → ${trap.of - trap.count}`, `<b>Files too short, and answered.</b> Of ${many(trap.of)} pieces. ${now[13].count === now[13].of ? `All ${many(now[13].of)}` : `${many(now[13].count)} of ${many(now[13].of)}`} fresh ones are refused.`)}
  </div>
  <p class="fnote"><a href="#failed">Causes and fixes</a></p>
</div></section>

<section class="pad alt" id="series"><div class="wrap sec">
  <p class="kline">Series by series</p>
  <h2 class="claim" style="max-width:25ch">${either.length === n ? 'Every one of the twelve kept something.' : `${cap(T.count(either.length))} kept a cycle or a rhythm. ${cap(T.count(quiet))} kept <em>neither</em>, and it says so.`}</h2>
  ${table(['Series', '#moves a window', '#cycles tried→lived', 'cycles that lived', 'when it moves', '#bars NO READ', '#fooled by noise', ''], run.series.map(row), 'cards')}
  <p class="fnote">Beside a rhythm: how much of the later moves’ size it foretold. <a href="#third">Twelve more series</a>.</p>
</div></section>

<section class="pad deep" id="engine"><div class="wrap sec">
  <p class="kline">The engine’s best number, beside the one it loses</p>
  <h2 class="claim" style="max-width:25ch">A win against a weak control is not a win.</h2>
  <div class="duel">
    <div class="win"><div class="wn">${Math.round(engine.plain / engine.golden)}× better</div><p>Than a plain random generator, along a line: <b>${engine.golden.toFixed(6)}</b> against ${engine.plain.toFixed(4)}.</p></div>
    <div class="win lost"><div class="wn">${(engine.kronecker / engine.halton).toFixed(2)}× worse</div><p>Than a proper low-discrepancy sequence, in a square: <b>${engine.kronecker.toFixed(4)}</b> against ${engine.halton.toFixed(4)}. It loses.</p></div>
  </div>
  <p class="fnote">So every control here is a strong one. <button class="mini" type="button" id="duel">Run both here</button> <span id="duelsay" role="status"></span></p>
</div></section>

<section class="pad" id="hands"><div class="wrap sec">
  <p class="kline">What it will not do</p>
  <h2 class="claim" style="max-width:24ch">It cannot leak your data, and it cannot place a trade.</h2>
  <p class="lede"><b>Nothing leaves the browser, and there is no execution surface to attack.</b> No broker, no exchange key, no order button, no code that could.</p>
</div></section>

<section class="pad alt" id="more"><div class="wrap sec">
  <p class="kline">Everything behind it</p>
  <h2 class="claim">Open what you need.</h2>
${fold('start', 'Start here', 'seven steps, with your own file', `
  <ol>
    <li><b>Load something.</b> Drop one file, several, or a whole folder anywhere on this page, or press the green button. A CSV, a tab-separated file or an Excel sheet with dates in one column and numbers in another. Ticks with a time, a price and a size. A filing as PDF, Word or a web page. Nothing to hand? Pick a worked example: ${all.length} real files, a trade tape among them, and ${first.sources.filings.length} real filings are here.</li>
    <li><b>Watch the dial settle.</b> The last stretch of your series is cut into two windows. The dial, σ, sets how much the ends of a window count beside its middle. It is turned on the earlier window only, and the stop it chose is the one marked in gold.</li>
    <li><b>Read the spectrum.</b> Gold is the earlier window, cyan the later. Each cycle has a red bar, set by its own scrambled copies, and a dot where the cycle got to. A cyan dot above its bar lives. A red one died, and stays on the chart. The heading says how much of the later window’s movement the living ones foretold.</li>
    <li><b>See when it moves.</b> The panel under the spectrum is the calendar. It has six hands: the minute, the hour, the weekday, the day of the month, the month and the quarter, and it tries those your series is long enough for. The gold line is how big the moves were at each place on the hand in the earlier window. The bars are how big they were later. 1 is the usual move. A hand that kept its shape lives, in cyan. One that did not is drawn red. Point at a bar to read it.</li>
    <li><b>Read the lamp.</b> RISING or FALLING: the evidence of all three readers allows that side alone. OPEN: neither side is excluded. NO READ: two readers cancel, and it names them. Drag along the lower chart, or use the arrow keys, to see the verdict at any later bar.</li>
    <li><b>Try to fool it.</b> Press <b>Feed it noise</b> and your own series is shuffled and read again. Hold the dial at another stop and see what changes: a reading held by hand is shown and never signed.</li>
    <li><b>Take it with you.</b> Save the signed receipt, the replay, the picture and the numbers. Save <b>verify.mjs</b> once, and anyone with Node can check any receipt with no network: <code>node verify.mjs receipt.json your-file.csv</code></li>
  </ol>
  <p><b>Several files at once</b> go into a tray. Each is read in turn and shows its verdict, and a press on one brings its reading back. <b>Save all</b> gives you one zip: every receipt, a table of what was said of each file, and the verifier. A folder of receipts can be dropped in the same way, and each is checked. Hundreds of files, or a job that runs every night: <code>node verify.mjs --read folder --out results</code> does the same with no browser.</p>
  <p>It needs two windows of 64 moves: 129 rows, or 128 in a file you say already holds moves. It reads up to the last 4,097. With fewer it refuses, and says how many it needs. A file it cannot read is refused with the reason, and the last reading stays on the screen.</p>
  <p>Beside the heading stands how much of the promised size arrived: the cycles’ size in the later window over their size in the earlier one, each held against its own window’s usual move. 100% is all of it.</p>
  <p>If the wrong column was picked, choose another under the buttons. The same place lets you say whether moves are log returns, differences, or already moves.</p>`)}
${fold('how', 'How it works', 'this reading, step by step', `
  <h3>1. Two windows, and a wall between them</h3>
  <p>This is the reading at the top of the page: the British power price, ${many(r.series.rows)} half-hours of it. Its last ${many(2 * r.windows.moves)} moves are cut in two. The code that chooses is handed the earlier window and nothing else.</p>
  ${G.wall(r, path)}
  <h3>2. One dial, set on the earlier window</h3>
  <p>A window counts most in its middle and fades towards its ends, and σ says how much. At ${r.rules.sigmas[0]} a move at the very end counts for ${ends(r.rules.sigmas[0])} of one in the middle, at ${r.rules.sigmas.at(-1)} for ${ends(r.rules.sigmas.at(-1))}. Each of the five settings is scored inside the earlier window: each half has to foretell the other, against ${r.rules.copies} scrambled copies of each kind. The score is how often a real cycle stands above a copy of itself, taken against the kind that is hardest on it: 1 is every time, 0.5 is a coin toss, and a slot with no cycle in it counts as 0.5. σ ${r.dial.sigma} came out best. Under each setting stands how many cycles the two halves gave it, up to ${r.rules.peaks} each.</p>
  ${G.dial(r)}
  <h3>3. A tall peak proves nothing</h3>
  <p>Scramble a series the right way and the copy has <b>exactly the same spectrum</b>. So a peak can never beat its own copies on height. What a copy cannot keep is the beat. Every cycle found in the earlier window is therefore run on, unchanged, into the later one, and only the part that arrives on the beat counts. That is the height it <b>carried</b>.</p>
  <h3>4. The trial</h3>
  <p>Each cycle stands against ${many(r.rules.draws)} copies of each kind, and its bar is set by the tallest cycle in each copy, so looking at ${r.peaks.length} cycles buys no extra luck. It lives when it clears all three at the ${100 * r.rules.alpha}% level. Two from this reading, one of each fate:</p>
  ${G.trial(r, alive)}
  ${G.trial(r, dead)}
  <p>${(() => { const p = r.peaks.filter((x) => !x.alive && T.missed(x, r.rules.alpha) === 'shuffled blocks').sort((a, b) => b.carried - a.carried)[0]; return p ? `The ${T.cycle(p.period, unit)} cycle is the instructive one: it carried ${T.times(p.carried)} and beat both spectral copies, and shuffled blocks reached it one time in ${Math.round(1 / p.trial.block.p)} (p ${T.chance(p.trial.block.p)}). One kind is enough. It is drawn dead.` : `${T.plural(r.peaks.length - r.forward.alive, 'cycle')} died in this reading, and every one is drawn.`; })()}</p>
  ${r.size.arrived === null ? '' : `<p><b>How much of it came.</b> The earlier window also gives every cycle a size. Here ${T.share(r.size.arrived)} of the promised size arrived, each window held against its own usual move: this market’s usual move was ${T.few(r.size.early)} in the earlier window and ${T.few(r.size.late)} in the later one. A market that moves less takes its cycles down with it, and that is no fault of the cycle.</p>`}
  <h3>5. When it moves</h3>
  <p>The spectrum says which way a series is due to go. This says when it moves most, whichever way that is. Each hand of the calendar is read off the dates. The earlier window teaches how big the moves are at every place on it. That shape is carried over the wall, unchanged, and tried against ${many(r.rules.beats)} copies of each kind by the same judge, at the same ${100 * r.rules.alpha}% level.</p>
  ${G.hand(r, r.pulse.hands.findIndex((h) => h.alive))}
  <p>A market also has busy weeks and quiet ones, and a run of busy weeks can pass for a rhythm. So the spells are weighed out first. Think of a clock that ticks once for every usual move’s worth of movement: it races in a busy week and drags in a quiet one. The engine’s rigidity layer was made to take marks that stand unevenly, such as the prime numbers, and space them out. Here the marks are that clock’s ticks, and how far it has to stretch the time between them says how busy the market was just then. Each move is weighed by that. No move is moved, and the calendar is lifted out first, so the layer cannot take it for a busy spell.</p>
  ${G.clock(r, d.clocks)}
  <h3>6. Three readers that cannot see each other’s evidence</h3>
  <ul>
    <li><b>Macro</b> takes the cycles that lived and asks which way they are due next. If none lived it has nothing to say.</li>
    <li><b>Order flow</b> adds up signed volume over the last ${r.rules.flow} moves. With no volume in the file, each move counts once.</li>
    <li><b>Risk</b> watches how far the series has fallen, how far it has climbed and how roughly it moves, against limits read off the earlier window. Past a limit it withdraws one side. Past both, or too wild, it supports neither.</li>
  </ul>
  <p>Each hands over two whole numbers: how much of eight it supports a rise, and a fall. For a filing the same three read the income statement, the cash-flow statement and the balance sheet, and no line is counted twice.</p>
  <h3>7. The refusal</h3>
  <p>Each reader’s two numbers are written into two places, its seats, of a number that has sixteen parts, and the readers are multiplied two by two. Ordinary numbers multiply to zero only when one of them is zero. With sixteen parts, two that are not zero can do it too: 336 ordered pairs of the simplest ones do. The seats were chosen so that a reader that allows only a rise, times one that allows only a fall, comes to exactly zero every time, and two that allow the same side never do. So a contradiction is not a matter of degree, and nobody chose a threshold for it. The product is zero, or it is not.</p>
  ${G.product(bars.no[0], bars.no[1], `Bar ${bars.no[0].bar + 1} of this reading: NO READ`)}
  ${G.product(bars.yes[0], bars.yes[1], `Bar ${bars.yes[0].bar + 1} of this reading: heard`)}
  <p>So a refusal is a fact about the algebra, asked twice: is the product zero, and does one reader lie wholly inside the four-dimensional space the other destroys? The two answers agreed on ${by[8].count === by[8].of ? `all ${many(by[8].of)}` : `${many(by[8].count)} of ${many(by[8].of)}`} pairs of round two, as they did on ${was.by[8].count === was.by[8].of ? `all ${many(was.by[8].of)}` : many(was.by[8].count)} of round one. There is no threshold in that file to tune.</p>
  <p>Here is the arithmetic for the bar on the instrument right now:</p>
  <div class="algebra box" id="algebra"></div>
  <h3>8. The receipt</h3>
  <p>The receipt carries σ and all five scores, both windows, every cycle, every hand of the calendar, the tallest of every copy, the three readers at every bar and the gate’s verdict. Two hashes and a signature built to stand against quantum computers (ML-DSA-44, FIPS 204) cover it, the signature’s own name included, and the data file’s own hash is inside. <b>verify.mjs</b> works every decision out again from the numbers underneath, and given the data file it repeats the whole reading.</p>`)}
${fold('blueprint', 'Blueprint', 'organ by organ', `
  <p>${KONOMI}</p>
  <p>${DSI}</p>
  <p>GEP is the Guided Entropy Principle.</p>
  <p>The page imports the same files that were tested, gated and sealed. There is no second copy of the logic: open <a href="src/gate.mjs">the refusal</a> and that is the code that lit the lamp. Every organ it borrows is copied byte for byte from one named commit and pinned by SHA-256.</p>
  ${table(['Organ', 'What it does here', 'Pinned at'], organs.map((o) => [`<b>${o.organ}</b>`, o.role, `<a href="${o.repo}/tree/${o.commit}">${o.commit.slice(0, 7)}</a>`]))}
  <h3>Its own kernels</h3>
  <p>Each is a pure function file. A gate plants faults in it one at a time, and its tests have to notice every one.</p>
  ${table(['File', 'What it does', '#faults caught'], Object.entries(gates.files).map(([f, g]) => [`<a href="${f}">${f.split('/').pop()}</a>`, kernels[f], `${g.killed} of ${g.total}`]))}`)}
${fold('desk', 'For a desk or a risk function', 'week by week', `
  <h3>On a desk</h3>
  <ol>
    <li><b>Day one.</b> Drop in the ten series you already trade on a seasonal or cyclical argument, all at once. Each takes about half a minute. Any whose cycle dies did not come back in later time strongly enough to be seen, and <a href="#risks">how strong that is</a> has been measured.</li>
    <li><b>Week one.</b> Pin the receipt to the strategy note. The note now says which cycle, at what period, past which copies, and in which later window. Save the calendar panel as CSV beside it: the hours, weekdays or months when the series moves most, with proof that they held.</li>
    <li><b>Every week.</b> Read the series again as new data comes in. A cycle that stops arriving shows up as a dead one, and every receipt carries the dates of its two windows.</li>
  </ol>
  <h3>In a risk function</h3>
  <ol>
    <li><b>Ask for the receipt.</b> One rule: a position that rests on a cycle comes with a signed receipt, and the receipt verifies.</li>
    <li><b>Set limits by the clock.</b> A flat limit is too tight at one hour and too loose at another. The panel gives the usual size of a move at each hour, weekday or month, and shows whether the shape held in later time.</li>
    <li><b>Keep the refusals.</b> NO READ is signed like any other verdict. It names the pair that cancelled, so the file shows why a position was not taken.</li>
    <li><b>Check without trusting anyone.</b> <code>node verify.mjs receipt.json data.csv</code> repeats the reading from the data, on an auditor’s machine, with no network.</li>
    <li><b>For the model file.</b> <a href="#paper">The paper</a> sets out the method, its limits, how it was tested and every failure. The sealed claims, the records and the tests are in the repository, and any reading can be made again from its data.</li>
  </ol>
  <h3>For an analyst with a folder of filings</h3>
  <p>Drop the folder in. Each set of accounts is read in turn, and the lines its verdict stands on come back with their page numbers: this year beside last year, sorted by statement. It knows the names British and American accounts use. On every filing of one day at Companies House ${pct(uk.right, uk.judged)} of the lines it took were <a href="#fourth">what the filer’s own tag says</a>, and on every annual report of one day at the SEC ${pct(us.right, us.judged)}. <a href="#fifth">Printed to PDF and read off the paper</a>, on another day of each, ${pct(ukp.right, ukp.judged)} and ${pct(usp.right, usp.judged)}. A small company that files a balance sheet and nothing else gives one reader of the three something to stand on, so its verdict is NO READ, with its lines beside it. ${(() => { const no = once.filings.filter((f) => f.verdict === 'NO READ'), f = once.filings.find((x) => x.verdict !== 'NO READ') || no[0]; return `Of the ${T.count(once.filings.length)} sets of accounts in round one’s sealed run, ${T.count(no.length)} came out NO READ${f === no[0] ? '' : ` and the ${NAMES[f.id].split(',')[0]} came out ${f.verdict}`}.`; })()} A page that is only a picture is named, so nobody assumes it was read.</p>`)}
${fold('people', 'What it does for each of you', 'trader, risk, technology, compliance, finance', `
  <div class="roles">
    <div class="box"><h4>The trader or quant</h4><p>Your series never goes through anyone else’s cloud. You find out in half a minute whether a cycle lives outside the window you found it in, which test killed it if it does not, and at which hours, weekdays or months the series really moves. Noise fooled it with ${both} in ${many(tries)} tries: that is the rate you are working with. When its lamp said RISING or FALLING, the next move went that way ${d.lamp.right} times in ${d.lamp.lit}.</p></div>
    <div class="box"><h4>The risk officer</h4><p>A refusal you can file. It names the two readers that contradict each other and the exact space they cancel on, it is signed, and it comes out the same on any machine: ${by[9].count} of ${by[9].of} repeats to the last digit. And limits can follow the hours that carry the risk.</p></div>
    <div class="box"><h4>The CTO</h4><p>A folder of static files. No server, no database, no account, no API key to rotate, no package to patch. The browser keeps a copy so that it opens offline, and one button removes it. The page itself tells the browser to refuse any connection to anywhere else.</p></div>
    <div class="box"><h4>The compliance lead</h4><p>Nothing is uploaded, so there is no processor to assess and no transfer to record. Every reading leaves a receipt with the rules it was made under, and a verifier that works offline on your own machine.</p></div>
    <div class="box"><h4>The CFO</h4><p>For the desk set out below, twelve months of this work costs ${usd(bill.now)} now, against ${T.dollars(bill.here)} of electricity. Change any number of it. Without the terminal it is still ${usd(d.bare.now)}.</p></div>
    <div class="box"><h4>The researcher</h4><p>A walk-forward split you cannot leak through by accident, three strong nulls at family-wise 1%, and a record of what was predicted before each run. The backtest that only works where it was fitted dies here first.</p></div>
  </div>`)}
${fold('cost', 'What it replaces, and what that costs you now', 'change any number', `
  <p class="big"><span class="was" id="costnow">${usd(bill.now)}</span> → <span id="costhere">${T.dollars(bill.here)}</span></p>
  <p>That is one year of the work this does, at published prices, for the desk below: <b id="costsaved">${usd(bill.saved)} saved</b>, of which <span id="costtools">${usd(bill.tools)}</span> goes to vendors and the rest is analysts’ time. Over five years, each ${(100 * cpi.rise).toFixed(1)}% dearer than the one before, as US prices were over the last twelve months, the saving is <b id="costfive">${usd(five.saved)}</b>.</p>
  <div class="sum" id="sum">${[['seats', 'Analysts with a MATLAB seat'], ['terminals', 'Terminals kept only for their analytics'], ['series', 'Series retested each week'], ['testing', 'Minutes to test one by hand'], ['filings', 'Filings read each month'], ['pages', 'Pages in each'], ['reading', 'Minutes to pull the lines by hand']].map(([k, l]) => `<label>${l}<input type="number" min="0" max="100000" step="1" inputmode="numeric" data-desk="${k}" value="${d.desk[k]}"></label>`).join('')}</div>
  <div id="costlines">${costs(bill)}</div>
  <p>The machines are the ones already on the desk, so they are on neither side. An hour of staff time is priced at what the median analyst is paid for one. Pension, payroll tax, holidays and the desk are left out, so your side is a floor. On this side a folder is read with nobody at it, and reading the answer takes as long either way. What it leaves you to find by hand is ${pct(us.there - us.found, us.there)} of the lines American filers tag.</p>
  <p>Count a seat or a terminal only if it is kept for this work: one that is needed for anything else stays on your bill, so put 0 in its box. Count only filings with text in them: a scanned one still needs a service that reads pictures. <button class="mini" type="button" id="save-cost">Save this case as CSV</button></p>
  <h3>Where the prices come from</h3>
  ${table(['What', '#amount', 'Source, checked ' + T.day(prices.checked)], prices.prices.map((p) => [p.what, `${p.amount.toLocaleString('en-GB', { maximumFractionDigits: 4 })} ${p.unit.split(' ')[0]}`, `<a href="${p.url}">${p.by}</a>`]))}`)}
${fold('security', 'Security and data protection', 'the questions a CISO asks', `
  <p><b>Nothing leaves the browser, and there is no execution surface to attack.</b></p>
  <ul>
    <li><b>What is sent out?</b> Nothing. The page carries a policy that makes the browser itself refuse any connection to another address, and every change is opened in Chrome with the network recorded: one request to anywhere else fails it. The first chip at the top of this page counts what has left your own machine.</li>
    <li><b>Where does my file go?</b> Into this tab’s memory, and out of it when you close the tab. It is never written to disk unless you save something.</li>
    <li><b>What is kept on this machine?</b> The page’s own files, so that it opens offline, and one random signing key. <button class="mini" type="button" id="forget">Remove both now</button> <span id="forgetsay" role="status"></span></li>
    <li><b>Can it trade?</b> No. There is no order path and no place to put a credential.</li>
    <li><b>Can a receipt be forged?</b> A changed digit is caught: ${by[11].count === by[11].of ? `every one of ${many(by[11].of)}` : `${many(by[11].count)} of ${many(by[11].of)}`} in round two’s sealed run, and ${run.digits.others.rejected === run.digits.others.of ? 'every one' : many(run.digits.others.rejected)} of ${many(run.digits.others.of)} changed letters and signs. Someone can sign a different reading with a different key, so a receipt shows its signer. Yours is <b id="keyprint">shown once you have made a reading</b>, and <code>--signer</code> makes the verifier insist on it.</li>
    <li><b>Is there personal data?</b> The instrument asks for none and sends none. Because nothing is sent, nobody processes it for you: for the files you load there is no processing agreement to sign, no sub-processor to list and no transfer abroad to assess, under UK or EU data protection law.</li>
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
    <li><b>New releases.</b> At this address each one arrives whole, when you open the page with the network on. A copy on your own server changes only when you change it.</li>
    <li><b>Ownership.</b> The code is under the MIT licence: no licence fee, and it keeps running without us. The receipts are yours.</li>
    <li><b>Help.</b> Supplied by <a href="https://www.ai-nativesolutions.com">AI Native Solutions</a>. Support, service levels, warranty and liability are agreed for each deployment, in that deployment’s agreement.</li>
  </ul>`)}
${fold('risks', 'The hard questions, answered', 'including where it stops', `
  <h3>“A spectral reader always finds something in noise.”</h3>
  <p>That is why the noise came first. In round two each of the twelve series was shuffled ${run.noise[0].shuffle.runs + 1} times, matched with ${run.noise[0].walk.runs + 1} random walks, and dealt out into ${run.noise[0].storm.runs + 1} storms: its own moves in a random order, under busy and quiet spells laid down by dice. That is ${many(noises)} noise series, each tried for a cycle and for a rhythm. They raised ${alarms} false alarms: ${both}. Round one had ${was.alarms} in ${many(was.tries)}. At this level luck puts a survivor in three or more of twelve series less than once in a thousand runs. In round two ${T.count(lived.length)} had a cycle and ${T.count(beating.length)} a rhythm. In the third run, on twelve more, it was ${T.count(more.lived.length)} and ${T.count(more.beating.length)}.</p>
  <h3>“Did you rebuild it until it passed?”</h3>
  <p>Never on the data it is judged by. Round two was built on the eighteen series of round one, the twelve it was judged on and the six it was built from, and those are never counted again. Then the rules were sealed, and twelve series nobody here had read were tried, once. Two rulings fell and stay fallen in <a href="data/run-2.json">that record</a>. Their causes were put right, the rules were sealed again, and twelve more unread series were tried, once. No bound moved. What was changed is written in <a href="CLAIMS-2.md">round two’s claims</a> and <a href="CLAIMS-3.md">the third run’s</a>. The fourth run and the fifth each read two days of filings that nobody here had opened, and <a href="CLAIMS-4.md">the claims</a> of <a href="CLAIMS-5.md">both</a> list every rehearsal before them with its numbers.</p>
  <h3>“Was there a run you are not telling us about?”</h3>
  <p>Count them. Round one was made here, on a laptop, from a seal that was public first. The four after it were made on GitHub’s own machines. So were three rehearsals on series already used, and ${T.count(trips.length)} on other days’ filings: ${T.count(fourth.seal.rehearsals.length)} of the fourth run and ${T.count(fifth.seal.rehearsals.length)} of the fifth. ${cap(T.count(red.length))} of those show red in the log: ${T.count(broke)} broke, and in ${T.count(red.length - broke)} the new code’s tests did not yet catch every fault planted in it. All of them stand in <a href="${REPO}/actions">its public log</a>, each with its time and the commit it was made from.</p>
  <h3>“How did you choose the series?”</h3>
  <p>By name, before any value of them was analysed: power, currencies, fuels, yields, governments’ cash and debt, economic releases and banks’ filings. Each had to be public, free to pass on and long enough for two windows. Twelve went into each run, and all twelve are reported, every time.</p>
  <h3>“Everyone knows power prices have a daily shape.”</h3>
  <p>They do, and it is a fair first test: ${T.plural(r.peaks.length, 'cycle')} stood out in the earlier window of the British price, and ${r.peaks.length - r.forward.alive} of them died in the later one. Knowing which is the point.</p>
  <h3>“My own cycle is not on the chart.”</h3>
  <p>Then it did not stand out in the earlier window. The instrument tries every cycle that stands taller there than pure noise of that length would show about once, never fewer than ${T.count(run.rules.few)} and never more than ${T.count(run.rules.peaks)}. If the one you trade on is not among them, that window does not show it.</p>
  <h3>“So is a living cycle a trade?”</h3>
  <p>${lived.length ? `It is a fact about the series, and it has a size. The cycles that lived foretold ${worth(lived)}. A small one can be real and still cost more to trade than it gives. The number is on the screen and in the receipt, to set against your own costs.` : 'It is a fact about the series, and it has a size. The number is on the screen and in the receipt, to set against your own costs.'}</p>
  <h3>“What use is knowing when it moves, if not which way?”</h3>
  <p>Limits, margin, and the hours somebody has to be at the desk all hang on how far a series moves, whichever way it goes. ${beating.length ? `The rhythms that lived account for ${size(beating)}.` : ''}</p>
  <h3>“How strong must a cycle be before it is seen?”</h3>
  <p>Measured in round one, on made series with one 23-move wave in them, read through windows of 512 moves, ${once.limits[0].runs} tries at each strength:</p>
  ${reach(once.limits)}
  <p>The second table is waves that lose their beat after a while, and how often each was taken for a steady one. A cycle that loses its beat inside the window is not steady, and carrying it forward would be a mistake.</p>
  <h3>“And a rhythm?”</h3>
  <p>Measured in round two, on made series where one weekday rhythm lies under busy and quiet spells, in windows of ${run.reach[0].moves} moves, ${run.reach[0].runs} tries at each strength:</p>
  ${heard(run.reach)}
  <h3>“Is a reading investment advice?”</h3>
  <p>No. It measures the series you give it and says what came back, when it moves, and whether its readers agree. It names nothing to buy or sell, and no size.</p>
  <h3>“What if your code is wrong?”</h3>
  <p>We broke it on purpose, ${many(gates.total)} times, one fault at a time, and its own tests noticed ${gates.killed === gates.total ? 'every one' : many(gates.killed)}. The reading comes out the same in Node and in Chrome, on Windows and on Linux, to the last digit. And you need not take our word: the verifier is one file you can read, and it repeats the whole reading from your data.</p>
  <h3>“What if you disappear?”</h3>
  <p>You have the folder. Nothing in it calls home.</p>`)}
${fold('cold', 'Read cold, in seven roles', 'what each asked, and the answer', asked(d, { cycles, rhythms, tries, noises }))}
${fold('sign', 'The case for whoever signs', 'one page', `
  <p><b>What it is.</b> An instrument that tells a desk whether a cycle in a market, an economic series or a set of accounts is real enough to have come back, when that series moves most, and NO READ when its evidence contradicts itself.</p>
  <p><b>What it replaces.</b> In twelve months: toolboxes, one analytics terminal, page-by-page document reading and ${many(Math.round(bill.hours))} analyst hours. ${usd(bill.now)} at published prices, against ${T.dollars(bill.here)} of electricity on machines you own.</p>
  <p><b>What is proven.</b> ${proven(run, third.run)} Of the lines it takes from a set of accounts, ${pct(uk.right, uk.judged)} of the British and ${pct(us.right, us.judged)} of the American are what the filer’s own tag says, over ${many(uk.filings + us.filings)} filings. Every failure of every round is on this page, with its cause and what fixed it.</p>
  <p><b>What the exposure is.</b> It cannot move money, it cannot leak a position, and it leaves a signed file of every answer, the refusals included.</p>
  <p><b>What to decide.</b> Let one desk drop its ten most-used cyclical arguments in this week and keep the zip of receipts. That costs an afternoon.</p>`)}
${fold('failed', 'What failed, and what was done about it', 'every one, with its cause', FAILED(d))}
${fold('fourth', 'The fourth run', 'does it read accounts as the people who filed them do?', whole(fourth, REPO, fourth.run.rulings.map((x) => ruling(x, 4, true)).join('')))}
${fold('fifth', 'The fifth run', 'does it read a PDF as it reads the web page?', printed(fifth, REPO, fifth.run.rulings.map((x) => ruling(x, 5, true)).join('')))}
${fold('third', 'The third run', 'two failures tried again, on twelve more series', `
  <p>Two rulings fell in round two. Each cause was put right, and the rules were sealed at ${T.day(third.seal.at)} UTC in commit <a href="${REPO}/commit/${third.seal.commit}">${third.seal.commit.slice(0, 7)}</a>, ${third.seal.files} files, before any of twelve more series was read. Then it was <a href="${third.seal.run}">run in public</a>. No bound moved. Beside the two, what the instrument claims to find was looked for again: a cycle lived in ${T.count(more.lived.length)} of the twelve, and a rhythm in ${T.count(more.beating.length)}. Round two’s twelve were read again first, <a href="${third.seal.rehearsal}">in public</a>, as a rehearsal: <a href="data/run-3-rehearsal.json">both rulings hold there now</a>, and each series gave its sealed receipt again, but for the size.</p>
  <div class="stack">${third.run.rulings.map((x) => ruling(x, 3, true)).join('')}</div>
  ${table(['Series', '#moves a window', '#cycles tried→lived', 'cycles that lived', '#size that arrived', 'when it moves', '#bars NO READ', ''], third.run.series.map(row3), 'cards')}
  <p><a href="CLAIMS-3.md">Its claims</a>, <a href="SEAL-3.json">its seal</a> and <a href="data/run-3.json">its record</a> are as they were sealed and as they fell.</p>`)}
${fold('round1', 'Round one, as it fell', `${was.held} of 13 held`, `
  <p>Round one was sealed at ${T.day(first.seal.at)} UTC in commit <a href="${REPO}/commit/${first.seal.commit}">${first.seal.commit.slice(0, 7)}</a>, ${first.seal.files} files, and read twelve other series: <a href="CLAIMS.md">its claims</a>, <a href="SEAL.json">its seal</a> and <a href="data/run.json">its record</a> are as they were. ${found(once) || ''}</p>
  <div class="stack">${once.rulings.map((x) => ruling(x, 1, true)).join('')}</div>`)}
${fold('smaller', 'What was made smaller, and why', 'named, not hidden', SMALLER())}
${fold('sources', 'Where the data came from', `${all.length} files, ${first.sources.filings.length} filings, every licence`, `
  <p>Each file is pinned by SHA-256, with its publisher, its licence, its address and the day it was fetched, in <a href="data/sources-3.json">data/sources-3.json</a> for the third run, <a href="data/sources-2.json">data/sources-2.json</a> for round two and <a href="data/sources.json">data/sources.json</a> for round one. No value was changed or invented. Each was fetched before the seal that pins it, by a script that prints how many rows came and from which day to which, and none of the values. Every file of the third run and of round two came straight from its publisher, on ${T.day(sources.series[0].retrieved)}. ${cap(T.count(d.through.length))} of round one’s came through FRED, the St Louis Fed’s library, so each was <a href="data/publishers.json">compared with its publisher’s own copy</a>: ${sum(d.through, (x) => x.same) === sum(d.through, (x) => x.rows) ? `all ${many(sum(d.through, (x) => x.rows))} values are the same` : `${many(sum(d.through, (x) => x.same))} of ${many(sum(d.through, (x) => x.rows))} values are the same`}.</p>
  <p>The fourth run read <a href="${fourth.run.uk.address}">one day’s file from Companies House</a>, which keeps each for about a week, and every annual report in <a href="${fourth.run.us.address}">one day’s index at the SEC</a>. The fifth read <a href="${fifth.run.uk.address}">another file</a> and <a href="${fifth.run.us.address}">another index</a>. No filing is kept here. The size and the SHA-256 of each file and index are in <a href="data/run-4.json">the fourth’s record</a> and <a href="data/run-5.json">the fifth’s</a>.</p>
  ${table(['Series or filing', 'Publisher', 'Licence', '#rows', 'File'], [...third.sources.series.map((s) => [`<b>${NAMES[s.id]}</b><br>the third run, sealed`, `<a href="${s.page}">${s.publisher}</a>`, s.licence, many(s.rows), `<a href="${s.file}" download>CSV</a>`]), ...sources.series.map((s) => [`<b>${NAMES[s.id]}</b><br>round two, ${s.role === 'tape' ? 'the trade tape' : 'sealed'}`, `<a href="${s.page}">${s.publisher}</a>`, s.licence, many(s.rows), `<a href="${s.file}" download>CSV</a>`]), ...first.sources.series.map((s) => [`<b>${NAMES[s.id]}</b><br>${{ sealed: 'round one, sealed', development: 'used to build it, never counted', example: 'opens the page. Used to build it, never counted' }[s.role]}`, `<a href="${s.page}">${s.publisher}</a>`, s.licence, many(s.rows), `<a href="${s.file}" download>CSV</a>`]), ...first.sources.filings.map((s) => [`<b>${NAMES[s.id]}</b>`, `<a href="${s.page}">${s.publisher}</a>`, s.licence, '—', `<a href="${s.file}" download>PDF</a>`])], 'cards')}
  <p>Contains BMRS data © Elexon Limited copyright and database right 2026, under the <a href="https://www.elexon.co.uk/bsc/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/">BMRS data licence</a>. Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>. German prices: Bundesnetzagentur | SMARD.de, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, reshaped into two columns. New Zealand prices: Electricity Authority Te Mana Hiko, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, reshaped into two columns. Source of the exchange rates: Board of Governors of the Federal Reserve System. Source: U.S. Energy Information Administration (${T.day(sources.series[0].retrieved)}). Source: European Central Bank. Source: Eurostat. British power demand: Supported by National Energy SO Open Data.</p>`)}
${fold('paper', 'The full write-up', 'two PDFs to keep or pass on', `
  <p><a href="paper/alpha-sieve-paper.pdf" download>The paper</a>: the method, every ruling of all five sealed runs against its prediction, every series, what failed and how to repeat it.</p>
  <p><a href="paper/alpha-sieve-brochure.pdf" download>The brochure</a>: two pages for whoever signs.</p>
  <p>The claims as sealed, word for word: <a href="CLAIMS.md">round one’s</a>, <a href="CLAIMS-2.md">round two’s</a>, <a href="CLAIMS-3.md">the third run’s</a>, <a href="CLAIMS-4.md">the fourth’s</a> and <a href="CLAIMS-5.md">the fifth’s</a>.</p>
  <p><a href="docs/walkthrough.md">Read cold, in the roles of buyers</a>: what each role could not find on this page, and what was changed for it.</p>`)}
</div></section>
<footer><div class="wrap sec">
  <p class="fnote" style="font-size:13px;color:var(--soft)">${KONOMI}</p>
  <p class="fnote" style="font-size:13px;color:var(--soft)">${DSI}</p>
  <p class="fnote">Built by Kar for <a href="https://www.ai-nativesolutions.com">AI Native Solutions</a>. MIT licence; the data is under its publishers’. <a href="${REPO}">The repository</a>.</p>
</div></footer>`;
}

/** reach(limits) → how strong a steady wave must be, and how long a wandering one keeps being believed */
export function reach(limits) {
  const of = (what) => limits.filter((l) => l.what === what).sort((a, b) => a.strength - b.strength), long = (x) => (x === 1 ? 'one window' : x === 2 ? 'two windows' : `${{ 0.5: 'half', 0.25: 'a quarter', 0.125: 'an eighth' }[x] ?? x} of a window`);
  return `<div class="pair">${table(['A steady wave holding this much of the movement', '#found'], of('planted').map((s) => [`${Number((100 * s.strength).toPrecision(3))}%`, `${s.near} times in ${s.runs}`]))}${table(['A wave of 50%, keeping its beat for', '#taken for steady'], of('drifting').map((s) => [long(s.strength), `${s.near} times in ${s.runs}`]))}</div>`;
}
/** heard(reach) → how strong a weekday rhythm must be before the pulse sees it */
export const heard = (list) => table(['A weekday rhythm holding this much of the size of the moves', '#seen'], [...list].sort((a, b) => a.share - b.share).map((s) => [`${Number((100 * s.share).toPrecision(3))}%`, `${s.seen} times in ${s.runs}`]));
