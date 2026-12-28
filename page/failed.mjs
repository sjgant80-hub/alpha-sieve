// failed.mjs — what did not hold, with its cause and the fix the next round makes; and what was made smaller than designed,
// with the reason. A ruling that failed and has no entry here stops the build.
import * as T from './tell.mjs';
import { NAMES } from './names.mjs';
import { RULES5 } from '../vendor/fifth-number/src/look5.mjs';

const many = (x) => Number(x).toLocaleString('en-GB'), span = (list, d) => `${Math.min(...list).toFixed(d)} and ${Math.max(...list).toFixed(d)}`;
const all = (k, n) => (k === n ? `all ${T.count(n)}` : T.count(k));
const CAUSE = {
  11: {
    title: 'A receipt rejects one altered digit',
    what: (r) => `${many(r.count)} of ${many(r.of)} altered digits were caught. ${r.of - r.count} got through.`,
    cause: () => 'Both are in the signature’s own name, the two fours of “ML-DSA-44”. The hash covers all of the file but the signature, the signature covers the hash, and nothing covered the name written beside it. Every altered digit in a reading itself was caught.',
    next: (r, run, { after }) => `The gap is closed. The page, the replay and verify.mjs now refuse a signature marked as anything else, a note added to it, and a field written twice. The same ${many(after.of)} digits were altered again, and ${after.rejected === after.of ? 'all of them were refused' : `${many(after.rejected)} were refused`}. The ruling stays as it fell, and the next round seals the new check.`,
  },
  12: {
    title: 'The rigidity layer holds on market series',
    what: (r, run) => { const x = run.series.map((s) => s.rigid); return `The layer marks a tick each time a market has moved one more equal step, then straightens the count of those ticks, as the engine does with prime numbers. It has four rules: an even count, gaps spread as random matrices spread them, every cycle at ${RULES5.peaks} times background or more, and a score of ${RULES5.extrapolate} for telling the cycles from the rest. All four held on ${r.count} of ${r.of} series, as predicted. The count did come out more even on ${all(x.filter((s) => s.verdicts.improvedRigidity).length, x.length)}: its unevenness over twenty steps fell from between ${span(x.map((s) => s.unpinned.nv[2]), 0)} to between ${span(x.map((s) => s.test.nv[2]), 1)}, against a target of ${x[0].target.toFixed(2)}, which passed the first rule on ${x.filter((s) => s.verdicts.rigid === 'HOLDS').length}. The cycles were kept on ${T.count(x.filter((s) => s.verdicts.peaksKept === 'HOLDS').length)}.`; },
    cause: (r, run) => { const up = run.series.filter((s) => s.arms.instrument.alive), top = [...up].sort((a, b) => (b.rigid.unpinned.auc - b.rigid.test.auc) - (a.rigid.unpinned.auc - a.rigid.test.auc))[0]; return `On prime numbers, even spacing and tall peaks come from one structure, so straightening the count kept both. In a market they are two things. The layer took each market’s busy and quiet spells for drift and ironed them out, and the cycles went with them. On ${all(up.filter((s) => s.rigid.test.auc < s.rigid.unpinned.auc).length, up.length)} ${up.every((s) => s.rigid.test.auc < s.rigid.unpinned.auc) ? '' : `of the ${T.count(up.length)} `}series with a living cycle, the cycles stood out less afterwards: in ${NAMES[top.id].split(',')[0]}, the score that tells them from the rest fell from ${top.rigid.unpinned.auc.toFixed(2)} to ${top.rigid.test.auc.toFixed(2)}, where 0.50 is a coin toss.`; },
    next: () => 'Choose the setting with the cycles as a condition: the strongest one that leaves every cycle of the earlier window standing, and none at all when no setting does. Learn the target evenness from the earlier window too, where this one was borrowed from random matrices. No verdict the instrument gives uses this layer.',
  },
};
const GOOD = ['MEASURED', 'MET', 'WINS'];
export const REDS = (run, d) => run.rulings.filter((r) => !GOOD.includes(r.verdict)).map((r) => {
  const c = CAUSE[r.id];
  if (!c) return `<h3>${r.id}. ${T.esc(r.says)}: <span class="fail">${r.verdict}</span></h3><p>${r.count} of ${r.of}.</p>`;
  return `<h3>${r.id}. ${c.title}: <span class="fail">${r.verdict}</span></h3><p>${c.what(r, run, d)}</p><p><b>Cause.</b> ${c.cause(r, run, d)}</p><p><b>Next.</b> ${c.next(r, run, d)}</p>`;
}).join('');
export const MISSING = (run) => run.rulings.filter((r) => !GOOD.includes(r.verdict) && !CAUSE[r.id]).map((r) => r.id);

export const SMALLER = () => `<ul>
  <li><b>Scanned pages are named, not read.</b> A page that is only a picture is listed with its number. We have no reader of scanned pages that has passed our own tests, and one that has not would put unproven numbers in front of the refusal.</li>
  <li><b>An encrypted PDF is refused.</b> It says so, and asks for a copy without a password.</li>
  <li><b>Tick files were tried on made ticks.</b> We looked for a real tick file this page may pass on and found none: the one open set we found is for non-commercial use only. The tick reader is tested on ticks made for the purpose, and labelled so. The sealed series are prices, rates, economic releases and bank filings.</li>
  <li><b>One label in the sealed claims is wrong.</b> They call the UK series the volume of retail sales. The file that was fetched, pinned and read is the value of retail sales. The claims are left as they were sealed, and the correction is here.</li>
  <li><b>Windows stop at 2,048 moves.</b> The longest windows cost minutes on a laptop and the bar is already set by 1,999 copies of each kind. A longer series is read over its last 4,096 moves.</li>
  <li><b>A filing gets the gate and no spectrum.</b> It holds two years a line, and two numbers have no cycle. The three deposit series in the sealed run are the banks’ quarterly filings, 171 quarters each, and those did get the whole trial.</li>
</ul>`;
