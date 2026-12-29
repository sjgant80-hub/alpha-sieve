// failed.mjs — what did not hold, with its cause, what was done about it, and how it went when it was tried again on series
// nobody here had read. And what was made smaller than designed, with the reason. A ruling that did not hold and has no entry
// here stops the build.
import * as T from './tell.mjs';
import { SPOKEN } from './names.mjs';
import { layer } from '../src/rulings2.mjs';
import { RULES5 } from '../vendor/fifth-number/src/look5.mjs';
import { BOUNDS } from '../src/rulings.mjs';
import { first as cold, totals, pct } from './fourth.mjs';
import { torn } from './fifth.mjs';

const many = (x) => Number(x).toLocaleString('en-GB'), span = (list, d) => `${Math.min(...list).toFixed(d)} and ${Math.max(...list).toFixed(d)}`, cap = (s) => s[0].toUpperCase() + s.slice(1);
const all = (k, n) => (k === n ? `all ${T.count(n)}` : T.count(k)), GOOD = ['MEASURED', 'MET', 'WINS'], spread = (s, which) => s.pulse.pinned[which] && s.pulse.pinned[which].late, row = (run, id) => run.rulings.find((x) => x.id === id);
export const LAYER = (run) => run.series.map((s) => ({ id: s.id, alive: s.pulse.pinned.hands.some((h) => h.alive), own: spread(s, 'own'), evened: spread(s, 'clocks'), ...layer(s.pulse) }));
/** outside(run) → the series whose living cycles came at a size past the bound, as round two measured it */
export const outside = (run) => run.series.filter((s) => { const a = s.arms.instrument; return a.alive && (a.arrived < 1 / BOUNDS.factor || a.arrived > BOUNDS.factor); });

/** round one's two failures, tried again in round two */
const ONE = {
  11: {
    title: 'A receipt rejects one altered digit',
    what: (r) => `${many(r.count)} of ${many(r.of)} altered digits were caught. ${cap(T.count(r.of - r.count))} got through.`,
    cause: () => 'Both were in the signature’s own name, the two fours of “ML-DSA-44”. The hash covered all of the file but the signature, the signature covered the hash, and nothing covered the name written beside it.',
    fixed: (d) => { const now = row(d.run, 11), o = d.run.digits.others; return `The signature is now made over its own name and its key as well as over the hash, and a receipt is checked as the text it was saved as. In round two’s sealed run ${many(now.of)} digits were altered, the name’s among them, and ${now.count === now.of ? 'every one was refused' : `${many(now.of - now.count)} got through`}. So ${o.rejected === o.of ? 'was' : `were ${many(o.rejected)} of`} every one of ${many(o.of)} altered letters and signs. Round one’s receipts get the closed check too: ${d.first.after.rejected === d.first.after.of ? 'all' : many(d.first.after.rejected)} of its ${many(d.first.after.of)} digits, altered again, are refused.`; },
  },
  12: {
    title: 'The rigidity layer holds on market series',
    what: (r, run) => { const x = run.series.map((s) => s.rigid); return `The layer marks a tick each time a market has moved one more equal step, then straightens the count of those ticks, as the engine does with prime numbers. All four of the engine’s rules held on ${r.count} of ${r.of} series. The count did come out more even on ${all(x.filter((s) => s.verdicts.improvedRigidity).length, x.length)}: its unevenness over twenty steps fell from between ${span(x.map((s) => s.unpinned.nv[2]), 0)} to between ${span(x.map((s) => s.test.nv[2]), 1)}. The cycles, which have to stand at ${RULES5.peaks} times background or more, were kept on ${T.count(x.filter((s) => s.verdicts.peaksKept === 'HOLDS').length)}.`; },
    cause: (r, run) => { const up = run.series.filter((s) => s.arms.instrument.alive), top = [...up].sort((a, b) => (b.rigid.unpinned.auc - b.rigid.test.auc) - (a.rigid.unpinned.auc - a.rigid.test.auc))[0]; return `On prime numbers, even spacing and tall peaks come from one structure, so straightening the count kept both. In a market they are two things. The layer took busy and quiet spells for drift, moved the moves to iron them out, and ironed out the cycles too: in ${SPOKEN[top.id]}, the score that tells them from the rest fell from ${top.rigid.unpinned.auc.toFixed(2)} to ${top.rigid.test.auc.toFixed(2)}, where 0.50 is a coin toss.`; },
    fixed: (d) => { const now = row(d.run, 12), e = LAYER(d.run), evened = e.filter((x) => x.evened !== null && x.evened !== undefined); return `Every move now stays where the market put it. The straightening is read as a pace, how busy the market was just then, and each move is weighed by it. The calendar is lifted out first, and a setting that costs it anything is thrown out. On round two’s twelve fresh series the rebuilt layer holds its five rules on <b>${now.count} of ${now.of}</b>, and on ${now.detail.livingHeld} of the ${now.detail.living} with a living rhythm. ${evened.length ? `The unevenness of the later clock fell from between ${span(evened.map((x) => x.own), 1)} to between ${span(evened.map((x) => x.evened), 1)}. ` : ''}On the same twelve, round one’s layer holds on ${T.count(now.detail.engine)}, and one that does nothing holds on ${T.count(now.detail.nothing)}.`; },
  },
};

