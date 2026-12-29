// the answers the page gives to those who read it cold: every number in them worked out again from its record, another way
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { counts, pct, totals, KINDS } from '../page/fourth.mjs';
import { FIRST } from '../page/fifth.mjs';
import { cause } from '../scripts/missed.mjs';
import { NAMES } from '../src/tagged.mjs';
import { RULES2 } from '../src/rules2.mjs';
import { open } from '../src/open.mjs';
import { start } from '../src/enough.mjs';

const json = (f) => JSON.parse(readFileSync(f, 'utf8')), many = (x) => Number(x).toLocaleString('en-GB'), sum = (l) => l.reduce((a, b) => a + b, 0), page = readFileSync('index.html', 'utf8');
const fold = (id) => { const i = page.indexOf(`<details class="honest" id="${id}"`); assert.ok(i > 0, `no fold ${id}`); return page.slice(i, page.indexOf('</details>', i)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
const says = (id, ...all) => { const t = fold(id); for (const x of all) assert.ok(t.includes(x), `#${id} does not say “${x}”`); };
const [run, printed, steady, textbook, rolls, missed] = ['run-4', 'run-5', 'steady', 'textbook', 'rolls', 'missed'].map((f) => json(`data/${f}.json`));

test('a share is cut, never rounded up, and is whole only when it is all of them', () => {
  assert.deepEqual([[1, 3], [2, 3], [99999, 100000], [5, 5], [0, 5], [0, 0], [1, 1000000], [29, 100]].map(([a, b]) => pct(a, b)), ['33.33%', '66.66%', '99.99%', '100%', '0%', '—', '0.00%', '29.00%']);
});
test('the fourth run’s counts are the same added up by kind of line, in its rulings and on the page', () => {
  const [uk, us] = ['uk', 'us'].map((c) => counts(run[c])), r = Object.fromEntries(run.rulings.map((x) => [x.id, [x.count, x.of]]));
  assert.deepEqual([[uk.right, uk.judged], [uk.found, uk.there], [us.right, us.judged], [us.found, us.there], [uk.read + us.read, uk.two + us.two]], [19, 20, 21, 22, 23].map((id) => r[id]));
  assert.deepEqual(Object.keys(KINDS).sort(), Object.keys(run.uk.kinds).sort()); assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(KINDS).sort());
  for (const c of ['uk', 'us']) { assert.equal(sum(Object.values(run[c].kinds).map((k) => k.other)), run[c].wrong.length, 'every wrong line is named'); assert.equal(sum(Object.values(run[c].kinds).map((k) => k.there - k.found)), sum(Object.values(run[c].missed).map((l) => l.length)), 'and every missed one'); }
  says('fourth', `${many(uk.filings)} British filings and ${many(us.filings)} American`, `${many(uk.right)} of ${many(uk.judged)} lines`, `${many(us.right)} of ${many(us.judged)} lines`, `${many(uk.read)} of ${many(uk.two)} British and ${many(us.read)} of ${many(us.two)} American`, `${many(run.uk.wrong.length)} British lines counted as wrong`, `${many(run.us.wrong.length)} American ones`);
  says('cold', pct(uk.right, uk.judged), pct(us.right, us.judged));
});
test('so are the fifth run’s, off the paper, as the same print was read before and off the web page; and the first measure is the claims’', () => {
  const [uk, us] = ['uk', 'us'].map((c) => printed[c]), r = Object.fromEntries(printed.rulings.map((x) => [x.id, [x.count, x.of]])), [a, b] = [uk, us].map(totals);
  assert.deepEqual([[a.right, a.judged], [a.found, a.there], [b.right, b.judged], [b.found, b.there], [uk.read + us.read, uk.two + us.two], [uk.alike.same + us.alike.same, uk.alike.of + us.alike.of]], [24, 25, 26, 27, 28, 29].map((id) => r[id]));
  for (const c of [uk, us]) { const t = totals(c); assert.equal(t.judged - t.right, c.wrong.length, 'every wrong line is named'); assert.equal(t.there - t.found, sum(Object.values(c.missed).map((l) => l.length)), 'and every missed one'); assert.equal(c.alike.of - c.alike.same, c.unlike.length, 'and every one the print does not give'); assert.equal(c.pages, c.filings + c.unprinted.length, 'and no filing is lost on the way'); }
  for (const c of [uk, us]) for (const x of [c, c.first, c.web]) { const t = totals(x); says('fifth', `${many(t.right)} of ${many(t.judged)}`, `${many(t.found)} of ${many(t.there)}`, `${many(x.read)} of ${many(x.two)}`); }
  says('fifth', `${many(uk.filings)} British filings and ${many(us.filings)} American, on ${many(uk.sheets + us.sheets)} sheets`, `${many(uk.cut.length + us.cut.length)} filing`); says('cold', pct(a.right, a.judged), pct(b.right, b.judged)); says('failed', `${FIRST.found} of ${FIRST.there} lines`, pct(a.found, a.there), pct(b.found, b.there));
  const claims = readFileSync('CLAIMS-5.md', 'utf8').replace(/\s+/g, ' '); for (const x of [`${FIRST.filings} of the British filings`, `Of ${FIRST.there} lines their filers had tagged for both years, the web page gave all ${FIRST.there} and the print gave ${FIRST.found}.`]) assert.ok(claims.includes(x), x);
});
test('every filing whose total or profit was missed is there once, under where it stands', () => {
  for (const k of ['what is owed', 'what was left']) assert.deepEqual(Object.values(missed.kinds[k]).flat().sort(), [...run.uk.missed[k]].sort());
  const at = (k, why) => Object.entries(missed.kinds[k]).find(([w]) => why.test(w))[1].length;
  says('fourth', `${at('what is owed', /grand total/) === run.uk.missed['what is owed'].length ? 'All ' : ''}${at('what is owed', /grand total/)} missed amounts owed`, `Of the ${run.uk.missed['what was left'].length} missed profits, ${at('what was left', /changes in equity/)} stand only`);
});
test('where an amount stands is read off the page, not off the record', () => {
  const x = (name, ctx, v) => `<ix:nonFraction name="core:${name}" contextRef="${ctx}" unitRef="GBP" format="ixt:numdotdecimal">${v}</ix:nonFraction>`, row = (...c) => `<tr>${c.map((v) => `<td>${v}</td>`).join('')}</tr>`;
  const doc = (body) => `<html><body><div style="display:none"><ix:header><ix:resources>${[['now', '2025-04-01', '2026-03-31'], ['then', '2024-04-01', '2025-03-31']].map(([id, a, b]) => `<xbrli:context id="${id}"><xbrli:entity><xbrli:identifier scheme="x">1</xbrli:identifier></xbrli:entity><xbrli:period><xbrli:startDate>${a}</xbrli:startDate><xbrli:endDate>${b}</xbrli:endDate></xbrli:period></xbrli:context>`).join('')}</ix:resources></ix:header></div>${body}</body></html>`;
  const profit = (a, b) => [x('ProfitLoss', 'now', a), x('ProfitLoss', 'then', b)], equity = doc(`<h2>Statement of changes in equity</h2><table>${row('', 'Share capital', 'Total')}${row('Profit for the year', '', x('ProfitLoss', 'then', '40'))}${row('Profit for the year', '', x('ProfitLoss', 'now', '50'))}</table>`);
  assert.equal(cause(equity, 'what was left'), 'only in a statement of changes in equity');
  assert.equal(cause(doc(`<h2>Statement of financial activities</h2><table>${row('', 'Unrestricted funds', '2026', '2025')}${row('Net income', '1', ...profit('50', '40'))}</table>`), 'what was left'), 'in a charity’s accounts, with a column for each fund');
  assert.equal(cause(doc(`<h2>Profit and loss account</h2><table>${row('', '2026', '2025')}${row('Turnover', '900', '800')}${row('Left over', ...profit('50', '40'))}</table>`), 'what was left'), 'elsewhere');
  assert.equal(cause(doc(`<h2>Reserves</h2><table>${row('', '2026', '2025')}${row('Added in the year', ...profit('50', '40'))}</table>`), 'what was left'), 'only in a note on reserves');
});
test('the steadiness on the page is its own rows’, counted again', () => {
  const flips = (rows, key) => rows.slice(1).filter((r, i) => (r[key].length > 0) !== (rows[i][key].length > 0)).length, by = steady.series.map((s) => ({ id: s.id, cycle: flips(s.rows, 'cycles'), rhythm: flips(s.rows, 'hands') }));
  assert.equal(sum(by.map((s) => s.cycle)), steady.cycle.turns); assert.equal(sum(by.map((s) => s.rhythm)), steady.rhythm.turns); assert.equal(sum(steady.series.map((s) => s.rows.length - 1)), steady.steps);
  assert.deepEqual(by.filter((s) => s.cycle).map((s) => s.id).sort(), [...steady.cycle.changed].sort()); assert.deepEqual(by.filter((s) => s.rhythm).map((s) => s.id).sort(), [...steady.rhythm.changed].sort());
  says('cold', `all ${steady.series.length} sealed series`, `last ${steady.back} bars: ${many(steady.steps)} steps`, `changed at ${steady.cycle.turns}, in`, `changed at ${steady.rhythm.turns}, in`, `The other ${by.filter((s) => !s.cycle && !s.rhythm).length} never changed`);
});
test('the height a cycle carried is what the paper’s formula gives, written out here from its words', () => {
  const job = start(open(readFileSync('data/series/pnc-deposits.csv', 'utf8'), 'pnc-deposits.csv'), RULES2), { late, step } = job, { sigma } = job.dial, a = late.x[0], z = late.x.at(-1), w = late.x.map((x) => Math.exp(-0.5 * ((x - (a + z) / 2) / ((sigma * (z - a)) / 2)) ** 2)), wv = late.v.map((v, j) => w[j] * v), E = sum(wv.map((x) => x * x));
  const S = (u) => (sum(wv.map((x, j) => x * Math.cos(u * late.x[j]))) ** 2 + sum(wv.map((x, j) => x * Math.sin(u * late.x[j]))) ** 2) / E, bin = (2 * Math.PI) / (z - a), grid = []; for (let u = RULES2.cycles * bin; u < Math.PI / step; u += bin / RULES2.over) grid.push([u, S(u)]);
  assert.ok(job.waves.length > 0);
  job.waves.forEach(({ u, a: p, b: q }, k) => {
    const octave = grid.filter(([v]) => Math.abs(Math.log2(v) - Math.round(8 * Math.log2(u)) / 8) <= 0.5 + 1e-9).map(([, s]) => s).sort((x, y) => x - y), L = octave[octave.length >> 1], c = sum(late.x.map((t, j) => (wv[j] * (p * Math.cos(u * t) + q * Math.sin(u * t))) / Math.hypot(p, q)));
    const made = (c * Math.abs(c)) / (E * L); assert.ok(Math.abs(made - job.carried[k]) <= 1e-9 * Math.max(1, Math.abs(made)), `${made} and ${job.carried[k]}`);
  });
});
test('so is the lamp’s score against the next move, and what the usual way would have scored', () => {
  const lamp = json('data/lamp.json'), side = { RISING: 1, FALLING: -1 }, lit = lamp.series.flatMap((s) => s.rows.slice(1).map((r, i) => ({ side: side[r.lamp], usual: r.usual, next: s.rows[i].went }))).filter((x) => x.side);
  assert.ok(lamp.series.every((s) => s.rows.every((r, i) => r.back === i))); assert.equal(lamp.read, sum(lamp.series.map((s) => s.rows.length - 1)));
  assert.deepEqual([lit.length, lit.filter((x) => x.next === x.side).length, lit.filter((x) => x.next === x.usual).length, lit.filter((x) => x.next === 0).length], [lamp.lit, lamp.right, lamp.usual, lamp.still]);
  for (const s of lamp.series) for (const [i, r] of s.rows.entries()) assert.ok(steady.series.find((x) => x.id === s.id).rows[i].cycles.length > 0 || r.lamp === 'NO READ', `${s.id}, ${i} back: lit with no living cycle`);
  says('cold', `said RISING or FALLING at ${lamp.lit} of those ${lamp.read} readings, and the next move went its way ${lamp.right} times: ${Math.round((100 * lamp.right) / lamp.lit)}%`, `was right ${lamp.usual} times`); says('people', `the next move went that way ${lamp.right} times in ${lamp.lit}`);
});
test('so are the textbook’s test and the stitched futures', () => {
  assert.deepEqual([textbook.series.filter((s) => s.yes).length, textbook.series.filter((s) => s.yes && s.back).length, textbook.series.filter((s) => s.own > 0).length], [textbook.said, textbook.back, textbook.own]); assert.ok(textbook.series.every((s) => s.yes === (s.p < textbook.level)));
  for (const s of rolls.steps) { const own = rolls.rows.filter((r) => r.step === s.step); assert.deepEqual([own.length, own.filter((r) => r.cycles.length || r.hands.length).length, own.filter((r) => r.cycles.length).length], [s.of, s.found, s.cycle]); }
  says('cold', `made ${rolls.steps[0].of} daily histories`, 'the day of the month in');
});