/** round two's, tried again in the third run. The tie had no prediction and is no failure: it says what the layer is worth */
const TWO = {
  6: {
    title: 'What is found earlier arrives later, at its size',
    what: (r, run) => `The bound was between a third and three times the size the earlier window promised. It held on ${T.count(r.count)} of the ${T.count(r.of)} series with a living cycle. ${outside(run).map((s) => `In ${SPOKEN[s.id]} ${T.share(s.arms.instrument.arrived)} of it arrived.`).join(' ')}`,
    cause: (r, run, d) => { const s = outside(run)[0], p = d.shrunk[s.id]; return `Its ${T.count(s.arms.instrument.alive)} cycles kept their beat, and lived. The whole series had changed underneath them: its usual move in the later window was ${p.late < p.early ? 'only ' : ''}${T.share(p.late / p.early)} of what it had been. The promise was made as a fixed size, when all a cycle can promise is its share of how much the market moves.`; },
    fixed: (d) => { const now = row(d.third.run, 6), q = now.detail, old = d.third.run.series.filter((s) => s.arms.instrument.alive).map((s) => s.arms.instrument.arrived), back = Object.entries(d.shrunk).map(([id, p]) => `By that ruler ${T.share(p.arrived)} of it arrived in ${SPOKEN[id]}.`).join(' '); return `What arrives is now measured in each window’s own usual move, and the bound has not moved. ${back} In the third sealed run, on twelve series nobody here had read, a cycle lived in ${T.count(now.of)}, and <b>${all(now.count, now.of)}</b> kept the promise: from ${T.share(q.least)} to ${T.share(q.most)} of the size arrived. By the old ruler the same ${T.count(old.length)} ran from ${T.share(Math.min(...old))} to ${T.share(Math.max(...old))}${q.before === now.of ? ', wider, and still inside the bound' : `, and ${T.count(q.before)} of them kept it`}.`; },
  },
  13: {
    title: 'Too short a series is never answered',
    what: (r) => `${many(r.count)} of ${many(r.of)} lengths were refused. One was answered: UK public borrowing, cut down to its first 128 rows.`,
    cause: () => 'A file does not say whether its numbers are levels or moves, so the instrument judges from the numbers. Those 128 rows were judged to be moves, 128 of them and exactly enough. The whole file is judged to be levels, which would have made 127, one short.',
    fixed: (d) => { const now = row(d.third.run, 13), then = row(d.third.again, 13); return `A series whose way nobody has named is answered only when it is long enough whichever way it is taken. On round two’s own twelve, the old rule answers ${many(then.detail.before)} of ${many(then.of)} short pieces, and the new one ${then.count === then.of ? 'none' : many(then.of - then.count)}. The third sealed run then tried twelve fresh series, at every length too short, every way each can be taken and every stretch of 128 rows: <b>${now.count === now.of ? `all ${many(now.of)}` : `${many(now.count)} of ${many(now.of)}`}</b> were refused. ${now.detail.before ? `The old rule would have answered ${many(now.detail.before)} of them.` : 'None of those twelve has the trap in it: the old rule refuses them all too.'}`; },
  },
  17: {
    title: 'The layer against a running average', tie: true,
    what: (r) => `Sealed with no prediction, and reported as it fell. Over the ${T.count(r.of)} series with a living hand either way, the layer foretold more on ${T.count(r.detail.wins)}, as much on ${T.count(r.detail.ties)} and less on ${T.count(r.detail.losses)}.`,
    cause: (r, run) => { const none = row(run, 16).detail; return `Both do the same job: they weigh out the busy and quiet spells before the calendar is tried. Against doing nothing the layer won ${T.count(none.wins)} and lost ${T.count(none.losses)}. A running average gets that gain too, when its width is chosen on the earlier window to serve it best.`; },
    fixed: () => 'The layer is worth having, and it is not worth more than a well-set running average. We claim no win here.',
  },
};
/** the fifth run's: where the lines that were wrong came from was read off the filings the record names, afterwards */
const FIVE = {
  26: {
    title: 'What it reads off a print of American annual reports is what the filer’s own tag says',
    what: (r, run) => { const w = totals(run.us.web); return `${many(r.count)} of ${many(r.of)} lines were right, ${pct(r.count, r.of)}, and the bar was 97%. The web pages of the same reports give ${pct(w.right, w.judged)}, so it is the line reader that fell short, and not the paper.`; },
    cause: (r) => `We opened every one of the ${r.of - r.count}. 41 came from the wrong table: 16 from two companies whose year had been broken in two, so that part of a year was held against a whole one; 14 from the accounts of a parent, a subsidiary or a joint venture by itself; 6 from a table of one quarter; 5 from a summary. 10 were the wrong line of the right table, and 5 went wrong on paper alone. The other 17 are the line the statement prints, under a tag our list does not have, and they count as wrong all the same.`,
    fixed: () => 'A table has to be the company’s own statement, for a whole year, before it is read, and a broken year is named and not compared. A fresh day of filings decides whether that closes it.',
  },
};
/** the third run's own and the fourth's, should any of their rulings not hold: filled in from the record */
const THREE = {}, FOUR = {};

const told = (round, r, c, label, run, d) => `<h3>${round}, ruling ${r.id}. ${c.title}: <span class="${c.tie ? 'pend' : 'fail'}">${r.verdict}</span></h3><p>${c.what(r, run, d)}</p><p><b>${c.tie ? 'Why' : 'Cause'}.</b> ${c.cause(r, run, d)}</p><p><b>${label}.</b> ${c.fixed(d)}</p>`;
const fell = (run) => run.rulings.filter((r) => !GOOD.includes(r.verdict)), after = (c, id, run) => (c.tie ? 'What it means' : GOOD.includes(row(run, id).verdict) ? 'Fixed' : 'What was done');
/** FAILED(d, where, there) → every ruling of the sealed runs that did not hold, the newest first, and before them the two failures no
 *  ruling had asked about: our own count found one and a cold reader the other. where, there: how each points to the run that tried it */
export const FAILED = (d, where, there) => [
  ...fell(d.fifth.run).map((r) => told('The fifth run', r, FIVE[r.id], 'Next', d.fifth.run, d)), torn(d.fifth, there),
  ...fell(d.fourth.run).map((r) => told('The fourth run', r, FOUR[r.id], 'Next', d.fourth.run, d)), cold(d.fourth, where),
  ...fell(d.third.run).map((r) => told('The third run', r, THREE[r.id], 'Next', d.third.run, d)),
  ...fell(d.run).map((r) => told('Round two', r, TWO[r.id], after(TWO[r.id], r.id, d.third.run), d.run, d)),
  ...fell(d.first.run).map((r) => told('Round one', r, ONE[r.id], after(ONE[r.id], r.id, d.run), d.first.run, d)),
].join('');
/** MISSING(d) → the rulings that did not hold and have no cause here, by run */
export const MISSING = (d) => [['round one', d.first.run, ONE], ['round two', d.run, TWO], ['the third run', d.third.run, THREE], ['the fourth run', d.fourth.run, FOUR], ['the fifth run', d.fifth.run, FIVE]].flatMap(([name, run, known]) => fell(run).filter((r) => !known[r.id]).map((r) => `${name}, ${r.id}`));

export const SMALLER = () => `<ul>
  <li><b>The third run asks six rulings, not all eighteen.</b> Two are the ones that fell in round two. Four are what the instrument claims to find. What was corrected touches only the size of the promise and which files are answered, and round two’s twelve series read again gave the same receipts but for that size, so the other rulings stand as they fell.</li>
  <li><b>How big the next move will be is not forecast.</b> We built that and tried it on the eighteen series used to make round two. It helped the monthly releases, tied on the currencies and lost on German power, so it stayed out. The instrument says when a series moves most, and how sure that is.</li>
  <li><b>Scanned pages are named, not read.</b> A page that is only a picture is listed with its number. We have no reader of scanned pages that has passed our own tests, and one that has not would put unproven numbers in front of the refusal.</li>
  <li><b>An encrypted PDF is refused.</b> It says so, and asks for a copy without a password.</li>
  <li><b>The trade tape covers five days.</b> That is long enough to try the minute of the hour on, and too short for the hour of the day or the weekday. A longer tape of your own gets both.</li>
  <li><b>Windows stop at 2,048 moves.</b> Longer ones would take a laptop minutes a reading, and the bar is already set by 1,999 copies of each kind. A longer series is read over its last 4,096 moves.</li>
  <li><b>A filing gets the gate and no spectrum.</b> It holds two years a line, and two numbers have no cycle. The deposits in the sealed runs are the banks’ quarterly filings, 171 quarters each, and those did get the whole trial.</li>
  <li><b>Accounts are read in two countries’ English.</b> British and American filings are what it was built for and tried on, as web pages, PDF or Word. The fourth run tried the web pages, because those carry their filers’ tags to be judged by. The fifth tried the same kind of page printed to PDF by a browser. A glossy report that a designer laid out in columns has not been counted.</li>
  <li><b>One series was swapped before round two’s seal.</b> The page that carries US goods imports was printed whole while its address was being checked, so it had been seen. German industrial output took its place.</li>
  <li><b>One label in round one’s claims is wrong.</b> They call the UK series the volume of retail sales. The file that was read is the value. The claims are left as they were sealed, and the correction is here.</li>
</ul>`;
